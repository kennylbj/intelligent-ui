import { LIMITS } from '../core/limits.js';

/** Something that runs in a Worker and can go on in another one later. */
export interface Tenant {
  /** Nothing is running or waiting to run. */
  readonly idle: boolean;
  /** Can go on later without losing anything the user has done. */
  readonly saved: boolean;
  start(): void;
  /** Gives up the Worker. Only called while idle. */
  suspend(): void;
}

/**
 * Shares a few Workers among all UIs on the page. A chat can hold dozens of
 * them, each Worker takes tens of megabytes, and only the one the user is
 * working with needs to run.
 */
export class WorkerPool {
  /** Least recently used first. */
  private readonly running: Tenant[] = [];
  private readonly waiting: Tenant[] = [];
  private readonly size: number;

  constructor(size: number = LIMITS.workers) {
    this.size = size;
  }

  /** Calls `start` as soon as there is room. */
  request(tenant: Tenant): void {
    if (this.running.includes(tenant) || this.waiting.includes(tenant)) return;
    this.waiting.push(tenant);
    this.fill();
  }

  /** Marks the tenant as the most recently used. */
  touch(tenant: Tenant): void {
    const i = this.running.indexOf(tenant);
    if (i < 0) return;
    this.running.splice(i, 1);
    this.running.push(tenant);
  }

  /** Tells the pool that a tenant may have become idle. */
  rest(): void {
    this.fill();
  }

  release(tenant: Tenant): void {
    for (const list of [this.running, this.waiting]) {
      const i = list.indexOf(tenant);
      if (i >= 0) list.splice(i, 1);
    }
    this.fill();
  }

  private fill(): void {
    while (this.waiting.length > 0) {
      if (this.running.length >= this.size && !this.makeRoom()) return;
      const next = this.waiting.shift() as Tenant;
      this.running.push(next);
      next.start();
    }
  }

  private makeRoom(): boolean {
    const idle = this.running.filter((tenant) => tenant.idle);
    const victim = idle.find((tenant) => tenant.saved) ?? idle[0];
    if (!victim) return false;
    this.running.splice(this.running.indexOf(victim), 1);
    victim.suspend();
    return true;
  }
}

export const sharedPool = new WorkerPool();
