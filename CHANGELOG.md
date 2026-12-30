# Changelog

## 0.6.1

The guide is a sixth shorter: 6,728 characters instead of 8,115. In a system prompt, that is about 300 tokens less for every request.

It teaches the same components and rules. Descriptions that only repeat a name are gone, and rules said twice are said once. Programs, saved chats and the API stay as they are.

## 0.6.0

UIs move a little, where it helps to follow them.

- New parts of a reply fade in.
- Bars, lines and slices move to their new values. They follow at once while a slider is dragged or a picture runs.

Nothing moves if the theme of Ant Design has `motion: false`, or if the reader's system asks for less motion.

## 0.5.0

Models can use the colours of the theme, and have a component for progress.

- `var(--ui-accent)` in a picture is a colour of the theme, and so are `ink`, `muted`, `line`, `panel`, `soft`, `good`, `warn` and `bad`. A picture with these colours only follows the theme, also a dark one. Other pictures stay on white.
- `Progress` shows how far a task or a budget is.
- `Chart` takes a `title`.
- Signs of money stand before their amount: $1,200.
- The guide teaches the above, and asks for no figure twice and for `tone` with good or bad news only. It is as long as before.

Update the page before the model gets the new guide, or together with it: an older version doesn't know `Progress`.

## 0.4.0

The components have a new look. Programs and the guide stay as they are, so saved chats get it as well.

- Sections are flat: a title and its content. Side by side in a row, they are panels.
- Fields and key figures share a line where there is room.
- Key figures are tiles with a small unit. Their colours for good and bad are easier to read.
- A `Select` with two to five short options shows them all.
- Tables align figures at their end. Numbers get commas in tables, sliders and number fields, except years, ids and the like.
- Bars lie on their side when their names have no order, and the axis is left out where every bar has its value. A single line has a light area below it.
- A pie has a list of its slices with their values and shares.
- A `Note` without a tone is grey, and secondary buttons have no border.

With a Content Security Policy for styles, pass the nonce to the `csp` of Ant Design's `ConfigProvider`, as Ant Design itself needs it.

## 0.3.0

UIs can draw and move.

- SVG tags for pictures, with a fixed list of attributes, and `onClick` on each of them.
- `useFrame((dt) => …, running)` calls the program before every frame. A picture rests while it is off the screen or the reply is still growing.
- `<Drag onMove={({ x, y }) => …}>` around SVG elements that the user can drag.
- `useFrame` is also a hook for ordinary React code, in `/kit` and `/antd`.
- `move`, a new type of prop for your own components: a function that gets a position.
- Only what has changed is drawn again.
- `autoclose` closes a program correctly when the next function after a finished component has only begun, and takes less time.
- The guide teaches moving pictures. It is about 800 tokens longer than before.
- The evaluation has 74 requests, 8 of them for moving pictures.

Serve the `worker.js` of this version: one of an earlier version is refused.

## 0.2.0

The first public version.

- `<IntelligentUI>` runs a program in QuickJS inside a Web Worker and draws it with a component kit, also while the reply is still growing.
- 18 Ant Design components. The words that they add themselves follow the language of `ConfigProvider`: Chinese, or English for any other.
- A guide that teaches the components to a model. The UIs are in the language of the user's message.
- Component descriptions, a guide builder and helpers for your own component set.
- An evaluation of 64 requests for testing a model.
