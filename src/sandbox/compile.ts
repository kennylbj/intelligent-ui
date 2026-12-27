import { transform } from 'sucrase';

const IDENTIFIER = /^[A-Za-z_$][\w$]*$/;

/**
 * Turns the model's JSX into a function that the guest runtime calls.
 *
 * Component names are parameters of an outer function, so a program may
 * declare something with the same name. A program that forgot its
 * `export default`, or whose export hasn't arrived yet, is drawn from `App`.
 */
export const compile = (source: string, names: readonly string[]): string => {
  const { code } = transform(source, {
    // The last one is made for hot reloading. It passes every top-level name
    // with its value to `register`, which is how the state finds constants.
    transforms: ['jsx', 'typescript', 'imports', 'react-hot-loader'],
    filePath: 'program',
    jsxRuntime: 'classic',
    production: true,
  });
  const components = names.filter((name) => IDENTIFIER.test(name));
  return [
    `(function(${components.join(',')}){return function(module,exports,require){`,
    code,
    "\n;if(!module.exports.default&&typeof App==='function')module.exports.default=App;",
    `}})(${components.map((name) => JSON.stringify(name)).join(',')})`,
  ].join('');
};
