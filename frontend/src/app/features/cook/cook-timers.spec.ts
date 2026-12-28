import { TestBed } from '@angular/core/testing';
import { Alarm } from './alarm';
import { CookTimers } from './cook-timers';

describe('CookTimers', () => {
  const alarm = { start: vi.fn(), stop: vi.fn() };
  let timers: CookTimers;

  const open = (key = 'r1:1') => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [CookTimers, { provide: Alarm, useValue: alarm }],
    });
    timers = TestBed.inject(CookTimers);
    timers.open(key);
    TestBed.tick();
  };
  const pass = (seconds: number) => {
    vi.advanceTimersByTime(seconds * 1000);
    TestBed.tick();
  };

  beforeEach(() => {
    vi.useFakeTimers();
    sessionStorage.clear();
    vi.clearAllMocks();
    open();
  });
  afterEach(() => vi.useRealTimers());

  it('counts several steps at once and rings when one ends', () => {
    timers.start(3, 60);
    timers.start(1, 600);
    TestBed.tick();
    pass(59);
    expect(timers.timers()).toEqual([
      { step: 1, secondsLeft: 541, state: 'running' },
      { step: 3, secondsLeft: 1, state: 'running' },
    ]);
    expect(alarm.start).not.toHaveBeenCalled();

    pass(1);
    expect(timers.timers()[1]).toEqual({ step: 3, secondsLeft: 0, state: 'done' });
    expect(alarm.start).toHaveBeenCalledTimes(1);

    alarm.stop.mockClear();
    timers.remove(3);
    TestBed.tick();
    expect(alarm.stop).toHaveBeenCalled();
    expect(timers.timers()).toHaveLength(1);
  });

  it('stops the clock while paused', () => {
    timers.start(1, 60);
    TestBed.tick();
    pass(20);
    timers.pause(1);
    TestBed.tick();
    pass(300);
    expect(timers.timers()).toEqual([{ step: 1, secondsLeft: 40, state: 'paused' }]);

    timers.addMinute(1);
    timers.resume(1);
    TestBed.tick();
    pass(10);
    expect(timers.timers()).toEqual([{ step: 1, secondsLeft: 90, state: 'running' }]);
  });

  it('adds a full minute to a timer that ended a while ago', () => {
    timers.start(1, 5);
    TestBed.tick();
    pass(30);
    timers.addMinute(1);
    expect(timers.timers()).toEqual([{ step: 1, secondsLeft: 60, state: 'running' }]);
  });

  it('keeps counting through a reload, but not into another version of the recipe', () => {
    timers.start(2, 60);
    vi.advanceTimersByTime(15_000);
    open();
    expect(timers.timers()).toEqual([{ step: 2, secondsLeft: 45, state: 'running' }]);
    open('r1:2');
    expect(timers.timers()).toEqual([]);
  });
});
