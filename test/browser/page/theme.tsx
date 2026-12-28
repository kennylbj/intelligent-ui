import { ConfigProvider } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import type { ReactNode } from 'react';

/**
 * In Chinese, as the recorded replies. Without motion, a UI looks the same however long ago it was
 * drawn.
 */
export const Page = ({ children }: { children: ReactNode }) => (
  <ConfigProvider locale={zhCN} theme={{ token: { motion: false } }}>
    {children}
  </ConfigProvider>
);
