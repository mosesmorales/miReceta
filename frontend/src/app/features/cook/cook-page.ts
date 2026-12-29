import {
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { apiResource } from '../../core/api/api-client';
import { ApiError } from '../../core/api/api-error';
import { Ingredient, IngredientLine } from '../../shared/recipe/ingredient-line';
import { readServings } from '../../shared/recipe/servings';
import { LoadingPot } from '../../shared/scene/loading-pot';
import { WallCard } from '../../shared/scene/wall-card';
import { WindowLight } from '../../shared/scene/window-light';
import { Button, ButtonLink } from '../../shared/ui/button';
import { EmptyState } from '../../shared/ui/empty-state';
import { Sheet } from '../../shared/ui/sheet';
import { Sticker } from '../../shared/ui/sticker';
import { Alarm } from './alarm';
import { clockTime } from './clock-time';
import { CookTimers } from './cook-timers';
import { ScreenLock } from './screen-lock';
import { StepTimer } from './step-timer';

/** Cooking mode: one step at a time, in large type. At /recetas/:id/cocinar?paso=2&porciones=6. */
@Component({
  selector: 'app-cook-page',
  imports: [
    Button,
    ButtonLink,
    EmptyState,
    IngredientLine,
    LoadingPot,
    RouterLink,
    Sheet,
    StepTimer,
    Sticker,
    WallCard,
    WindowLight,
  ],
  providers: [Alarm, CookTimers, ScreenLock],
  templateUrl: './cook-page.html',
  styleUrl: './cook-page.css',
  host: {
    // The recipe wears its own theme and font.
    '[attr.data-theme]': 'recipe()?.theme_id',
    '[attr.data-font]': 'recipe()?.font_id',
    '(click)': 'useTap()',
  },
})
export class CookPage {
  readonly id = input.required<string>();
  /** The step lives in the address, so that a reload does not lose the place. */
  readonly paso = input<string>();
  readonly porciones = input<string>();

  protected readonly timers = inject(CookTimers);
  protected readonly screen = inject(ScreenLock);
  private readonly alarm = inject(Alarm);
  private readonly router = inject(Router);
  private readonly injector = inject(Injector);
  private readonly heading = viewChild<ElementRef<HTMLElement>>('heading');

  protected readonly resource = apiResource('/recipes/{recipe}', () => ({
    path: { recipe: this.id() },
  }));
  protected readonly recipe = computed(() =>
    this.resource.hasValue() ? this.resource.value().data : null,
  );
  protected readonly error = computed(() => toApiError(this.resource.error()));

  protected readonly stepCount = computed(() => this.recipe()?.steps.length ?? 0);
  /** From 1. One more than the last step means that the recipe is finished. */
  protected readonly position = computed(() => {
    const position = Math.trunc(Number(this.paso() ?? 1)) || 1;
    return Math.min(Math.max(position, 1), this.stepCount() + 1);
  });
  protected readonly step = computed(() => this.recipe()?.steps[this.position() - 1] ?? null);
  protected readonly photo = computed(() => {
    const id = this.step()?.image_id;
    return (id && this.recipe()?.images.find((image) => image.id === id)) || null;
  });

  protected readonly servings = computed(() =>
    readServings(this.porciones(), this.recipe()?.servings ?? 1),
  );
  /** Ingredients in a row with the same group name go under one heading. */
  protected readonly ingredientGroups = computed(() => {
    const groups: { name: string | null; ingredients: Ingredient[] }[] = [];
    for (const ingredient of this.recipe()?.ingredients ?? []) {
      const last = groups.at(-1);
      if (last && last.name === ingredient.group_name) {
        last.ingredients.push(ingredient);
      } else {
        groups.push({ name: ingredient.group_name, ingredients: [ingredient] });
      }
    }
    return groups;
  });

  /** The timer of the step on screen has its own place. */
  protected readonly otherTimers = computed(() =>
    this.timers
      .timers()
      .filter(({ step }) => step !== this.position())
      .map((timer) => ({ ...timer, clock: clockTime(timer.secondsLeft) })),
  );
  protected readonly announcement = computed(() =>
    this.timers
      .timers()
      .filter(({ state }) => state === 'done')
      .map(({ step }) => `Terminó el temporizador del paso ${step}.`)
      .join(' '),
  );

  protected readonly showingIngredients = signal(false);
  protected readonly noticeClosed = signal(false);
  protected readonly showsScreenNotice = computed(
    () => !this.noticeClosed() && ['needs-tap', 'unavailable'].includes(this.screen.state()),
  );
  protected readonly askingToLeave = signal(false);
  private answer?: (leave: boolean) => void;

  constructor() {
    effect(() => {
      const recipe = this.recipe();
      if (recipe) {
        untracked(() => this.timers.open(`${recipe.id}:${recipe.version}`));
      }
    });
    effect(() => {
      if (!this.askingToLeave()) {
        this.answerLeaving(false);
      }
    });
  }

  /** The timers only ring on this page. */
  canLeave(): boolean | Promise<boolean> {
    if (!this.timers.unfinished()) {
      this.timers.clear();
      return true;
    }
    this.askingToLeave.set(true);
    return new Promise((resolve) => (this.answer = resolve));
  }

  protected answerLeaving(leave: boolean): void {
    if (leave) {
      this.timers.clear();
    }
    this.answer?.(leave);
    this.answer = undefined;
    this.askingToLeave.set(false);
  }

  protected async goTo(position: number): Promise<void> {
    await this.router.navigate([], {
      queryParams: { paso: position },
      queryParamsHandling: 'merge',
      // The back button leaves the kitchen instead of going through every step.
      replaceUrl: true,
    });
    // At both ends the button that was pressed is gone.
    if (position === 1 || position > this.stepCount()) {
      afterNextRender(() => this.heading()?.nativeElement.focus({ preventScroll: true }), {
        injector: this.injector,
      });
    }
  }

  /** Browsers only allow some things during a tap, and any of them will do. */
  protected useTap(): void {
    void this.screen.request({ byTap: true });
    if (this.timers.timers().length) {
      this.alarm.unlock();
    }
  }
}

/** Resources wrap what is not an Error. Anything that is not an ApiError is a bug. */
function toApiError(error: unknown): ApiError | null {
  if (!error) {
    return null;
  }
  const cause = error instanceof ApiError ? error : (error as Error).cause;
  if (cause instanceof ApiError) {
    return cause;
  }
  throw error;
}
