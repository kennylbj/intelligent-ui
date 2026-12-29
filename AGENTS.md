# AGENTS.md

This file provides guidance to AI agents when working with code in this repository.

## Project Overview

`@kennylbj/intelligent-ui` lets a language model answer with an interactive UI. The model writes JSX in a `ui` code block. The package runs that code in a sandbox (QuickJS in a Web Worker) and draws the result with a fixed set of React components, in a chat page or any other host.

The repository and the npm package are public, under the MIT License.

## Commands

```bash
pnpm install
pnpm check              # Lint, English, types, unit tests, build, browser tests
pnpm lint               # Biome
pnpm format             # Biome with fixes
pnpm check:english      # No Chinese outside the data folders
pnpm tsc                # Type check
pnpm test               # Unit tests (Vitest)
pnpm build              # dist/
pnpm test:browser       # Tests in Chromium, against dist/: build first
pnpm check:messages     # Commit messages of the whole history
pnpm test:consumers     # Pack the package and install it into small projects
pnpm eval:run <name>    # Ask a model all requests in eval/requests (see eval/run.mjs)
pnpm eval:check <name>  # Draw the replies, use them and compare with what is expected
pnpm playground         # A local page for trying replies
pnpm screenshots        # The pictures of the README, from recorded replies
pnpm looks <name>       # Draw 24 recorded replies, light, dark and on a phone
pnpm looks <old> <new>  # The same, and a page that compares them with older ones
# Run a single test: pnpm vitest run test/unit/guide.test.ts
#                    pnpm playwright test usage -g "typing"
# Record the text of a new reply: RECORD_TEXTS=1 pnpm playwright test replies
# Once, for the browser tests: pnpm playwright install chromium --only-shell
```

## Install dependencies

Use `pnpm add xxx` to install packages. Code that ends up in the Worker (QuickJS, Sucrase) is bundled, so it goes in `devDependencies`. React, Ant Design and ECharts are optional peers.

## Architecture

| Folder        | Entry                 | Holds                                                               | Needs                  |
| ------------- | --------------------- | ------------------------------------------------------------------- | ---------------------- |
| `src/core`    | `.`                   | Component descriptions, guide builder, protocol, auto-close, limits | Nothing: no React, DOM |
| `src/kit`     | `/kit`                | `defineSpec`, `defineKit`, `useDraft`, `useFrame`                   | React                  |
| `src/react`   | `/react`              | `<IntelligentUI>`, the sessions and the Worker pool                 | React                  |
| `src/antd`    | `/antd`               | The Ant Design components and `antdKit`                             | React, antd, echarts   |
| `src/guide`   | `/guide`, `/guide.md` | The model guide as text                                             | Nothing                |
| `src/sandbox` | `/worker.js`          | The Worker: compiler, QuickJS, output checks                        | Nothing: all bundled   |

### How a UI is drawn

1. `<IntelligentUI>` gets the source. While it still grows, `autoclose` turns the text so far into a complete program.
2. `Session` sends it to a Worker. `WorkerPool` starts Workers for UIs near the screen only, and suspends the least recently used one.
3. In the Worker, `Engine` compiles the JSX with Sucrase and runs it in QuickJS, on a small React of our own (`src/sandbox/guest`).
4. The result is a drawing: a plain tree, the saved state, and the texts passed to `ask`. `check.ts` rebuilds all of it from known shapes.
5. `drawNode` turns the tree into real React elements, with the components and props listed in the kit only.
6. A handler is a path such as `0.2.1@onClick`. Using it sends a call to the Worker, which answers with the next drawing.

### Pictures

- SVG tags are drawn as they are, by `src/react/svg.ts`. Only there, and only inside an `<svg>`: outside of one, an unknown tag still becomes its content, as in saved chats.
- A drawing says whether the program wants a `frame`. The page then calls the handler `frame` before each frame of its own, and waits for the answer before the next one. There are no timers in the sandbox.
- A picture moves only while it is on the screen. Then its session isn't idle, or another UI would take its Worker between two frames; off the screen it gives the Worker away like any other.
- An error in a frame stops the picture until another drawing comes, so that it isn't reported sixty times a second.
- Every answer is a whole new drawing. `share` puts the old objects back wherever nothing differs, and `drawNode` and React skip those. A component that has crashed ends this once: a new drawing is a new chance.
- A program names a colour of the theme as `var(--ui-accent)`. `THEME` in `svg.ts` lists the names, and any other variable is refused. They are variables, not words of our own, so that they still work in a UI that has become part of an app: there, the kit sets them. Names are add-only.
- A picture with colours of the theme only has nothing behind it. One with a colour of its own is drawn on white and stays there (`Picture` in `draw.tsx`), with the light values of the theme (`data-on-white`): the model chose its colour for a light page.
- `useFrame` and `Drag` exist as ordinary React code too. A UI that is moved into an app must behave the same, so don't add anything to pictures that only the sandbox can do. That is why dragging is a component: `onDrag` on a tag is the browser's own event.

### State

