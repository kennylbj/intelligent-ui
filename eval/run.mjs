// Asks a model every request and saves the replies.
//
//   EVAL_URL=https://host/v1 EVAL_KEY=... EVAL_MODEL=... pnpm eval:run <name> [id,id...]
//
// The variables can also be in `.env`, which is never committed.
//
// EVAL_URL     an OpenAI-compatible address, with or without /chat/completions
// EVAL_KEY     its key, if it needs one
// EVAL_MODEL   the model's name
// EVAL_BODY    more fields for the request body, as JSON
// EVAL_PROMPT  a file with the system prompt; by default the guide alone.
//              `{{guide}}` in it is replaced with the guide
// EVAL_JOBS    how many chats at a time (default 6)
//
// Replies go to eval/results/<name>/. Those already there are kept, so an
// interrupted run goes on where it stopped. A second run needs another name.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { requests } from './requests/index.mjs';

const { EVAL_URL, EVAL_MODEL, EVAL_BODY, EVAL_PROMPT, EVAL_JOBS } = process.env;
// A line break at the end of a key would end up in an error message.
const EVAL_KEY = process.env.EVAL_KEY?.trim();
const [name, only] = process.argv.slice(2);
if (!name || !EVAL_URL || !EVAL_MODEL) {
  console.error('Give a name for the run, EVAL_URL and EVAL_MODEL.');
  process.exit(1);
}

/** An error for the terminal, without the key and what an address may hold. */
const printable = (text) =>
  (EVAL_KEY ? text.replaceAll(EVAL_KEY, '***') : text)
    .replace(/\/\/[^/\s]*@/g, '//***@')
    .replace(/\p{C}+/gu, ' ');

const TRIES = 3;
/** A model can think about a moving picture for minutes. */
const TIMEOUT = 600_000;

const guide = readFileSync(
  path.resolve(import.meta.dirname, '../dist/guide.md'),
  'utf8',
);
const system = EVAL_PROMPT
  ? readFileSync(EVAL_PROMPT, 'utf8').replace('{{guide}}', () => guide)
  : guide;
if (!system.includes(guide)) throw new Error('EVAL_PROMPT has no {{guide}}');

const wanted = only?.split(',') ?? [];
const known = new Set(requests.map(({ id }) => id));
const unknown = wanted.filter((id) => !known.has(id));
if (unknown.length > 0) {
  console.error(`There are no requests ${unknown.join(', ')}.`);
  process.exit(1);
}

const folder = path.resolve(import.meta.dirname, 'results', name);
mkdirSync(folder, { recursive: true });

const hash = (text) => createHash('sha256').update(text).digest('hex');

// Replies of another model, or to another guide, would be judged as if they
// were of this run.
const run = JSON.stringify({
  model: EVAL_MODEL,
  // Some gateways take a key in the body.
  body: hash(EVAL_BODY ?? ''),
  prompt: hash(system),
});
const runFile = path.join(folder, 'run.json');
if (existsSync(runFile) && readFileSync(runFile, 'utf8') !== run) {
  console.error(
    `"${name}" was run with another model or prompt. Choose a new name.`,
  );
  process.exit(1);
}
writeFileSync(runFile, run);

const complete = async (messages) => {
  const start = performance.now();
  const response = await fetch(
    `${EVAL_URL.replace(/\/?(chat\/completions)?\/?$/, '')}/chat/completions`,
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
  const [{ message, finish_reason } = {}] = choices ?? [];
  if (finish_reason === 'length') {
    throw new Error('The reply was cut off. Allow more tokens in EVAL_BODY.');
  }
  // Some servers leave the reasoning in the reply. Chats don't show it.
  const reply = message?.content?.replace(/^[\s\S]*?<\/think>\s*/, '');
  if (!reply) throw new Error(`An empty reply: ${text.slice(0, 200)}`);
  return { reply, usage, ms: Math.round(performance.now() - start) };
};

let asked = 0;
let kept = 0;

/** One chat: a request, and those that follow on it. */
const chat = async (chain) => {
  const messages = [{ role: 'system', content: system }];
  for (const request of chain) {
    const file = path.join(folder, `${request.id}.json`);
    messages.push({ role: 'user', content: request.ask });
    let result;
    if (existsSync(file)) {
      result = JSON.parse(readFileSync(file, 'utf8'));
      kept++;
    } else {
      result = await complete(messages);
      writeFileSync(file, JSON.stringify(result, null, 2));
      asked++;
    }
    messages.push({ role: 'assistant', content: result.reply });
  }
};

const queue = requests
  .filter(({ after }) => !after)
  .map((first) => [first, ...requests.filter((r) => r.after === first.id)])
  .filter((chain) => !only || chain.some(({ id }) => wanted.includes(id)));

let failed = 0;
const work = async () => {
  for (let chain = queue.shift(); chain; chain = queue.shift()) {
    for (let i = 1; i <= TRIES; i++) {
      try {
        await chat(chain);
        break;
      } catch (error) {
        console.error(`${chain[0].id}, try ${i}: ${printable(error.message)}`);
        if (i === TRIES) failed++;
        else await new Promise((resolve) => setTimeout(resolve, 4000 * i));
      }
    }
  }
};
await Promise.all(Array.from({ length: Number(EVAL_JOBS ?? 6) }, work));

console.log(
  `Saved ${asked} new replies in ${path.relative(process.cwd(), folder)}` +
    (kept > 0 ? `, and kept ${kept} of an earlier run` : ''),
);
if (failed > 0) {
  console.error(`${failed} chats failed. Run the same command again.`);
  process.exit(1);
}
