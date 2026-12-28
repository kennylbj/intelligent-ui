// Runs a program as ordinary React code, to compare the sandbox with.
import { antdKit, useFrame } from '@kennylbj/intelligent-ui/antd';
import * as React from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { compile } from '../../../src/sandbox/compile.js';
import { Page } from './theme.js';

const hooks = {
  useState: React.useState,
  useMemo: React.useMemo,
  useCallback: React.useCallback,
  useRef: React.useRef,
  useReducer: React.useReducer,
  useEffect: React.useEffect,
  useFrame,
};
const components: Record<string, React.ComponentType<any>> = antdKit.components;
const box = document.getElementById('root') as HTMLElement;
let root: Root | undefined;

const show = (source: string) => {
  // The compiled code passes the names of the components, not the components.
  const code = compile(source, []);
  const scope = { React, ask: () => {}, ...hooks, ...components };
  const program = new Function(...Object.keys(scope), `return ${code}`)(
    ...Object.values(scope),
  );
  const module = { exports: {} as { default?: React.ComponentType } };
  program(module, module.exports, (name: string) =>
    name === 'react-hot-loader' ? {} : React,
  );
  const App = module.exports.default as React.ComponentType;
  root?.unmount();
  root = createRoot(box);
  root.render(
    <Page>
      <section id="ui">
        <div data-intelligent-ui="">
          <App />
        </div>
      </section>
    </Page>,
  );
};

Object.assign(window, { show });
