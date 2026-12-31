import { Service, computed, inject, signal } from '@angular/core';
import { ApiClient } from '../api/api-client';
import { ApiError } from '../api/api-error';
import type { Operation, RequestOptions, SuccessBody } from '../api/api-types';

export type User = SuccessBody<Operation<'/me', 'get'>>['data'];
export type Credentials = RequestOptions<Operation<'/auth/login', 'post'>>['body'];
export type Registration = RequestOptions<Operation<'/auth/register', 'post'>>['body'];
export type PasswordChange = RequestOptions<Operation<'/me/password', 'put'>>['body'];
export type AccountChanges = NonNullable<RequestOptions<Operation<'/me', 'patch'>>['body']>;

/**
 * Who is using the site. The session itself lives in an HttpOnly cookie; this only knows the
 * account behind it. Every method rejects with an ApiError.
 */
@Service()
export class Session {
  private readonly api = inject(ApiClient);
  private readonly account = signal<User | null>(null);
  private readonly loadError = signal<ApiError | null>(null);
  private loading?: Promise<void>;

  readonly user = this.account.asReadonly();
  readonly isSignedIn = computed(() => this.account() !== null);
  /** Why the session could not be checked. Having no session is not an error. */
  readonly error = this.loadError.asReadonly();

  /** Asks the API once who is signed in. After a failure, calling it again retries. */
  load(): Promise<void> {
    return (this.loading ??= this.fetchUser());
  }

  async signIn(credentials: Credentials): Promise<void> {
    this.start((await this.api.post('/auth/login', { body: credentials })).data);
  }

  async register(registration: Registration): Promise<void> {
    this.start((await this.api.post('/auth/register', { body: registration })).data);
  }

  async signOut(): Promise<void> {
    await this.api.post('/auth/logout');
    this.end();
  }

  /** Changes the name, theme or font of the account. */
  async update(changes: AccountChanges): Promise<void> {
    this.account.set((await this.api.patch('/me', { body: changes })).data);
  }

  /** Closes the other sessions of the account, but not this one. */
  async changePassword(passwords: PasswordChange): Promise<void> {
    await this.api.put('/me/password', { body: passwords });
  }

  /**
   * Stops asking for a theme. It does not wait for the API: if that fails, the person can go on and
   * the question comes back another day.
   */
  skipThemeChoice(): void {
    this.account.update((user) => user && { ...user, theme_chosen: true });
    this.api.patch('/me', { body: { theme_chosen: true } }).catch(() => undefined);
  }

  /** Forgets the account without calling the API, for when the server already ended the session. */
  end(): void {
    this.start(null);
  }

  private start(user: User | null): void {
    this.account.set(user);
    this.loadError.set(null);
    this.loading = Promise.resolve();
  }

  private async fetchUser(): Promise<void> {
    try {
      this.start((await this.api.get('/me')).data);
    } catch (error) {
      if (!(error instanceof ApiError)) {
        throw error;
      }
      if (error.status === 401) {
        this.end();
      } else {
        this.loadError.set(error);
        this.loading = undefined;
      }
    }
  }
}
