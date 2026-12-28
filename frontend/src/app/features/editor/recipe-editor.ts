import { DestroyRef, Service, computed, effect, inject, signal, untracked } from '@angular/core';
import { form } from '@angular/forms/signals';
import { ApiClient } from '../../core/api/api-client';
import { ApiError } from '../../core/api/api-error';
import {
  Recipe,
  RecipeContent,
  RecipeForm,
  RecipeImage,
  emptyForm,
  recipeRules,
  sameContent,
  toContent,
  toForm,
} from './recipe-form';

const SAVE_DELAY = 1000;
const FIRST_RETRY = 5_000;
const LAST_RETRY = 60_000;

export type LoadState = 'loading' | 'ready' | 'failed';

/**
 * The recipe being edited. It saves by itself a moment after each change, one request at a time,
 * and stops when someone else saved first. A new recipe reaches the API with its first change.
 *
 * Provided by the page, so each editor has its own.
 */
@Service({ autoProvided: false })
export class RecipeEditor {
  private readonly api = inject(ApiClient);

  readonly model = signal<RecipeForm>(emptyForm());
  readonly fields = form(this.model, recipeRules);
  /** Photos live outside the form: each one is saved on its own, without changing the version. */
  readonly images = signal<RecipeImage[]>([]);

  readonly loadState = signal<LoadState>('loading');
  readonly loadError = signal<ApiError | null>(null);
  /** Changes when the whole form is replaced, so that the page starts over with it. */
  readonly opened = signal(0);
  /** null until the draft exists in the API. */
  readonly recipeId = signal<string | null>(null);

  private readonly content = computed(() => toContent(this.model()));
  private readonly savedContent = signal<RecipeContent>(toContent(emptyForm()));
  readonly dirty = computed(() => !sameContent(this.content(), this.savedContent()));
  readonly invalid = computed(() => this.fields().invalid());
  readonly saving = signal(false);
  readonly saveError = signal<ApiError | null>(null);
  /** What someone else saved. While it is here, nothing is saved. */
  readonly conflict = signal<Recipe | null>(null);

  private version = 0;
  private timer?: ReturnType<typeof setTimeout>;
  private retries = 0;
  private running?: Promise<void>;
  private creating?: Promise<string>;
  /** Changes with every recipe that opens, so that late answers of the previous one are ignored. */
  private opening = 0;

  constructor() {
    effect(() => {
      this.content();
      if (this.loadState() === 'ready' && this.dirty()) {
        untracked(() => this.saveIn(SAVE_DELAY));
      }
    });
    inject(DestroyRef).onDestroy(() => {
      clearTimeout(this.timer);
      this.opening++;
    });
  }

  /** Opens a recipe, or an empty one with null. */
  async open(id: string | null): Promise<void> {
    const opening = ++this.opening;
    clearTimeout(this.timer);
    this.running = undefined;
    this.creating = undefined;
    this.saving.set(false);
    this.loadError.set(null);
    if (id === null) {
      this.start(null);
      return;
    }

    this.loadState.set('loading');
    try {
      const recipe = await this.fetch(id);
      if (opening === this.opening) {
        this.start(recipe);
      }
    } catch (error) {
      if (opening === this.opening) {
        this.loadError.set(asApiError(error));
        this.loadState.set('failed');
      }
    }
  }

  /** Saves what is pending now. Ends when there is nothing left or it could not be saved. */
  flush(): Promise<void> {
    clearTimeout(this.timer);
    if (!this.running) {
      const running = this.savePending().finally(() => {
        if (this.running === running) {
          this.running = undefined;
        }
      });
      this.running = running;
    }
    return this.running;
  }

  /** Creates the draft if it does not exist yet. A photo needs it before the first save. */
  ensureDraft(): Promise<string> {
    const id = this.recipeId();
    if (id !== null) {
      return Promise.resolve(id);
    }
    const creating = (this.creating ??= this.createDraft());
    creating.catch(() => {
      if (this.creating === creating) {
        this.creating = undefined;
      }
    });
    return creating;
  }

  /** Adds a photo that is already in the API. The first one becomes the cover. */
  addImage(image: RecipeImage): void {
    this.images.update((images) => [...images, image]);
    if (this.model().coverImageId === null) {
      this.model.update((model) => ({ ...model, coverImageId: image.id }));
    }
  }

  async deleteImage(id: string): Promise<void> {
    const before = this.model();
    this.forgetImages((imageId) => imageId === id);
    // A save that still names the photo would be rejected after deleting it.
    await this.flush();
    try {
      await this.api.delete('/images/{image}', { path: { image: id } });
    } catch (error) {
      const failure = asApiError(error);
      if (failure.status !== 404) {
        this.restoreImage(id, before);
        throw failure;
      }
    }
    this.images.update((images) => images.filter((image) => image.id !== id));
  }

  /** Solves a conflict by discarding what is written here. */
  useTheirs(): void {
    const theirs = this.conflict();
    if (theirs) {
      this.start(theirs);
    }
  }

  /** Solves a conflict by saving over what someone else wrote. */
  useMine(): void {
    const theirs = this.conflict();
    if (theirs) {
      this.rebase(theirs);
      this.conflict.set(null);
      void this.flush();
    }
  }

