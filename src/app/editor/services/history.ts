/**
 * Linear undo/redo history of immutable states.
 *
 * Each step is a named action together with the state before it. States are
 * expected to share structure (the editor stores arrays of immutable
 * annotations), so a step costs a few references – never a copy of the
 * screenshot.
 */

export interface HistoryStep<T> {
  /** What the user did, e.g. `move` or `add-arrow`. */
  readonly label: string;
  readonly state: T;
}

export class History<T> {
  private past: HistoryStep<T>[] = [];
  private future: HistoryStep<T>[] = [];

  constructor(
    private current: T,
    private readonly limit = 200,
  ) {}

  get present(): T {
    return this.current;
  }

  get canUndo(): boolean {
    return this.past.length > 0;
  }

  get canRedo(): boolean {
    return this.future.length > 0;
  }

  /** Label of the action that `undo()` would revert. */
  get undoLabel(): string | null {
    return this.past.at(-1)?.label ?? null;
  }

  get redoLabel(): string | null {
    return this.future.at(-1)?.label ?? null;
  }

  /** Records `next` as the result of the action `label`. Clears the redo stack. */
  push(next: T, label: string): void {
    this.past.push({ label, state: this.current });
    if (this.past.length > this.limit) {
      this.past.shift();
    }
    this.current = next;
    this.future = [];
  }

  /** Reverts the last action and returns its label, or `null`. */
  undo(): string | null {
    const step = this.past.pop();
    if (!step) {
      return null;
    }
    this.future.push({ label: step.label, state: this.current });
    this.current = step.state;
    return step.label;
  }

  /** Re-applies the last reverted action and returns its label, or `null`. */
  redo(): string | null {
    const step = this.future.pop();
    if (!step) {
      return null;
    }
    this.past.push({ label: step.label, state: this.current });
    this.current = step.state;
    return step.label;
  }

  /** Forgets everything and starts over from `state`. */
  reset(state: T): void {
    this.past = [];
    this.future = [];
    this.current = state;
  }
}
