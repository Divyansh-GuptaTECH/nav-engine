/**
 * PageStack — Pure LIFO (Last-In, First-Out) Stack implementation.
 * Used for each tab's Back Stack, Forward Stack, and the Browser's Closed Tabs Stack.
 */
export class PageStack {
  constructor(initialItems = []) {
    this._items = Array.isArray(initialItems) ? [...initialItems] : [];
  }

  /** Push a new element onto the top of the stack. */
  push(item) {
    this._items.push(item);
    return this._items.length;
  }

  /** Remove and return the top element, or null if empty. */
  pop() {
    if (this.isEmpty()) return null;
    return this._items.pop();
  }

  /** Inspect the top element without removing it. */
  peek() {
    if (this.isEmpty()) return null;
    return this._items[this._items.length - 1];
  }

  isEmpty() {
    return this._items.length === 0;
  }

  size() {
    return this._items.length;
  }

  clear() {
    this._items = [];
  }

  /** Return a safe shallow copy (bottom -> top) so external code cannot mutate internal state. */
  toArray() {
    return [...this._items];
  }

  clone() {
    return new PageStack(this._items);
  }

  toJSON() {
    return this.toArray();
  }

  static fromArray(arr) {
    return new PageStack(Array.isArray(arr) ? arr : []);
  }
}
