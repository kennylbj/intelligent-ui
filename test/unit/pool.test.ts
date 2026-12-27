import { describe, expect, test } from 'vitest';
import { type Tenant, WorkerPool } from '../../src/react/pool.js';

class Guest implements Tenant {
  idle = false;
  saved = true;
  running = false;
  readonly name: string;
  constructor(name: string) {
    this.name = name;
  }
  start() {
    this.running = true;
  }
  suspend() {
    this.running = false;
  }
}

const guests = (count: number) =>
  Array.from({ length: count }, (_, i) => new Guest(String(i)));
const running = (list: Guest[]) =>
  list
    .filter((guest) => guest.running)
    .map((guest) => guest.name)
    .join('');

describe('WorkerPool', () => {
  test('starts guests in order until it is full', () => {
    const pool = new WorkerPool(2);
    const list = guests(4);
    for (const guest of list) pool.request(guest);
    expect(running(list)).toBe('01');
  });

  test('suspends the least recently used guest that is idle', () => {
    const pool = new WorkerPool(3);
    const list = guests(5);
    const [a, b, c, d, e] = list as [Guest, Guest, Guest, Guest, Guest];
    for (const guest of [a, b, c]) pool.request(guest);
    a.idle = true;
    c.idle = true;
    pool.touch(a);
    pool.request(d);
    expect(running(list)).toBe('013');
    pool.request(e);
    expect(running(list)).toBe('134');
  });

  test('prefers one that can go on without a loss', () => {
    const pool = new WorkerPool(2);
    const list = guests(3);
    const [a, b, c] = list as [Guest, Guest, Guest];
    pool.request(a);
    pool.request(b);
    a.idle = true;
    a.saved = false;
    b.idle = true;
    pool.request(c);
    expect(running(list)).toBe('02');
  });

  test('gives the place to the next one in line', () => {
    const pool = new WorkerPool(1);
    const list = guests(3);
    const [a, b, c] = list as [Guest, Guest, Guest];
    for (const guest of [a, b, c, b]) pool.request(guest);
    pool.release(b);
    a.idle = true;
    pool.rest();
    expect(running(list)).toBe('2');
  });
});
