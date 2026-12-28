/** Every limit in one place. The README lists the ones a user can run into. */
export const LIMITS = {
  /** Characters of source code. */
  source: 32 * 1024,
  /** Elements and texts in one drawing. */
  nodes: 5000,
  /** Components in one drawing. They cost the page far more than texts. */
  components: 1000,
  /**
   * Elements that all components of one drawing put on the page, by what the
   * kit says of them. The page needs about a tenth of a millisecond for each.
   */
  size: 10_000,
  /** Characters that count as one element. */
  sizedText: 10,
  /** The size of a component of which the kit says nothing. */
  defaultSize: 10,
  /** Characters of one text. The rest is cut off. */
  text: 20_000,
  /**
   * Characters without a place to break the line. Such text takes the page
   * quadratic time in some scripts.
   */
  word: 1000,
  /** Characters of the outline of one SVG shape. The rest is cut off. */
  outline: 100_000,
  /** Characters of an outline that count as one element. */
  sizedOutline: 100,
  /** Items of one list. The rest is cut off. */
  items: 2000,
  /** Nesting of elements. */
  elementDepth: 60,
  /** Nesting of data inside one prop. */
  dataDepth: 12,
  /** Characters of one drawing as JSON. */
  drawing: 2_000_000,
  /** Characters of the saved state. Larger state is not saved. */
  state: 256 * 1024,
  /** Characters that `ask` passes on. */
  ask: 2000,
  /** Number and date formats that are kept for the next use. */
  formats: 100,
  /** Times a program may set state while it draws. */
  rerenders: 10,
  /**
   * Memory of the sandbox in WebAssembly pages of 64 KB: 16 MB that QuickJS
   * needs to start, and 32 MB for the program.
   */
  memory: { initial: 256, maximum: 768 },
  /** Stack of the sandbox, in bytes. */
  stack: 512 * 1024,
  /** Milliseconds for one run of the program. */
  run: 300,
  /** Milliseconds without an answer before the Worker is ended. */
  answer: 1000,
  /** Milliseconds for the Worker to start. */
  start: 10_000,
  /** Workers alive at the same time, over all UIs on the page. */
  workers: 6,
  /** Milliseconds between two compiles while the source is still growing. */
  recompile: 80,
  /** Seconds that may pass between two frames of a moving picture. */
  frame: 0.1,
} as const;
