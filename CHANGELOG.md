# Changelog

## 0.2.0

The first public version.

- The guide is in English, and models write the UI in the language of the user's message. `/guide.zh.md` is now `/guide.md`.
- The words that the components add themselves follow the language of Ant Design's `ConfigProvider`: Chinese, or English for any other.
- English has a space between a number and its unit, as in `45 kg`.
- 16 requests in English for testing a model, and a check that a UI is in the language of the request.
- MIT License.

## 0.1.1 (not published)

- Component descriptions, guide builder and kit helpers.
- `<IntelligentUI>`: runs a program in QuickJS inside a Web Worker and draws it with a component kit, also while the reply is still growing.
- 18 Ant Design components, and a guide in Chinese that teaches them to a model.
