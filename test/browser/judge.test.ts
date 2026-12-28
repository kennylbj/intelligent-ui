import { judge } from '../../eval/judge.mjs';
import { requests } from '../../eval/requests/index.mjs';
import { right, wrong } from '../data/samples.mjs';
import { expect, test } from './helpers.js';

const find = (id: string) => requests.find((request) => request.id === id);

test.beforeEach(({ page }) => page.goto('/judge'));

for (const [i, [id, reply]] of right.entries()) {
  test(`accepts right reply ${i + 1}, to ${id}`, async ({ page }) => {
    expect(await judge(page, find(id as string), reply)).toEqual([]);
  });
}

for (const [id, reply, fault, why] of wrong) {
  test(`refuses ${why}, to ${id}`, async ({ page }) => {
    const faults = await judge(page, find(id as string), reply);
    expect(faults.join('; ')).toContain(fault);
  });
}