- State belongs to a place in the tree and a component name, as in React. A longer version of the source goes on with it; `fresh` in a `load` message starts without.
- A longer version and another Worker both evaluate the program again, which makes its constants anew. So the state is written down as text and read again before anything is drawn (`src/sandbox/guest/state.ts`). An object of a constant is written as its place, `ITEMS[1]`, and becomes the object in the same place of the new version. If the program has changed it in place, its content is written instead. Sucrase's hot-reload transform tells us the constants.
- Every drawing carries this text, and a suspended UI goes on from there. What isn't data, such as a function made during a click, can't be written down (`lossy`). A longer version in the same Worker still gets it; another Worker doesn't, so such a UI is the last to lose its Worker.
- When the last version of a reply, or a UI that comes back, fails with its state, `Session` starts it again without. A click that was waiting for such a UI is dropped. Only the last version is ever reported as broken.

### Look

- `src/antd/look.tsx` holds the one stylesheet, and `Box`, which sets the colours and sizes of the theme as `--ui-…` variables. A component takes a colour from there or from the token, never a fixed one: it has to work in the dark, and on a grey panel as well as on the page.
- A `Stack` is a row that wraps. A block takes a whole line, while fields and key figures share one. This is CSS, because a field that moved to another parent while a reply grows would lose the cursor. No `:has()` and no container queries: some hosts support browsers without them.
- Sections are flat, and turn into panels beside each other in a row. Colour is for what is good or bad, so a plain `Note` is grey.
- `src/antd/figures.ts` decides which numbers get commas. Years, ids and phone numbers don't; the words that tell them apart are in the `Hints` of `locale/`, and both languages are always tried.
- A sign of money stands before its amount, any other unit behind it (`splitUnit` in `figures.ts`).
- `Select` shows a few short options at once, and stays a list for a value that isn't one of them.
- Bars lie on their side when their names have no order. Months, years and numbered things stand upright.

### Motion

- New blocks fade in, inside `<IntelligentUI>` only. In ordinary React code, a component defined inside another one is mounted anew with every change, and would flicker.
- A chart moves to new values if it has been still for 0.4 s. While a slider is dragged, a picture runs or a reply grows, it follows at once. It moves only when nothing but the values has changed; otherwise it is drawn anew (`notMerge`), so that nothing old is left.
- What changes with every frame must not be eased by Ant Design: the easing starts anew each time and never arrives. `Progress` switches it off.
- Nothing moves with `motion: false` in the theme, as in most tests, or if the reader's system asks for less motion.

### Numbers and dates

QuickJS has no `Intl`. `src/sandbox/intl.ts` lets the program use the one of the browser, through two functions that pass numbers and short texts only. They are the only way out of the sandbox, so keep them that small. Whatever they call runs in one go, and not even ending the Worker stops it.

### Security

- The boundary is QuickJS plus `check.ts` in the Worker and `drawNode` on the page. The guest runtime runs in the same QuickJS as the program, which can change it at will. Never trust anything that comes out of it.
- All limits are in `src/core/limits.ts`, except how much a component draws, which is in `src/antd/sizes.ts`. A component that leaves something out tells the reader (`Cut`). The time limit of 0.3 s is for programs that are merely slow: a hostile one can get around it, and is stopped by the page, which ends a Worker that doesn't answer. Memory is limited by the size of the `WebAssembly.Memory`; the memory limit of QuickJS doesn't work in this build.
- `ask` reaches the host only in answer to a click, one text per click, without invisible characters. The host decides what to do with it and must not send it unseen.
- Elements are drawn as children and in `object[]` props (the cells of a table) only. Anywhere else an element becomes its text, made of the `string` props of its components: Ant Design draws some labels several times, and measures them again and again.
- Functions reach a component only as `action` or `change` props, never inside data. One click runs one action. React waits for anything with a `then`, and `JSON.stringify` calls a `toJSON`.
- The browser reads the attributes of SVG as CSS, where `url()` loads a file, however it is spelled. So a value with brackets or backslashes is dropped, unless it has one of the few forms in `src/react/svg.ts`. Ids get a prefix, so that a UI can only refer to its own.
- Components never put text into HTML, URLs or styles. They read their props through `src/antd/read.ts`, which expects anything and cuts what is too long.
- The page's thread has no time limit, so whatever runs there on the program's text or data must be linear and bounded: `autoclose`, `drawNode`, the components. A component that draws much from little data has a size in `src/antd/sizes.ts`. Text counts as well, by its length, because the page needs far longer for some scripts than for others. The Worker cuts each text, so a component that joins several, or shows data as text, cuts the result again (`toText`, `toLabel`, `toCell`). A component must draw an element it gets only once: twice doubles with every level.
- A component that measures its box must not change the size of that box. A chart that widens its own table cell is measured again, and the two never come to rest. With less room it must not become lower either: that can take away the scroll bar of the page, and give the room back.
- While replies grow, their UIs take turns drawing, and the page rests after each (`src/react/pace.ts`). Otherwise one large UI, redrawn with every few letters, would block the page all the time.

### Known limits

Accepted, because they are rare and the finished reply is right or the error is shown:

