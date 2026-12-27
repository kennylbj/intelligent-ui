const core = require('@kennylbj/intelligent-ui');
const kit = require('@kennylbj/intelligent-ui/kit');

test('CommonJS entries load', () => {
  expect(typeof core.buildGuide).toBe('function');
  expect(typeof kit.defineKit).toBe('function');
});
