import {
  type BrowserContext,
  type Locator,
  type Page,
  expect,
  test as base,
} from '@playwright/test';
import { randomInt, randomUUID } from 'node:crypto';
import { type Account, Api } from './api';

export { expect };

interface Fixtures {
  /** The API with the session of the browser. */
  api: Api;
  /** A new account, already signed in in the browser. */
  account: Account;
}

export const test = base.extend<Fixtures>({
  // The API limits the attempts per address. With its own, no test spends the attempts of another.
  extraHTTPHeaders: async ({}, use) => {
    const byte = () => randomInt(1, 255);
    await use({ 'X-Forwarded-For': `10.${byte()}.${byte()}.${byte()}` });
  },

  // Every page of every test must stay free of errors.
  context: async ({ context }, use) => {
    const problems = watchProblems(context);
    await use(context);
    expect(problems, 'errores en la consola o en el servidor').toEqual([]);
  },

  api: async ({ context, baseURL }, use) => {
    await use(new Api(context.request, baseURL!));
  },

  account: async ({ api }, use) => {
    const account = newAccount();
    await api.post('/auth/register', account);
    // Otherwise the first page would be the one that asks for a theme.
    await api.patch('/me', { theme_chosen: true });
    await use(account);
  },
});

export function newAccount(): Account {
  return { name: 'Prueba', email: `e2e-${randomUUID()}@example.com`, password: randomUUID() };
}

/** Collects what goes wrong in any page of the context. */
export function watchProblems(context: BrowserContext): string[] {
  const problems: string[] = [];
  context.on('weberror', (error) => problems.push(error.error().stack ?? String(error.error())));
  context.on('console', (message) => {
    // Chrome also writes here the answers the site expects, such as the 401 without a session.
    if (message.type() === 'error' && !message.text().startsWith('Failed to load resource')) {
      problems.push(message.text());
    }
  });
  context.on('response', (response) => {
    if (response.status() >= 500) {
      problems.push(`${response.status()} ${response.url()}`);
    }
  });
  return problems;
}

/** For images: one that did not arrive has no size. */
export async function expectPhotoLoaded(photo: Locator): Promise<void> {
  // Some wait until they are on screen to download.
  await photo.scrollIntoViewIfNeeded();
  await expect
    .poll(() => photo.evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBeGreaterThan(0);
}

export async function expectNoSidewaysScroll(page: Page): Promise<void> {
  const extra = await page.evaluate(() => {
    const { scrollWidth, clientWidth } = document.documentElement;
    return scrollWidth - clientWidth;
  });
  expect(extra, `desplazamiento horizontal en ${page.url()}`).toBeLessThanOrEqual(0);
}
