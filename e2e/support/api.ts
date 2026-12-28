import { type APIRequestContext, expect } from '@playwright/test';
import type { components } from '../../frontend/src/app/core/api/schema';

export interface Account {
  name: string;
  email: string;
  password: string;
}

export type Recipe = components['schemas']['RecipeResource'];

/** Prepares and checks data without going through the screens. */
export class Api {
  constructor(
    private readonly request: APIRequestContext,
    private readonly site: string,
  ) {}

  async getRecipe(id: string): Promise<Recipe> {
    const response = await this.request.get(`/api/recipes/${id}`, { headers: this.headers() });
    expect(response.status()).toBe(200);
    return (await response.json()).data;
  }

  /** Creates a recipe with this content and gives its id. */
  async createRecipe(content: Partial<Recipe>): Promise<string> {
    const draft: Recipe = await this.post('/recipes');
    await this.send('put', `/recipes/${draft.id}`, {
      title: '',
      description: '',
      category: null,
      servings: 4,
      prep_minutes: null,
      cook_minutes: null,
      difficulty: null,
      theme_id: null,
      font_id: null,
      cover_image_id: null,
      ingredients: [],
      steps: [],
      tags: [],
      ...content,
      version: draft.version,
    });
    return draft.id;
  }

  post(path: string, data?: object) {
    return this.send('post', path, data);
  }

  patch(path: string, data: object) {
    return this.send('patch', path, data);
  }

  private async send(method: 'post' | 'put' | 'patch', path: string, data?: object) {
    // Laravel answers only to who returns its CSRF cookie in a header, as the site does.
    await this.request.get('/api/sanctum/csrf-cookie', { headers: this.headers() });
    const { cookies } = await this.request.storageState();
    const token = cookies.find(({ name }) => name === 'XSRF-TOKEN')?.value ?? '';
    const response = await this.request[method](`/api${path}`, {
      data,
      headers: { ...this.headers(), 'X-XSRF-TOKEN': decodeURIComponent(token) },
    });
    expect(response.ok(), `${method} ${path}: ${response.status()}`).toBe(true);
    return (await response.json()).data;
  }

  /** Sanctum uses the session only when the request says it comes from the site. */
  private headers() {
    return { Accept: 'application/json', Referer: this.site };
  }
}
