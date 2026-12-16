import { Injectable, computed, signal } from '@angular/core';

import { Annotation, inPaintOrder } from '../models/annotation';
import { History } from './history';

/** Names of the undoable actions. */
export type EditAction =
  | 'add-text'
  | 'add-highlight'
  | 'add-arrow'
  | 'add-pen'
  | 'add-cross'
  | 'add-line'
  | 'move'
  | 'resize'
  | 'reshape'
  | 'edit-text'
  | 'recolor'
  | 'restyle'
  | 'delete'
  | 'clear';

function sameList(a: readonly Annotation[], b: readonly Annotation[]): boolean {
  return a.length === b.length && a.every((annotation, index) => annotation === b[index]);
}

/**
 * The document: the list of annotations plus its undo/redo history.
 *
 * Besides one-shot edits there are *gestures* (dragging, typing): during a
 * gesture the visible state changes freely through `preview()`, and only
 * `commitGesture()` records it – as a single undoable step.
 */
@Injectable()
export class EditorDocument {
  private readonly history = new History<readonly Annotation[]>([]);
  private readonly state = signal<readonly Annotation[]>([]);
  /** Bumped whenever the history changes, so the computeds below update. */
  private readonly revision = signal(0);
  private inGesture = false;

  /** Current annotations in creation order, including a running gesture. */
  readonly annotations = this.state.asReadonly();
  /** The same back to front, as they are painted. */
  readonly painted = computed(() => inPaintOrder(this.state()));
  readonly isEmpty = computed(() => this.state().length === 0);
  readonly canUndo = computed(() => this.revision() >= 0 && this.history.canUndo);
  readonly canRedo = computed(() => this.revision() >= 0 && this.history.canRedo);

  get(id: string | null): Annotation | undefined {
    return id === null ? undefined : this.state().find((annotation) => annotation.id === id);
  }

  add(annotation: Annotation): void {
    this.record([...this.history.present, annotation], `add-${annotation.type}`);
  }

  /** Replaces the annotation with the same id. */
  replace(annotation: Annotation, action: EditAction): void {
    this.record(
      this.history.present.map((existing) =>
        existing.id === annotation.id ? annotation : existing,
      ),
      action,
    );
  }

  remove(id: string): void {
    this.record(
      this.history.present.filter((annotation) => annotation.id !== id),
      'delete',
    );
  }

  clear(): void {
    this.record([], 'clear');
  }

  /** Starts a gesture. An unfinished previous gesture is discarded. */
  beginGesture(): void {
    this.state.set(this.history.present);
    this.inGesture = true;
  }

  /** Shows `annotation` (new, or replacing the one with its id) without recording it. */
  preview(annotation: Annotation): void {
    if (!this.inGesture) {
      return;
    }
    const current = this.state();
    const exists = current.some((existing) => existing.id === annotation.id);
    this.state.set(
      exists
        ? current.map((existing) => (existing.id === annotation.id ? annotation : existing))
        : [...current, annotation],
    );
  }

  /** Removes an annotation for the duration of the gesture. */
  previewRemove(id: string): void {
    if (this.inGesture) {
      this.state.set(this.state().filter((annotation) => annotation.id !== id));
    }
  }

  /** Records the gesture as one step. Returns whether anything changed. */
  commitGesture(action: EditAction): boolean {
    if (!this.inGesture) {
      return false;
    }
    this.inGesture = false;
    return this.record(this.state(), action);
  }

  /** Ends the gesture and restores the state from before it. */
  cancelGesture(): void {
    if (this.inGesture) {
      this.inGesture = false;
      this.state.set(this.history.present);
    }
  }

  undo(): void {
    this.cancelGesture();
    if (this.history.undo() !== null) {
      this.sync();
    }
  }

  redo(): void {
    this.cancelGesture();
    if (this.history.redo() !== null) {
      this.sync();
    }
  }

  /** New screenshot: empty document, empty history. */
  reset(): void {
    this.inGesture = false;
    this.history.reset([]);
    this.sync();
  }

  private record(next: readonly Annotation[], action: string): boolean {
    this.inGesture = false;
    if (sameList(next, this.history.present)) {
      this.state.set(this.history.present);
      return false;
    }
    this.history.push(next, action);
    this.sync();
    return true;
  }

  private sync(): void {
    this.state.set(this.history.present);
    this.revision.update((revision) => revision + 1);
  }
}
