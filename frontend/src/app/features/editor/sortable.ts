import {
  ChangeDetectorRef,
  DestroyRef,
  Directive,
  ElementRef,
  contentChildren,
  inject,
  output,
  signal,
} from '@angular/core';

export interface Move {
  from: number;
  to: number;
}

const DRAG_THRESHOLD = 4;
/** Near the edges of the window the page scrolls. The lower one also clears the navigation bar. */
const EDGE = { top: 130, bottom: 130 };
const SCROLL_STEP = 10;

interface Slot {
  element: HTMLElement;
  top: number;
  height: number;
}

interface Drag {
  item: SortableItem;
  slots: Slot[];
  from: number;
  to: number;
  startY: number;
  clientY: number;
  active: boolean;
}

/** Returns a copy with one element in another place. */
export function moveItem<T>(items: readonly T[], { from, to }: Move): T[] {
  const copy = [...items];
  copy.splice(to, 0, ...copy.splice(from, 1));
  return copy;
}

/** Where the dragged element lands: it takes a place when it covers half of what is there. */
export function dropIndex(
  slots: readonly { top: number; height: number }[],
  from: number,
  distance: number,
): number {
  const top = slots[from].top + distance;
  const bottom = top + slots[from].height;
  const middle = (index: number) => slots[index].top + slots[index].height / 2;

  let to = from;
  if (distance < 0) {
    while (to > 0 && top < middle(to - 1)) to--;
  } else {
    while (to < slots.length - 1 && bottom > middle(to + 1)) to++;
  }
  return to;
}

/**
 * Reorders a list by dragging a handle, or with the arrow keys on it. The list itself only changes
 * when the element is dropped: until then the elements are just drawn in another place.
 *
 *     <ul appSortable (moved)="move($event)">
 *       @for (row of rows(); track row.key) {
 *         <li appSortableItem><button appSortableHandle>…</button></li>
 *       }
 *     </ul>
 */
@Directive({ selector: '[appSortable]' })
export class Sortable {
  readonly moved = output<Move>();

  private readonly items = contentChildren<SortableItem>(SortableItem, { descendants: true });
  private readonly changes = inject(ChangeDetectorRef);
  private drag?: Drag;
  private frame = 0;
  private listeners?: AbortController;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.stop());
  }

  start(item: SortableItem, event: PointerEvent): void {
    if (event.button !== 0 || this.drag) {
      return;
    }

    const slots = this.items().map(({ element }) => {
      const { top, height } = element.getBoundingClientRect();
      return { element, top: top + scrollY, height };
    });
    const from = this.items().indexOf(item);
    this.drag = {
      item,
      slots,
      from,
      to: from,
      startY: event.clientY + scrollY,
      clientY: event.clientY,
      active: false,
    };

    this.listeners = new AbortController();
    const { signal } = this.listeners;
    const ifSame = (action: (e: PointerEvent) => void) => (e: PointerEvent) => {
      if (e.pointerId === event.pointerId) action(e);
    };
    document.addEventListener(
      'pointermove',
      ifSame((e) => this.follow(e)),
      { signal },
    );
    document.addEventListener(
      'pointerup',
      ifSame(() => this.drop()),
      { signal },
    );
    document.addEventListener(
      'pointercancel',
      ifSame(() => this.stop()),
      { signal },
    );
    document.addEventListener(
      'keydown',
      (e) => {
        if (e.key === 'Escape') this.stop();
      },
      { signal },
    );
  }

  /** Moves one place with the keyboard and keeps the focus on the handle. */
  step(item: SortableItem, handle: HTMLElement, by: 1 | -1): void {
    const from = this.items().indexOf(item);
    const to = from + by;
    if (to >= 0 && to < this.items().length) {
      this.moved.emit({ from, to });
      // Right away, so that a key held down keeps moving it.
      this.changes.detectChanges();
      handle.focus();
    }
  }

  private follow(event: PointerEvent): void {
    const drag = this.drag;
    if (!drag) {
      return;
    }

    drag.clientY = event.clientY;
    if (!drag.active && Math.abs(event.clientY + scrollY - drag.startY) >= DRAG_THRESHOLD) {
      drag.active = true;
      drag.item.dragging.set(true);
      this.frame = requestAnimationFrame(() => this.scrollNearEdges());
    }
    if (drag.active) {
      this.draw(drag);
    }
  }

  private draw(drag: Drag): void {
    const { slots, from } = drag;
    const distance = drag.clientY + scrollY - drag.startY;
    const to = (drag.to = dropIndex(slots, from, distance));
    const next = slots[from + 1];
    const previous = slots[from - 1];
    // The place it leaves behind, with the space between elements.
    const size = next
      ? next.top - slots[from].top
      : previous
        ? slots[from].top + slots[from].height - (previous.top + previous.height)
        : 0;

    slots.forEach(({ element }, index) => {
      const shift =
        index === from
          ? distance
          : index > from && index <= to
            ? -size
            : index < from && index >= to
              ? size
              : 0;
      element.style.translate = shift ? `0 ${shift}px` : '';
      element.style.transition = index === from ? '' : 'translate 0.15s';
    });
  }

  private scrollNearEdges(): void {
    const drag = this.drag;
    if (!drag) {
      return;
    }
    const step =
      drag.clientY < EDGE.top
        ? -SCROLL_STEP
        : drag.clientY > innerHeight - EDGE.bottom
          ? SCROLL_STEP
          : 0;
    if (step) {
      scrollBy(0, step);
      this.draw(drag);
    }
    this.frame = requestAnimationFrame(() => this.scrollNearEdges());
  }

  private drop(): void {
    const drag = this.drag;
    this.stop();
    if (drag?.active && drag.from !== drag.to) {
      this.moved.emit({ from: drag.from, to: drag.to });
    }
  }

  private stop(): void {
    cancelAnimationFrame(this.frame);
    this.listeners?.abort();
    this.drag?.item.dragging.set(false);
    this.drag?.slots.forEach(({ element }) => {
      element.style.translate = '';
      element.style.transition = '';
    });
    this.drag = undefined;
  }
}

@Directive({
  selector: '[appSortableItem]',
  host: {
    '[class.dragging]': 'dragging()',
    '[style.position]': 'dragging() ? "relative" : null',
    '[style.z-index]': 'dragging() ? 5 : null',
  },
})
export class SortableItem {
  readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly dragging = signal(false);
}

@Directive({
  selector: 'button[appSortableHandle]',
  host: {
    type: 'button',
    '[style.touch-action]': '"none"',
    '[style.cursor]': 'item.dragging() ? "grabbing" : "grab"',
    '(pointerdown)': 'list.start(item, $event)',
    '(contextmenu)': '$event.preventDefault()',
    '(keydown.arrowUp)': 'step($event, -1)',
    '(keydown.arrowDown)': 'step($event, 1)',
  },
})
export class SortableHandle {
  protected readonly list = inject(Sortable);
  protected readonly item = inject(SortableItem);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  protected step(event: Event, by: 1 | -1): void {
    event.preventDefault();
    this.list.step(this.item, this.element, by);
  }
}
