import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { FormField } from '@angular/forms/signals';
import { Router } from '@angular/router';
import { ApiError } from '../../core/api/api-error';
import { AccountChanges, Session } from '../../core/session/session';
import { FontPicker } from '../../shared/fonts/font-picker';
import type { FontId } from '../../shared/fonts/fonts';
import { Button } from '../../shared/ui/button';
import { Control, Field } from '../../shared/ui/field';
import { Notice } from '../../shared/ui/notice';
import { ThemePicker } from '../../shared/ui/theme-picker';
import { THEMES, ThemeId } from '../../shared/ui/themes';
import { AccountForm, nameRules } from './account-form';

type Look = Pick<AccountChanges, 'theme_id' | 'font_id'>;

const initialFont = (theme: ThemeId | null) => THEMES.find(({ id }) => id === theme)?.font;

@Component({
  selector: 'app-settings-page',
  imports: [Button, Control, Field, FontPicker, FormField, Notice, ThemePicker],
  templateUrl: './settings-page.html',
})
export class SettingsPage {
  protected readonly session = inject(Session);
  private readonly router = inject(Router);

  /** What the person chose and the API has not confirmed yet. */
  private readonly unsavedLook = signal<Look>({});
  protected readonly theme = computed(
    () => this.unsavedLook().theme_id ?? this.session.user()?.theme_id ?? null,
  );
  protected readonly font = computed(
    () => this.unsavedLook().font_id ?? this.session.user()?.font_id ?? null,
  );
  protected readonly savingLook = signal(false);
  protected readonly lookSaved = signal(false);
  protected readonly lookError = signal('');

  private readonly nameModel = signal({ name: this.session.user()?.name ?? '' });
  protected readonly nameForm = new AccountForm(this.nameModel, (path) => nameRules(path.name));
  protected readonly nameSaved = linkedSignal({ source: this.nameModel, computation: () => false });

  protected readonly signingOut = signal(false);
  protected readonly signOutError = signal('');

  /** The font follows the theme until the person picks one of their own. */
  protected chooseTheme(theme: ThemeId | null): void {
    if (theme) {
      const keepsInitialFont = this.font() === initialFont(this.theme());
      const font = keepsInitialFont ? initialFont(theme) : undefined;
      void this.saveLook({ theme_id: theme, ...(font && { font_id: font }) });
    }
  }

  protected chooseFont(font: FontId | null): void {
    if (font) {
      void this.saveLook({ font_id: font });
    }
  }

  /**
   * Sends one request at a time. Moving through the options with the arrow keys picks several in a
   * row, and answers that arrive out of order would leave the wrong one.
   */
  private async saveLook(changes: Look): Promise<void> {
    this.unsavedLook.update((look) => ({ ...look, ...changes }));
    this.lookError.set('');
    if (this.savingLook()) {
      return;
    }

    this.savingLook.set(true);
    this.lookSaved.set(false);
    try {
      let sent: Look;
      do {
        sent = this.unsavedLook();
        await this.session.update(sent);
      } while (sent !== this.unsavedLook());
      this.lookSaved.set(true);
    } catch (error) {
      this.lookError.set(messageOf(error));
    } finally {
      this.unsavedLook.set({});
      this.savingLook.set(false);
    }
  }

  protected async saveName(event: Event): Promise<void> {
    event.preventDefault();
    this.nameSaved.set(false);
    if (await this.nameForm.submit(({ name }) => this.session.update({ name: name.trim() }))) {
      this.nameSaved.set(true);
    }
  }

  protected async signOut(): Promise<void> {
    this.signingOut.set(true);
    this.signOutError.set('');
    try {
      await this.session.signOut();
      await this.router.navigateByUrl('/entrar');
    } catch (error) {
      this.signOutError.set(messageOf(error));
    } finally {
      this.signingOut.set(false);
    }
  }
}

function messageOf(error: unknown): string {
  if (error instanceof ApiError) {
    return error.message;
  }
  throw error;
}
