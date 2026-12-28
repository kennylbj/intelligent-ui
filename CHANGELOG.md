# Changelog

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
