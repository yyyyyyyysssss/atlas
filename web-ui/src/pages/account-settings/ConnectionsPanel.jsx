import React from 'react';
import { Flex, Typography, theme } from 'antd';
import { Info } from 'lucide-react';
import UserProviderItem from './components/UserProviderItem';
import MyApplicationsCard from '../workbench/components/MyApplicationsCard';
import { useConsoleAccess } from '../../hooks/useConsoleAccess';

const { Title, Text } = Typography;

const ConnectionsPanel = ({ context, refresh, setSectionRef }) => {
  const { token } = theme.useToken();
  const { hasConsoleAccess } = useConsoleAccess();

  return (
    <Flex vertical gap={28}>
      <Flex vertical gap={4}>
        <Title level={3} style={{ margin: 0, fontWeight: 600 }}>
          {hasConsoleAccess ? '关联账号与应用' : '第三方关联账号'}
        </Title>
        <Text type="secondary" style={{ fontSize: 14 }}>
          {hasConsoleAccess
            ? '管理已关联的第三方身份源账号，并快速访问接入 Atlas 的应用。'
            : '绑定第三方身份账号后，可使用对应平台一键快捷登录 Atlas，并增强账号找回能力。'}
        </Text>
      </Flex>

      <Flex vertical gap={14}>
        <Text strong style={{ fontSize: 15, color: token.colorTextHeading }}>
          第三方身份源绑定
        </Text>
        <div
          ref={setSectionRef?.('providers')}
          style={{ scrollMarginTop: 80 }}
        >
          <UserProviderItem context={context} refresh={refresh} layout="card" />
        </div>
      </Flex>

      {hasConsoleAccess ? (
        <MyApplicationsCard />
      ) : (
        <Flex
          align="center"
          gap={10}
          style={{
            padding: '12px 16px',
            borderRadius: token.borderRadius,
            background: token.colorFillAlter,
            border: `1px solid ${token.colorBorderSecondary}`,
          }}
        >
          <Info size={16} color={token.colorPrimary} style={{ flexShrink: 0 }} />
          <Text type="secondary" style={{ fontSize: 13 }}>
            解绑第三方账号前需完成安全身份校验；建议至少保留一种登录凭证（密码、通行密钥或数字证书）以确保账号可正常访问。
          </Text>
        </Flex>
      )}
    </Flex>
  );
};

export default ConnectionsPanel;
