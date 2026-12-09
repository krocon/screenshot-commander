import { History } from './history';

describe('History', () => {
  it('starts without anything to undo or redo', () => {
    const history = new History('a');
    expect(history.present).toBe('a');
    expect(history.canUndo).toBe(false);
    expect(history.canRedo).toBe(false);
    expect(history.undo()).toBeNull();
    expect(history.redo()).toBeNull();
  });

  it('undoes and redoes actions in order and reports their labels', () => {
    const history = new History('a');
    history.push('b', 'first');
    history.push('c', 'second');

    expect(history.undoLabel).toBe('second');
    expect(history.undo()).toBe('second');
    expect(history.present).toBe('b');
    expect(history.redoLabel).toBe('second');
    expect(history.undo()).toBe('first');
    expect(history.present).toBe('a');
    expect(history.canUndo).toBe(false);

    expect(history.redo()).toBe('first');
    expect(history.redo()).toBe('second');
    expect(history.present).toBe('c');
    expect(history.canRedo).toBe(false);
  });

  it('drops the redo stack when a new action is recorded', () => {
    const history = new History('a');
    history.push('b', 'first');
    history.undo();
    history.push('x', 'other');

    expect(history.canRedo).toBe(false);
    expect(history.present).toBe('x');
    history.undo();
    expect(history.present).toBe('a');
  });

  it('keeps at most `limit` steps', () => {
    const history = new History(0, 3);
    for (let value = 1; value <= 5; value++) {
      history.push(value, `step-${value}`);
    }
    let steps = 0;
    while (history.undo() !== null) {
      steps++;
    }
    expect(steps).toBe(3);
    expect(history.present).toBe(2);
  });

  it('stores states by reference instead of copying them', () => {
    const first = { big: 'screenshot-sized object' };
    const second = { big: 'another' };
    const history = new History(first);
    history.push(second, 'change');
    history.undo();
    expect(history.present).toBe(first);
    history.redo();
    expect(history.present).toBe(second);
  });

  it('reset forgets everything', () => {
    const history = new History('a');
    history.push('b', 'first');
    history.reset('z');
    expect(history.present).toBe('z');
    expect(history.canUndo).toBe(false);
    expect(history.canRedo).toBe(false);
  });
});
