import { ConfigProvider } from 'antd';
import { useContext } from 'react';
import { en } from './locale/en.js';
import { zh } from './locale/zh/text.js';
import { createReader, type Reader } from './read.js';

const inEnglish = /* @__PURE__ */ createReader(en);
const inChinese = /* @__PURE__ */ createReader(zh);

/** Reads props in the language that Ant Design's `ConfigProvider` is set to. */
export const useReader = (): Reader => {
  const { locale } = useContext(ConfigProvider.ConfigContext);
  // A locale made by hand may lack its name.
  return locale?.locale?.startsWith('zh') ? inChinese : inEnglish;
};
