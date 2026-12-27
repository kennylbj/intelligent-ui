import guest from 'virtual:guest';
import variant from '@jitl/quickjs-singlefile-mjs-release-sync';
import { beforeEach } from 'vitest';
import type { Element, Node, Value } from '../../src/core/protocol.js';
import type { Result } from '../../src/sandbox/check.js';
import { Engine, startQuickJS } from '../../src/sandbox/engine.js';

let quickjs = await startQuickJS(variant);

beforeEach(async () => {
  quickjs = await startQuickJS(variant);
});

export const NAMES = ['Stack', 'Text', 'Button', 'Slider', 'Table', 'Tag'];

/** One program in a real QuickJS, driven the way the page drives it. */
export class Program {
  readonly engine = new Engine(quickjs, guest);
  result: Result = {};

  constructor(source?: string) {
    if (source) this.load(source);
  }

  /** Starts a program, or goes on with a longer version of it. */
  load(source: string, state: string | null = null): this {
    this.result = this.engine.load({
      source,
      names: NAMES,
      state,
      fresh: false,
    });
    return this;
  }

  /** Starts another program in the place of this one. */
  replace(source: string): this {
    this.result = this.engine.load({
      source,
      names: NAMES,
      state: null,
      fresh: true,
    });
    return this;
  }

  /** The same UI, suspended and brought back in another sandbox. */
  moved(source: string): Program {
    return new Program().load(source, this.state);
  }

  call(handler: string, ...args: Value[]): this {
    this.result = this.engine.call({ handler, args });
    return this;
  }

  /** The id of a function that was given to the first element of a type. */
  handler(type: string, prop: string): string {
    const value = this.find(type)?.p?.[prop] as { $fn: string } | undefined;
    if (!value) throw new Error(`No <${type} ${prop}>`);
    return value.$fn;
  }

  /** Calls a function that was given to the first element of a type. */
  use(type: string, prop: string, ...args: Value[]): this {
    return this.call(this.handler(type, prop), ...args);
  }

  get tree(): Node {
    if (!this.result.drawing) {
      throw new Error(`Nothing drawn: ${JSON.stringify(this.result.error)}`);
    }
    return this.result.drawing.tree;
  }

  get text(): string {
    return textOf(this.tree);
  }

  get state(): string | null {
    return this.result.drawing?.state ?? null;
  }

  find(type: string): Element | undefined {
    const search = (node: Node): Element | undefined => {
      if (typeof node === 'string') return undefined;
      if (node.t === type) return node;
      for (const child of node.c ?? []) {
        const found = search(child);
        if (found) return found;
      }
      return undefined;
    };
    return search(this.tree);
  }
}

export const textOf = (node: Node): string =>
  typeof node === 'string'
    ? node
    : `${node.p?.content ?? ''}${(node.c ?? []).map(textOf).join('')}`;
