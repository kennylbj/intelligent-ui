const { createElement } = require('react');
const { createRoot } = require('react-dom/client');
const { act } = require('react');

global.IS_REACT_ACT_ENVIRONMENT = true;

test('CommonJS entries load', () => {
  expect(typeof require('@kennylbj/intelligent-ui').buildGuide).toBe(
    'function',
  );
  expect(typeof require('@kennylbj/intelligent-ui/kit').defineKit).toBe(
    'function',
  );
  expect(require('@kennylbj/intelligent-ui/guide').guide).toContain('<Stack');
});

test('without Workers, the fallback is shown', async () => {
  const { IntelligentUI } = require('@kennylbj/intelligent-ui/react');
  const { antdKit } = require('@kennylbj/intelligent-ui/antd');
  const box = document.createElement('div');
  const ui = createElement(IntelligentUI, {
    kit: antdKit,
    source: 'export default () => <Text content="x" />',
    fallback: 'fallback',
  });
  await act(async () => createRoot(box).render(ui));
  expect(box.textContent).toBe('fallback');
});
