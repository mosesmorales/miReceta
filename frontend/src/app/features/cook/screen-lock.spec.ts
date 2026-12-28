import { TestBed } from '@angular/core/testing';
import { ScreenLock } from './screen-lock';

class FakeSentinel extends EventTarget {
  release = vi.fn(async () => void this.dispatchEvent(new Event('release')));
}

describe('ScreenLock', () => {
  const setWakeLock = (request?: () => Promise<FakeSentinel>) =>
    Object.defineProperty(navigator, 'wakeLock', {
      value: request && { request },
      configurable: true,
    });
  const setVisibility = (state: string) =>
    Object.defineProperty(document, 'visibilityState', { value: state, configurable: true });
  const open = () => {
    TestBed.configureTestingModule({ providers: [ScreenLock] });
    return TestBed.inject(ScreenLock);
  };

  afterEach(() => {
    Reflect.deleteProperty(navigator, 'wakeLock');
    Reflect.deleteProperty(document, 'visibilityState');
  });

  it('says when the browser cannot do it', () => {
    expect(open().state()).toBe('unavailable');
  });

  it('asks again with a tap when the first request was refused', async () => {
    const request = vi
      .fn(async () => new FakeSentinel())
      .mockRejectedValueOnce(new DOMException('', 'NotAllowedError'));
    setWakeLock(request);
    const screen = open();
    await vi.waitFor(() => expect(screen.state()).toBe('needs-tap'));

    await screen.request({ byTap: true });
    expect(screen.state()).toBe('on');
    await screen.request();
    expect(request).toHaveBeenCalledTimes(2);
  });

  it('stops offering it when it is refused even with a tap', async () => {
    setWakeLock(() => Promise.reject(new DOMException('', 'NotAllowedError')));
    const screen = open();
    await vi.waitFor(() => expect(screen.state()).toBe('needs-tap'));
    await screen.request({ byTap: true });
    expect(screen.state()).toBe('unavailable');
  });

  it('gets the lock back when the page is visible again, without a warning in between', async () => {
    const sentinel = new FakeSentinel();
    const request = vi.fn(async () => sentinel);
    setWakeLock(request);
    const screen = open();
    await vi.waitFor(() => expect(screen.state()).toBe('on'));

    setVisibility('hidden');
    sentinel.dispatchEvent(new Event('release'));
    expect(screen.state()).toBe('on');

    setVisibility('visible');
    document.dispatchEvent(new Event('visibilitychange'));
    await vi.waitFor(() => expect(request).toHaveBeenCalledTimes(2));
  });

  it('lets the screen turn off after leaving, even if the lock arrives late', async () => {
    const sentinel = new FakeSentinel();
    let grant!: (sentinel: FakeSentinel) => void;
    setWakeLock(() => new Promise((resolve) => (grant = resolve)));
    open();
    TestBed.resetTestingModule();
    grant(sentinel);
    await vi.waitFor(() => expect(sentinel.release).toHaveBeenCalled());
  });
});
