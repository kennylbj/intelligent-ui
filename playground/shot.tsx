// A UI that a model wrote, for a screenshot, and the question it answers.
import { antdKit } from '@kennylbj/intelligent-ui/antd';
import { IntelligentUI } from '@kennylbj/intelligent-ui/react';
import { ConfigProvider, Flex, Typography, theme } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';

interface Shot {
  ask?: string;
  source: string;
  dark: boolean;
  /** Off by default, so that a picture shows the end of every movement. */
  motion?: boolean;
  chinese?: boolean;
}

const Chat = ({ ask, source }: Shot) => {
  const { token } = theme.useToken();
  return (
    <Flex
      id="shot"
      vertical
      gap={20}
      style={{
        padding: 24,
        background: token.colorBgContainer,
        color: token.colorText,
        fontFamily: token.fontFamily,
      }}
    >
      {ask && (
        <Typography.Text
          style={{
            alignSelf: 'flex-end',
            maxWidth: '85%',
            padding: '10px 14px',
            borderRadius: 12,
            background: token.colorFillTertiary,
          }}
        >
          {ask}
        </Typography.Text>
      )}
      <IntelligentUI source={source} kit={antdKit} />
    </Flex>
  );
};

const App = () => {
  const [shot, show] = useState<Shot>();
  useEffect(() => {
    Object.assign(window, { show });
  }, []);
  if (!shot) return null;
  return (
    <ConfigProvider
      locale={shot.chinese ? zhCN : undefined}
      theme={{
        algorithm: shot.dark ? theme.darkAlgorithm : theme.defaultAlgorithm,
        token: { motion: shot.motion ?? false },
      }}
    >
      <Chat {...shot} />
    </ConfigProvider>
  );
};

createRoot(document.getElementById('root') as HTMLElement).render(<App />);
