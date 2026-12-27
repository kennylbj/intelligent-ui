import guest from 'virtual:guest';
import wasm from '@jitl/quickjs-wasmfile-release-sync/wasm';
import { type FromWorker, PROTOCOL, type ToWorker } from '../core/protocol.js';
import { Engine, startQuickJS } from './engine.js';

const send = (message: FromWorker) => self.postMessage(message);

// No top-level await: bundlers that emit classic workers reject it.
startQuickJS(wasm.buffer)
  .then((quickjs) => {
    const engine = new Engine(quickjs, guest);
    self.onmessage = ({ data }: MessageEvent<ToWorker>) => {
      const result =
        data.type === 'load' ? engine.load(data) : engine.call(data);
      send({ id: data.id, ...result });
    };
    send({ type: 'ready', protocol: PROTOCOL });
  })
  .catch((error) => {
    // Outside the promise, so that the page's `onerror` hears about it.
    setTimeout(() => {
      throw error;
    });
  });
