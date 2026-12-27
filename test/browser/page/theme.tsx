import { ConfigProvider } from 'antd';
import type { ReactNode } from 'react';

/** Without motion, a UI looks the same however long ago it was drawn. */
export const Page = ({ children }: { children: ReactNode }) => (
  <ConfigProvider theme={{ token: { motion: false } }}>
    {children}
  </ConfigProvider>
);
