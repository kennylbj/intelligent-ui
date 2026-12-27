# AGENTS.md

This file provides guidance to AI agents when working with code in this repository.

## Project Overview

`@kennylbj/intelligent-ui` lets a language model answer with an interactive UI. The model writes JSX in a `ui` code block. The package runs that code in a sandbox (QuickJS in a Web Worker) and draws the result with a fixed set of React components, in a chat page or any other host.

> Under construction: `/react`, `/antd` and the Worker are described here but not in the package yet.

The package is private for now and may be open-sourced later. Write everything as if it were already public.

## Commands

```bash
pnpm install
pnpm check              # Everything below except the consumer projects
pnpm lint               # Biome
pnpm format             # Biome with fixes
pnpm check:english      # No Chinese outside the data folders
pnpm tsc                # Type check
pnpm test               # Unit tests (Vitest)
pnpm build              # dist/
pnpm check:messages     # Commit messages of the whole history
pnpm test:consumers     # Pack the package and install it into small projects
# Run a single test: pnpm vitest run test/unit/guide.test.ts
```

## Install dependencies

Use `pnpm add xxx` to install packages. Code that ends up in the Worker (QuickJS, Sucrase) is bundled, so it goes in `devDependencies`. React, Ant Design and ECharts are optional peers.

## Architecture

| Folder     | Entry  | Holds                                                               | Needs                     |
| ---------- | ------ | ------------------------------------------------------------------- | ------------------------- |
| `src/core` | `.`    | Component descriptions, guide builder, protocol, auto-close, limits | Nothing: no React, no DOM |
| `src/kit`  | `/kit` | `defineSpec`, `defineKit`, `useDraft`                               | React                     |

Rules for the entry points. Each one has broken a real project before:

- Build both ESM and CommonJS. Jest loads the CommonJS files.
- Keep `typesVersions` in step with `exports`. TypeScript's older `node10` resolution reads only the former.
- No top-level await in the Worker. Bundlers that emit classic workers reject it.
- `/antd` and `/kit` never import `/react` or the Worker. Some hosts use the components as ordinary code and can't build a Worker.
- `"private": true` stays until the package is published on purpose.

## Key Conventions

- **Components and props are add-only.** Saved chats contain UI code. A component or prop may be added, but never renamed, removed or given another meaning.
- **A change to the guide needs an evaluation run.** The wording was tested with real models; small edits can change the results.
- **English**: comments, docs, test names and commit messages. Chinese is allowed only as data, in `locale/zh/` folders, `fixtures/`, `eval/requests/` and `test/data/`. `pnpm check:english` and the commit hooks enforce it.
- **No private information**: no names of customers or internal platforms, no addresses, keys or real documents. This includes recorded replies and tests.
- **Biome** formats and lints. The pre-commit hook runs `lint-staged` with Biome.
- **Commit messages** follow conventional commits (`commitlint` with `@commitlint/config-conventional`). Do not add a `Co-Authored-By` trailer. Write the entire message (subject, body and any trailers) in English, with no Chinese characters: when a commit touches Chinese text, describe it in English instead of quoting it.
- **TypeScript strict mode** is enabled. Relative imports end in `.js`.
- **Node >= 22** is required.
- Keep code beside what uses it.

## Ant Design CLI

`@ant-design/cli` (antd) is installed as a dev dependency. Run it via `npx antd`.

- **Always query before writing antd code**: `npx antd info <Component>` shows props and APIs. Don't guess from memory.
- `npx antd demo <Component> <name>`: working demo code
- `npx antd token <Component>`: design tokens
- `npx antd lint ./src`: deprecated or problematic usage
- Use `--format json` for structured output.

## UI Design

Avoid unnecessary secondary labels and descriptions. Let the layout do the explaining.
