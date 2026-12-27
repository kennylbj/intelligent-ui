import {
  type CSSProperties,
  memo,
  type ReactNode,
  type RefObject,
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { autoclose } from '../core/autoclose.js';
import { LIMITS } from '../core/limits.js';
import type { Failure, Node } from '../core/protocol.js';
import { visibleText } from '../core/text.js';
import type { Kit } from '../kit/defineKit.js';
import { Boundary, drawTree, isBlank, type Target } from './draw.js';
import { pace } from './pace.js';
import { Session } from './session.js';

export interface IntelligentUIProps {
  /** The code inside the `ui` block. */
  source: string;
  /** The source is still growing. */
  streaming?: boolean;
  /** The components a program may use. Keep the same object between renders. */
  kit: Kit;
  /** The user clicked something that suggests a message to send. */
  onAsk?: (text: string) => void;
  onError?: (failure: Failure) => void;
  /** Shown until there is something to draw. */
  placeholder?: ReactNode;
  /** Shown when the source can't be drawn. */
  fallback?: ReactNode;
  /** For bundlers that can't find the Worker by themselves. */
  createWorker?: () => Worker;
}

const createBundledWorker = () => {
  if (!import.meta.url) {
    throw new Error('CommonJS code can not find worker.js: pass createWorker');
  }
  return new Worker(new URL('../../worker.js', import.meta.url), {
    type: 'module',
  });
};

/**
 * A program can't paint or be clicked outside its own box, whatever it draws.
 * The margin leaves room for focus rings.
 */
const BOX: CSSProperties = {
  position: 'relative',
  isolation: 'isolate',
  overflow: 'clip',
  overflowClipMargin: 4,
  overflowWrap: 'anywhere',
};

/** Distance from the screen, in pixels, at which a UI starts. */
const NEAR = '600px 0px';

/**
 * Becomes true when the element comes near the screen, and stays true.
 * `onNear` is called every time it comes near.
 */
const useNear = (
  ref: RefObject<HTMLElement | null>,
  onNear: () => void,
): boolean => {
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (!ref.current || typeof IntersectionObserver === 'undefined') {
      setNear(true);
      return;
    }
    const margin = { rootMargin: NEAR, scrollMargin: NEAR };
    const observer = new IntersectionObserver((entries) => {
      if (!entries.at(-1)?.isIntersecting) return;
      setNear(true);
      onNear();
    }, margin);
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [ref, onNear]);
  return near;
};

interface Broken {
  failure: Failure;
  /** The source that can't be drawn; null for any. */
  source: string | null;
}

/** Reports the crashes of components: each one once, and only at the end. */
class Crashes {
  private readonly found = new Map<string, Failure>();
  private readonly reported = new Set<string>();
  /** The newest version is on screen, and not an earlier one. */
  isDrawn = false;

  add(component: string, error: unknown): void {
    if (!this.isDrawn) return;
    const reason = error instanceof Error ? error.message : String(error);
    const message = visibleText(`<${component}> ${reason}`, 500);
    this.found.set(message, { code: 'render', message });
  }

  /** Forgets what happened to an earlier version, or an earlier drawing. */
  clear(isDrawn: boolean): void {
    this.isDrawn = isDrawn;
    this.found.clear();
  }

  report(onError: ((failure: Failure) => void) | undefined): void {
    for (const [message, failure] of this.found) {
      if (this.reported.has(message) || this.reported.size >= 10) continue;
      this.reported.add(message);
      onError?.(failure);
    }
    this.found.clear();
  }
}

/**
 * Whether a source is a longer version of another one. Hosts differ in what
 * they put after the last line while it grows: a line break, or the first
 * characters of the closing fence.
 */
