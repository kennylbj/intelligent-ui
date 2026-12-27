import {
  type ReactNode,
  type RefObject,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { autoclose } from '../core/autoclose.js';
import { LIMITS } from '../core/limits.js';
import type { Failure, Node } from '../core/protocol.js';
import type { Kit } from '../kit/defineKit.js';
import { drawNode } from './draw.js';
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

const createBundledWorker = () =>
  new Worker(new URL('../../worker.js', import.meta.url), { type: 'module' });

/** Becomes true when the element comes near the screen, and stays true. */
const useNear = (ref: RefObject<HTMLElement | null>): boolean => {
  const [near, setNear] = useState(typeof IntersectionObserver === 'undefined');
  useEffect(() => {
    if (near || !ref.current) return;
    const margin = { rootMargin: '600px 0px', scrollMargin: '600px 0px' };
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) setNear(true);
    }, margin);
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [near, ref]);
  return near;
};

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
  const near = useNear(box);
  const [session, setSession] = useState<Session | null>(null);
  const [tree, setTree] = useState<Node | null>(null);
  const [broken, setBroken] = useState<Failure | null>(null);

  const latest = useRef({ onAsk, onError, createWorker });
  useEffect(() => {
    latest.current = { onAsk, onError, createWorker };
  });

  useEffect(() => {
    if (!near) return;
    const next = new Session({
      names: Object.keys(kit.spec),
      createWorker: () => latest.current.createWorker(),
      onDrawing: (drawing) => {
        setTree(drawing);
        setBroken(null);
      },
      onBroken: setBroken,
      onError: (failure) => latest.current.onError?.(failure),
      onAsk: (text) => latest.current.onAsk?.(text),
    });
    setSession(next);
    return () => next.close();
  }, [near, kit]);

  const loads = useRef<{ by: Session | null; code: string; at: number }>({
    by: null,
    code: '',
    at: Number.NEGATIVE_INFINITY,
  });
  useEffect(() => {
    if (!session) return;
    const load = () => {
      const code = streaming ? autoclose(source) : source;
      const last = loads.current;
      if (code === null || (last.by === session && last.code === code)) return;
      loads.current = { by: session, code, at: performance.now() };
      session.load(code);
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
  }, [source, streaming, session]);

  // While the source grows, a version that can't be drawn is nothing special.
  const failure = streaming ? null : broken;
  useEffect(() => {
    if (failure) latest.current.onError?.(failure);
  }, [failure]);

  // The same elements for the same drawing: a component that crashed is only
  // tried again when there is something new to draw.
  const drawing = useMemo(() => {
    if (tree === null || !session) return null;
    return drawNode(tree, 'root', {
      kit,
      call: (handler, args, click) => session.call(handler, args, click),
      onCrash: (component, error) =>
        latest.current.onError?.({
          code: 'render',
          message: `<${component}> ${error instanceof Error ? error.message : String(error)}`,
        }),
    });
  }, [tree, kit, session]);

  return (
    <div ref={box} data-intelligent-ui="">
      {failure ? fallback : (drawing ?? placeholder)}
    </div>
  );
};
