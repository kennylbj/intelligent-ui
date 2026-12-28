import { ConfigProvider } from 'antd';
import enUS from 'antd/locale/en_US';
import zhCN from 'antd/locale/zh_CN';
import type { ReactNode } from 'react';

/**
 * In Chinese, as most of the recorded replies. Without motion, a UI looks the
 * same however long ago it was drawn.
 */
export const Page = ({
  english,
  children,
}: {
  english?: boolean;
  children: ReactNode;
}) => (
  <ConfigProvider
    locale={english ? enUS : zhCN}
    theme={{ token: { motion: false } }}
  >
    {children}
  </ConfigProvider>
);