- `f(a < b, c > (d))` is read as a type argument, as TypeScript does.
- While a reply grows, a main component that isn't exported yet shows the placeholder. So does a program with a regular expression right after a condition, `if (a) /["']/.test(b)`.
- Effects with a list of dependencies don't run again in a longer version or after a suspension, but `let` variables outside of components start again. The same goes for constants made with `Math.random`, and for constants changed in place, except where the state holds them.
- A state with more than 50,000 values starts again in a longer version or after a suspension.
- `React.Children`, `cloneElement` and other parts of React that small programs don't need are missing.
- A drawing close to the limits takes the page about a second.
- `style` on SVG tags is ignored, as on other tags. So are filters, masks, patterns and the animation tags of SVG.

Rules for the entry points. Each one has broken a real project before:

- Build both ESM and CommonJS. Jest loads the CommonJS files.
- Keep `typesVersions` in step with `exports`. TypeScript's older `node10` resolution reads only the former.
- No top-level await in the Worker. Bundlers that emit classic workers reject it.
- `dist/worker.js` holds QuickJS as base64. The bundler of a project minifies the file again, and one broke it when it was a string of binary data.
- `dist/worker.js` sits two folders above the file that starts it, both in `esm/react/` and in `esm/chunks/`. Bundlers follow `new URL('../../worker.js', import.meta.url)`.
- `/antd` and `/kit` never import `/react` or the Worker. Some hosts use the components as ordinary code and can't build a Worker.

## Releases

1. Raise the version in `package.json`, and describe it in `CHANGELOG.md`.
2. Commit, and push the tag `v<version>`. `.github/workflows/release.yml` checks the package and publishes it to npm. Tag only a commit of `main` whose CI is green: the release doesn't try the lowest and newest versions of the libraries.

A version with a hyphen, such as `0.3.0-rc.1`, goes to the npm tag `next`. A version can't be published twice, and hardly ever be taken back.

## Key Conventions

- **Components and props are add-only.** Saved chats contain UI code. A component, a prop or a word that a prop may hold can be added, but never renamed, removed or given another meaning. `test/data/props.json` lists them all, and `test/browser/props.test.ts` checks that each one makes a difference on screen.
- **Recorded replies** in `fixtures/` must draw the same as if they ran directly in React, with the text in `fixtures/texts/`. When a change breaks one, fix the change and never the reply. A text is recorded again only where a component is meant to read differently, and no word of the old one may be missing. Commas in numbers don't count as a difference.
- **A change to the guide needs an evaluation run**: `pnpm eval:run` twice, with a new name each time, then `pnpm eval:check`. The address, key and model can be in `.env`. At least 95% of the UIs must be right, and no request for plain text may get a UI. The wording was tested with a real model; small edits can change the results. Look at the number of tokens as well: a model that plans a picture too carefully reaches the limit of a chat before it has written anything. Pass the limit of your platform as `max_tokens` in `EVAL_BODY`. `test/data/guide.txt` is the wording that was tested last; a unit test fails while the guide differs from it, and another one keeps it from growing.
- **Language**: the guide is in English, and tells the model to use the user's language. Don't name one language alone in it: with only Chinese mentioned, some English requests got Chinese labels. A word that a component adds itself is declared in `src/antd/locale/words.ts`, written in `en.ts` and `zh/text.ts`, and reaches the component through `useReader`.
- **The checker** `eval/judge.mjs` has its own tests, with right and wrong replies in `test/data/samples.mjs`. When it judges a reply wrongly, add the reply there.
- **English**: comments, docs, test names and commit messages. Chinese is allowed only as data, in `locale/zh/` folders, `fixtures/`, `eval/requests/` and `test/data/`. `pnpm check:english` and the commit hooks enforce it.
- **No private information**: no names of customers or internal platforms, no addresses, keys or real documents. This includes recorded replies and tests. Sample data is generic, such as Department A.
- **Biome** formats and lints. The pre-commit hook runs `lint-staged` with Biome. It leaves `src/guide/template.md` alone, because the model reads that text exactly as written.
- **Commit messages** follow conventional commits (`commitlint` with `@commitlint/config-conventional`). Do not add a `Co-Authored-By` trailer. Write the entire message (subject, body and any trailers) in English, with no Chinese characters: when a commit touches Chinese text, describe it in English instead of quoting it.
- **TypeScript strict mode** is enabled. Relative imports end in `.js`.
- **Node >= 22** is required for development, but not for using the package.
- Every top-level call in `/antd` and `/kit` is marked `/* @__PURE__ */`, so that a bundle holds only the components it uses.
- Keep code beside what uses it.
- A field the user types in goes through `useDraft`. Read its comment before touching it.

## Ant Design CLI

`@ant-design/cli` (antd) is installed as a dev dependency. Run it via `npx antd`.

- **Always query before writing antd code**: `npx antd info <Component>` shows props and APIs. Don't guess from memory.
- `npx antd demo <Component> <name>`: working demo code
- `npx antd token <Component>`: design tokens
- `npx antd lint ./src`: deprecated or problematic usage
- Use `--format json` for structured output.

## UI Design

Avoid unnecessary secondary labels and descriptions. Let the layout do the explaining.