  private start(recipe: Recipe | null): void {
    const model = recipe ? toForm(recipe) : emptyForm();
    this.model.set(model);
    this.fields().reset();
    this.savedContent.set(toContent(model));
    this.images.set(recipe?.images ?? []);
    this.version = recipe?.version ?? 0;
    this.recipeId.set(recipe?.id ?? null);
    this.saveError.set(null);
    this.conflict.set(null);
    this.retries = 0;
    this.opened.update((times) => times + 1);
    this.loadState.set('ready');
  }

  private saveIn(delay: number): void {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.flush(), delay);
  }

  private async savePending(): Promise<void> {
    const opening = this.opening;
    const isCurrent = () => opening === this.opening;
    const canSave = () => isCurrent() && this.dirty() && !this.invalid() && !this.conflict();
    if (!canSave()) {
      return;
    }

    this.saving.set(true);
    try {
      while (canSave()) {
        await this.save(isCurrent);
      }
      if (isCurrent()) {
        this.saveError.set(null);
        this.retries = 0;
      }
    } catch (error) {
      if (isCurrent()) {
        this.fail(asApiError(error));
      }
    } finally {
      if (isCurrent()) {
        this.saving.set(false);
      }
    }
  }

  private async save(isCurrent: () => boolean): Promise<void> {
    const recipe = await this.ensureDraft();
    if (!isCurrent()) {
      return;
    }

    const content = this.content();
    try {
      const body = { ...content, version: this.version };
      const { data } = await this.api.put('/recipes/{recipe}', { path: { recipe }, body });
      if (isCurrent()) {
        this.version = data.version;
        this.savedContent.set(content);
      }
    } catch (error) {
      const { status, fieldErrors } = asApiError(error);
      const isMissingPhoto = Object.keys(fieldErrors).some((field) => field.endsWith('image_id'));
      if (status !== 409 && !isMissingPhoto) {
        throw error;
      }

      const theirs = await this.fetch(recipe);
      if (!isCurrent()) {
        return;
      }
      if (status === 409) {
        this.compare(theirs, content);
      } else if (!this.keepOnly(theirs.images)) {
        throw error;
      }
    }
  }

  /**
   * A 409 is not always a conflict: when the answer to a save gets lost on the way, trying again
   * finds a newer version that is this very same content.
   */
  private compare(theirs: Recipe, sent: RecipeContent): void {
    const content = toContent(toForm(theirs));
    if (sameContent(content, sent) || sameContent(content, this.savedContent())) {
      this.version = theirs.version;
      this.savedContent.set(content);
    } else {
      this.conflict.set(theirs);
    }
  }

  private rebase(theirs: Recipe): void {
    this.version = theirs.version;
    this.savedContent.set(toContent(toForm(theirs)));
    this.keepOnly(theirs.images);
  }

  /** Takes the photos of the API and forgets the ones that are gone. Tells if any was in use. */
  private keepOnly(images: RecipeImage[]): boolean {
    const before = this.model();
    this.images.set(images);
    this.forgetImages((id) => !images.some((image) => image.id === id));
    return this.model() !== before;
  }

  private forgetImages(isGone: (id: string) => boolean): void {
    const clean = (id: string | null) => (id !== null && isGone(id) ? null : id);
    const { coverImageId, steps } = this.model();
    if (clean(coverImageId) !== coverImageId || steps.some((s) => clean(s.imageId) !== s.imageId)) {
      this.model.update((model) => ({
        ...model,
        coverImageId: clean(coverImageId),
        steps: steps.map((step) => ({ ...step, imageId: clean(step.imageId) })),
      }));
    }
  }

  /** Puts a photo back where it was, without touching what the person wrote in the meantime. */
  private restoreImage(id: string, before: RecipeForm): void {
    const keys = before.steps.filter((step) => step.imageId === id).map((step) => step.key);
    this.model.update((model) => ({
      ...model,
      coverImageId: before.coverImageId === id ? (model.coverImageId ?? id) : model.coverImageId,
      steps: model.steps.map((step) =>
        keys.includes(step.key) ? { ...step, imageId: step.imageId ?? id } : step,
      ),
    }));
  }

  private async createDraft(): Promise<string> {
    const opening = this.opening;
    const { data } = await this.api.post('/recipes');
    if (opening === this.opening) {
      this.version = data.version;
      this.savedContent.set(toContent(toForm(data)));
      this.recipeId.set(data.id);
    }
    return data.id;
  }

  private fail(error: ApiError): void {
    this.saveError.set(error);
    // The rest does not get better by insisting: it needs a change from the person.
    if ([0, 419, 429].includes(error.status) || error.status >= 500) {
      this.saveIn(Math.min(LAST_RETRY, FIRST_RETRY * 2 ** this.retries++));
    }
  }

  private async fetch(recipe: string): Promise<Recipe> {
    return (await this.api.get('/recipes/{recipe}', { path: { recipe } })).data;
  }
}

/** Anything else is a bug and must be seen in the console. */
export function asApiError(error: unknown): ApiError {
  if (error instanceof ApiError) {
    return error;
  }
  throw error;
}
