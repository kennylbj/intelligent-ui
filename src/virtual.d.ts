/** The guest runtime as one expression, made by scripts/guest-plugin.mjs. */
declare module 'virtual:guest' {
  const code: string;
  export default code;
}

declare module '*.md' {
  const text: string;
  export default text;
}

declare module '*/wasm' {
  const bytes: Uint8Array<ArrayBuffer>;
  export default bytes;
}
