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
  const [host] = useState<SandboxPage>(() => ({
    show,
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
  return list.map(({ key, source, streaming }) => (
    <section key={key} id={key}>
      <IntelligentUI
        {...props}
        kit={antdKit}
        source={source}
        streaming={streaming}
      />
    </section>
  ));
};

createRoot(document.getElementById('root') as HTMLElement).render(
  <Page>
    <App />
  </Page>,
);