const isLonger = (source: string, last: string): boolean => {
  let end = last.length;
  while (end > 0 && /[\s`]/.test(last[end - 1] ?? '')) end--;
  return source.startsWith(last.slice(0, end));
};

// The same elements for the same drawing: a component that crashed is only
// tried again when there is something new to draw.
const Drawing = memo(({ tree, target }: { tree: Node; target: Target }) =>
  drawTree(tree, target),
);

export const IntelligentUI = ({
  source,
  streaming = false,
  kit,
  onAsk,
  onError,
  placeholder = null,
  fallback = null,
  createWorker = createBundledWorker,
}: IntelligentUIProps): ReactNode => {
  const box = useRef<HTMLDivElement>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [tree, setTree] = useState<Node | null>(null);
  const [broken, setBroken] = useState<Broken | null>(null);
  const [crashes] = useState(() => new Crashes());
  /** Cancels a drawing that waits for its turn. */
  const pending = useRef(() => {});

  const now = { onAsk, onError, createWorker, streaming, session };
  const latest = useRef(now);
  useEffect(() => {
    latest.current = now;
  });
  const [touch] = useState(() => () => latest.current.session?.touch());
  const near = useNear(box, touch);

  useEffect(() => {
    if (!near) return;
    const next = new Session({
      names: Object.keys(kit.spec),
      createWorker: () => latest.current.createWorker(),
      onDrawing: (drawing, isNewSource) => {
        pending.current();
        const draw = () => {
          crashes.clear(isNewSource || crashes.isDrawn);
          setTree(drawing);
          if (isNewSource) setBroken(null);
        };
        // Whoever clicked something is waiting for the answer.
        if (!isNewSource) draw();
        else pending.current = pace(draw, latest.current.streaming ? 4 : 1);
      },
      onBroken: (failure, code) => {
        pending.current();
        setBroken({ failure, source: code });
      },
      onError: (failure) => latest.current.onError?.(failure),
      onAsk: (text) => latest.current.onAsk?.(text),
    });
    setSession(next);
    return () => {
      pending.current();
      next.close();
    };
  }, [near, kit, crashes]);

  const loads = useRef({
    by: null as Session | null,
    source: '',
    code: '',
    final: false,
    at: Number.NEGATIVE_INFINITY,
  });
  useEffect(() => {
    if (!session) return;
    const load = () => {
      const code = streaming ? autoclose(source) : source;
      const last = loads.current;
      const isNew = last.by !== session;
      if (code === null) return;
      if (!isNew && last.code === code) {
        if (!streaming && !last.final) {
          last.final = true;
          session.complete();
        }
        return;
      }
      const fresh = isNew || !isLonger(source, last.source);
      const at = performance.now();
      loads.current = { by: session, source, code, final: !streaming, at };
      crashes.clear(false);
      if (fresh) {
        pending.current();
        setTree(null);
        setBroken(null);
      }
      session.load(code, { fresh, final: !streaming });
    };
    const wait = streaming
      ? loads.current.at + LIMITS.recompile - performance.now()
      : 0;
    if (wait <= 0) {
      load();
      return;
    }
    const timer = setTimeout(load, wait);
    return () => clearTimeout(timer);
  }, [source, streaming, session, crashes]);

  // What went wrong with an earlier version says nothing about this one.
  const isBroken =
    !streaming &&
    broken !== null &&
    (broken.source === null || broken.source === source);
  const failure = isBroken ? broken.failure : null;
  useEffect(() => {
    if (failure) latest.current.onError?.(failure);
  }, [failure]);

  const target = useMemo<Target>(
    () => ({
      kit,
      call: (handler, args, click) =>
        session?.call(handler, args, click) ?? Promise.resolve(),
      onCrash: (component, error) => {
        crashes.add(component, error);
        if (!latest.current.streaming) crashes.report(latest.current.onError);
      },
    }),
    [kit, session, crashes],
  );
  useEffect(() => {
    if (!streaming) crashes.report(latest.current.onError);
  }, [streaming, crashes]);

  const isReady = tree !== null && !(streaming && isBlank(tree));
  // `Drawing` and `Boundary` keep whatever goes wrong inside this box.
  const content = useMemo(
    () => tree !== null && <Drawing tree={tree} target={target} />,
    [tree, target],
  );
  return (
    <div ref={box} data-intelligent-ui="" style={BOX}>
      {failure ? (
        fallback
      ) : isReady ? (
        <Suspense fallback={null}>
          <Boundary name="UI" onCrash={target.onCrash}>
            {content}
          </Boundary>
        </Suspense>
      ) : (
        placeholder
      )}
    </div>
  );
};
