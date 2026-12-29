import { antdKit } from '@kennylbj/intelligent-ui/antd';
import {
  type Failure,
  IntelligentUI,
  type IntelligentUIProps,
} from '@kennylbj/intelligent-ui/react';
import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Page } from './theme.js';

export interface Shown {
  key: string;
  source: string;
  streaming?: boolean;
}

/** What the tests use from outside. */
export interface SandboxPage {
  show(list: Shown[]): void;
  speakEnglish(yes: boolean): void;
  darken(yes: boolean): void;
  /** Movements are off, unless a test is about them. */
  animate(yes: boolean): void;
  asks: string[];
  errors: Failure[];
  /** Messages to the Workers. */
  sent: { type: string }[];
  /** Workers that are running now, and the most there ever were. */
  workers: { now: number; most: number };
}

const workers = { now: 0, most: 0 };
const sent: SandboxPage['sent'] = [];
const CountedWorker = class extends Worker {
  constructor(...args: ConstructorParameters<typeof Worker>) {
    super(...args);
    workers.now += 1;
    workers.most = Math.max(workers.most, workers.now);
  }
  override postMessage(message: { type: string }) {
    sent.push(message);
    super.postMessage(message);
  }
  override terminate() {
    workers.now -= 1;
    super.terminate();
  }
};
window.Worker = CountedWorker;

const App = () => {
  const [list, show] = useState<Shown[]>([]);
  const [english, speakEnglish] = useState(false);
  const [dark, darken] = useState(false);
  const [motion, animate] = useState(false);
  const [host] = useState<SandboxPage>(() => ({
    show,
    speakEnglish,
    darken,
    animate,
    asks: [],
    errors: [],
    sent,
    workers,
  }));
  useEffect(() => {
    Object.assign(window, { host });
  }, [host]);
  const props: Partial<IntelligentUIProps> = {
    onAsk: (text) => host.asks.push(text),
    onError: (failure) => host.errors.push(failure),
    placeholder: <p>loading</p>,
    fallback: <p>failed</p>,
  };
  return (
    <Page english={english} dark={dark} motion={motion}>
      {list.map(({ key, source, streaming }) => (
        <section key={key} id={key}>
          <IntelligentUI
            {...props}
            kit={antdKit}
            source={source}
            streaming={streaming}
          />
        </section>
      ))}
    </Page>
  );
};

createRoot(document.getElementById('root') as HTMLElement).render(<App />);
