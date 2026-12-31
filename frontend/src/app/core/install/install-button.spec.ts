import { ComponentFixture, TestBed } from '@angular/core/testing';
import { InstallButton } from './install-button';

const ANDROID =
  'Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 Chrome/143.0 Mobile Safari/537.36';
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) Version/26.0 Safari/604.1';
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Version/26.0 Safari/605.1.15';

function render(userAgent: string, { touchPoints = 0, standalone = false } = {}) {
  vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(userAgent);
  vi.stubGlobal('matchMedia', () => ({ matches: standalone }));
  Object.defineProperty(navigator, 'maxTouchPoints', { value: touchPoints, configurable: true });
  const fixture = TestBed.createComponent(InstallButton);
  fixture.detectChanges();
  return fixture;
}

function button(fixture: ComponentFixture<InstallButton>): HTMLButtonElement | null {
  return (fixture.nativeElement as HTMLElement).querySelector('button[appButton]');
}

async function tap(fixture: ComponentFixture<InstallButton>): Promise<void> {
  button(fixture)!.click();
  await fixture.whenStable();
}

function offerInstall(prompt = vi.fn().mockResolvedValue({ outcome: 'accepted' })) {
  const event = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), { prompt });
  window.dispatchEvent(event);
  return { event, prompt };
}

describe('InstallButton', () => {
  beforeEach(() => {
    // jsdom has the element, but cannot open it.
    HTMLDialogElement.prototype.showModal = function () {
      this.open = true;
    };
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    Reflect.deleteProperty(navigator, 'maxTouchPoints');
  });

  it('opens the dialog of the browser on Android', async () => {
    const fixture = render(ANDROID);
    const { event, prompt } = offerInstall();
    await tap(fixture);
    expect(event.defaultPrevented).toBe(true);
    expect(prompt).toHaveBeenCalledOnce();
    expect(fixture.nativeElement.querySelector('dialog').open).toBe(false);
  });

  it('shows the steps of Chrome while the browser does not offer it', async () => {
    const fixture = render(ANDROID);
    await tap(fixture);
    expect(fixture.nativeElement.querySelector('dialog').open).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('Agregar a la pantalla principal');
  });

  it.each([
    ['iPhone', IPHONE, 5],
    ['iPad', MAC, 5],
  ])('shows the steps of Safari on an %s', async (_name, userAgent, touchPoints) => {
    const fixture = render(userAgent, { touchPoints });
    await tap(fixture);
    expect(fixture.nativeElement.querySelector('dialog').open).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('Agregar a Inicio');
  });

  it('appears on a computer only when the browser offers it', async () => {
    const fixture = render(MAC);
    expect(button(fixture)).toBeNull();
    offerInstall();
    await fixture.whenStable();
    expect(button(fixture)).not.toBeNull();
  });

  it('goes away inside the app and once it is installed', async () => {
    expect(button(render(ANDROID, { standalone: true }))).toBeNull();

    TestBed.resetTestingModule();
    const fixture = render(ANDROID);
    window.dispatchEvent(new Event('appinstalled'));
    await fixture.whenStable();
    expect(button(fixture)).toBeNull();
  });
});
