// Asks a model every request and saves the replies.
//
//   EVAL_URL=https://host/v1 EVAL_KEY=... EVAL_MODEL=... pnpm eval:run <name> [id,id...]
//
// EVAL_URL     an OpenAI-compatible address, without /chat/completions
// EVAL_KEY     its key, if it needs one
// EVAL_MODEL   the model's name
// EVAL_BODY    more fields for the request body, as JSON
// EVAL_PROMPT  a file with the system prompt; by default the guide alone.
//              `{{guide}}` in it is replaced with the guide
// EVAL_JOBS    how many chats at a time (default 6)
//
// Replies go to eval/results/<name>/. Those already there are kept, so an
// interrupted run goes on where it stopped.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { requests } from './requests/zh.mjs';

const { EVAL_URL, EVAL_KEY, EVAL_MODEL, EVAL_BODY, EVAL_PROMPT, EVAL_JOBS } =
  process.env;
const [name, only] = process.argv.slice(2);
if (!name || !EVAL_URL || !EVAL_MODEL) {
  console.error('Give a name for the run, EVAL_URL and EVAL_MODEL.');
  process.exit(1);
}

const TRIES = 3;
const TIMEOUT = 180_000;

const guide = readFileSync(
  path.resolve(import.meta.dirname, '../dist/guide.zh.md'),
  'utf8',
);
const system = EVAL_PROMPT
  ? readFileSync(EVAL_PROMPT, 'utf8').replace('{{guide}}', () => guide)
  : guide;
if (!system.includes(guide)) throw new Error('EVAL_PROMPT has no {{guide}}');

const folder = path.resolve(import.meta.dirname, 'results', name);
mkdirSync(folder, { recursive: true });

const complete = async (messages) => {
  const start = performance.now();
  const response = await fetch(
    `${EVAL_URL.replace(/\/$/, '')}/chat/completions`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(EVAL_KEY ? { Authorization: `Bearer ${EVAL_KEY}` } : {}),
      },
      body: JSON.stringify({
        model: EVAL_MODEL,
        messages,
        ...JSON.parse(EVAL_BODY ?? '{}'),
      }),
      signal: AbortSignal.timeout(TIMEOUT),
    },
  );
  const text = await response.text();
  if (!response.ok) {
    throw new Error(`${response.status} ${text.slice(0, 200)}`);
  }
  const { choices, usage } = JSON.parse(text);
  const reply = choices?.[0]?.message?.content;
  if (!reply) throw new Error(`An empty reply: ${text.slice(0, 200)}`);
  return { reply, usage, ms: Math.round(performance.now() - start) };
};

/** One chat: a request, and those that follow on it. */
const chat = async (chain) => {
  const messages = [{ role: 'system', content: system }];
  for (const request of chain) {
    const file = path.join(folder, `${request.id}.json`);
    messages.push({ role: 'user', content: request.ask });
    const result = existsSync(file)
      ? JSON.parse(readFileSync(file, 'utf8'))
      : await complete(messages);
    writeFileSync(file, JSON.stringify(result, null, 2));
    messages.push({ role: 'assistant', content: result.reply });
  }
};

const wanted = only?.split(',');
const queue = requests
  .filter(({ id, after }) => !after && (!wanted || wanted.includes(id)))
  .map((first) => [first, ...requests.filter((r) => r.after === first.id)]);

let failed = 0;
const work = async () => {
  for (let chain = queue.shift(); chain; chain = queue.shift()) {
    for (let i = 1; i <= TRIES; i++) {
      try {
        await chat(chain);
        break;
      } catch (error) {
        console.error(`${chain[0].id}, try ${i}: ${error.message}`);
        if (i === TRIES) failed++;
        else await new Promise((resolve) => setTimeout(resolve, 4000 * i));
      }
    }
  }
};
await Promise.all(Array.from({ length: Number(EVAL_JOBS ?? 6) }, work));

console.log(`Saved in ${path.relative(process.cwd(), folder)}`);
if (failed > 0) {
  console.error(`${failed} chats failed. Run the same command again.`);
  process.exit(1);
}
