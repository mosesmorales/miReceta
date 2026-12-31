import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiClient } from '../../core/api/api-client';
import { ApiError } from '../../core/api/api-error';
import type { Operation, SuccessBody } from '../../core/api/api-types';
import { WindowLight } from '../../shared/scene/window-light';
import { Button } from '../../shared/ui/button';
import { Control } from '../../shared/ui/field';
import { Notice } from '../../shared/ui/notice';
import { Sheet } from '../../shared/ui/sheet';

export type Account = SuccessBody<Operation<'/admin/users', 'get'>>['data'][number];

/** The accounts of the site, for admins: gives them a new password or deletes them. */
@Component({
  selector: 'app-users-page',
  imports: [Button, Control, DatePipe, Notice, RouterLink, Sheet, WindowLight],
  templateUrl: './users-page.html',
  styleUrl: './users-page.css',
})
export class UsersPage {
  private readonly api = inject(ApiClient);

  protected readonly accounts = signal<Account[]>([]);
  private readonly nextCursor = signal<string | null>(null);
  protected readonly hasMore = computed(() => this.nextCursor() !== null);
  protected readonly loading = signal(false);
  protected readonly loadError = signal('');
  /** What the list answers to, which is not always what the box says. */
  protected readonly search = signal('');
  private lastLoad = 0;

  protected readonly summary = computed(() => {
    const count = this.accounts().length;
    if (this.loading()) {
      return 'Buscando cuentas…';
    }
    if (this.loadError()) {
      return '';
    }
    if (count === 0) {
      return 'No hay cuentas con ese nombre o correo.';
    }
    if (this.hasMore()) {
      return `Las primeras ${count} cuentas`;
    }
    return count === 1 ? '1 cuenta' : `${count} cuentas`;
  });

  /** The account of the open sheet. It stays while the sheet closes. */
  protected readonly chosen = signal<Account | null>(null);
  protected readonly resetting = signal(false);
  protected readonly deleting = signal(false);
  protected readonly working = signal(false);
  protected readonly actionError = signal('');
  protected readonly newPassword = signal('');
  protected readonly copied = signal(false);
  protected readonly deletedName = signal('');

  constructor() {
    void this.load();
  }

  protected find(event: Event, search: string): void {
    event.preventDefault();
    this.search.set(search.trim());
    void this.load();
  }

  /** Starts over, or adds the next page. Only the last call counts: an older answer is ignored. */
  protected async load(more = false): Promise<void> {
    const load = ++this.lastLoad;
    this.loading.set(true);
    this.loadError.set('');
    try {
      const { data, meta } = await this.api.get('/admin/users', {
        query: { search: this.search(), cursor: more ? this.nextCursor() : null },
      });
      if (load === this.lastLoad) {
        this.accounts.update((accounts) => (more ? [...accounts, ...data] : data));
        this.nextCursor.set(meta.next_cursor);
      }
    } catch (error) {
      if (load === this.lastLoad) {
        this.loadError.set(messageOf(error));
      }
    } finally {
      if (load === this.lastLoad) {
        this.loading.set(false);
      }
    }
  }

  protected askToReset(account: Account): void {
    this.choose(account);
    this.resetting.set(true);
  }

  protected askToDelete(account: Account): void {
    this.choose(account);
    this.deleting.set(true);
  }

  protected async resetPassword({ id }: Account): Promise<void> {
    await this.run(async () => {
      const { data } = await this.api.post('/admin/users/{user}/password', { path: { user: id } });
      this.newPassword.set(data.password);
    });
  }

  /** Where the browser does not allow it, the password can still be selected by hand. */
  protected async copyPassword(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.newPassword());
      this.copied.set(true);
    } catch {
      this.actionError.set('No pudimos copiarla. Mantén presionada la contraseña para copiarla.');
    }
  }

  protected async delete({ id, name }: Account): Promise<void> {
    await this.run(async () => {
      await this.api.delete('/admin/users/{user}', { path: { user: id } });
      this.accounts.update((accounts) => accounts.filter((account) => account.id !== id));
      this.deletedName.set(name);
      this.deleting.set(false);
    });
  }

  private choose(account: Account): void {
    this.chosen.set(account);
    this.actionError.set('');
    this.newPassword.set('');
    this.copied.set(false);
    this.deletedName.set('');
  }

  private async run(action: () => Promise<void>): Promise<void> {
    this.working.set(true);
    this.actionError.set('');
    try {
      await action();
    } catch (error) {
      this.actionError.set(messageOf(error));
    } finally {
      this.working.set(false);
    }
  }
}

function messageOf(error: unknown): string {
  if (error instanceof ApiError) {
    return error.message;
  }
  throw error;
}
