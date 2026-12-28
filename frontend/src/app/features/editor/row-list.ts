import { WritableSignal, computed, linkedSignal, signal } from '@angular/core';
import { Move, moveItem } from './sortable';

/** What the ingredient and step lists do alike: move, remove, undo and tell it to screen readers. */
export class RowList<T extends { key: number }> {
  /** Row whose options are open. */
  private readonly selectedKey = signal<number | null>(null);
  readonly selectedIndex = computed(() =>
    this.rows().findIndex((row) => row.key === this.selectedKey()),
  );
  readonly selected = computed(() => this.rows().at(this.selectedIndex()));
  readonly optionsOpen = linkedSignal(() => this.selectedKey() !== null);

  readonly removed = signal<{ row: T; index: number; name: string } | null>(null);
  readonly announcement = signal('');

  constructor(
    readonly rows: WritableSignal<T[]>,
    private readonly nameOf: (row: T, index: number) => string,
  ) {}

  name(index: number): string {
    return this.nameOf(this.rows()[index], index);
  }

  openOptions(row: T): void {
    this.selectedKey.set(row.key);
    this.optionsOpen.set(true);
  }

  insert(index: number, row: T): void {
    this.rows.update((rows) => [...rows.slice(0, index), row, ...rows.slice(index)]);
  }

  move(move: Move): void {
    const name = this.name(move.from);
    this.rows.update((rows) => moveItem(rows, move));
    this.announcement.set(`${name}: lugar ${move.to + 1} de ${this.rows().length}.`);
  }

  moveSelected(by: 1 | -1): void {
    const from = this.selectedIndex();
    this.move({ from, to: from + by });
  }

  removeSelected(): void {
    const index = this.selectedIndex();
    this.removed.set({ row: this.rows()[index], index, name: this.name(index) });
    this.rows.update((rows) => rows.filter((_, i) => i !== index));
    this.optionsOpen.set(false);
  }

  undoRemove(): void {
    const removed = this.removed();
    if (removed) {
      this.insert(removed.index, removed.row);
      this.removed.set(null);
    }
  }
}
