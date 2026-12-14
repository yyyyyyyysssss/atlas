import React, { useMemo } from 'react';
import { Flex, Tag, Typography, theme } from 'antd';
import { ShieldCheck, ShieldAlert } from 'lucide-react';
import PasskeyItem from './components/PasskeyItem';
import CertificateItem from './components/CertificateItem';
import WalletItem from './components/WalletItem';
import UsernameItem from './components/UsernameItem';
import PasswordItem from './components/PasswordItem';
import EmailItem from './components/EmailItem';
import { evaluateAccountSecurity } from './utils/securityScore';

const { Title, Text } = Typography;

const CredentialsPanel = ({ context, refresh, setSectionRef }) => {
  const { token } = theme.useToken();
  const { aal, levelText, statusColor } = useMemo(
    () => evaluateAccountSecurity(context),
    [context]
  );

  return (
    <Flex vertical gap={28}>
      {/* 页头 */}
      <Flex align="flex-start" justify="space-between" wrap="wrap" gap={12}>
        <Flex vertical gap={4}>
          <Title level={3} style={{ margin: 0, fontWeight: 600 }}>
            凭证与密钥
          </Title>
          <Text type="secondary" style={{ fontSize: 14 }}>
            管理用于登录 Atlas 的无密码通行密钥、客户端数字证书、加密钱包与基础账号凭证。
          </Text>
        </Flex>
        <Tag
          color={statusColor}
          bordered={false}
          style={{
            padding: '4px 12px',
            borderRadius: 999,
            fontSize: 13,
            fontWeight: 500,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            marginInlineEnd: 0,
          }}
        >
          {aal === 'AAL3' ? <ShieldCheck size={15} /> : <ShieldAlert size={15} />}
          <span>安全强度：{levelText} · {aal}</span>
        </Tag>
      </Flex>

      {/* 区块 1：现代强认证凭证（身份钱包 3 列卡片） */}
      <Flex vertical gap={14}>
        <Text strong style={{ fontSize: 15, color: token.colorTextHeading }}>
          现代强认证凭证
        </Text>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: 16,
            alignItems: 'stretch',
          }}
        >
          <div ref={setSectionRef?.('passkey')} style={{ scrollMarginTop: 80 }}>
            <PasskeyItem context={context} refresh={refresh} layout="card" />
          </div>
          <div ref={setSectionRef?.('certificate')} style={{ scrollMarginTop: 80 }}>
            <CertificateItem context={context} refresh={refresh} layout="card" />
          </div>
          <div ref={setSectionRef?.('wallet')} style={{ scrollMarginTop: 80 }}>
            <WalletItem context={context} refresh={refresh} layout="card" />
          </div>
        </div>
      </Flex>

      {/* 区块 2：基础登录凭证 */}
      <Flex vertical gap={14}>
        <Text strong style={{ fontSize: 15, color: token.colorTextHeading }}>
          基础登录凭证
        </Text>
        <div
          className="atlas-surface-card atlas-credential-rows"
          style={{ padding: '0 24px' }}
        >
          <div ref={setSectionRef?.('username')} style={{ scrollMarginTop: 80 }}>
            <UsernameItem context={context} refresh={refresh} />
          </div>
          <div ref={setSectionRef?.('password')} style={{ scrollMarginTop: 80 }}>
            <PasswordItem context={context} refresh={refresh} />
          </div>
          <div ref={setSectionRef?.('email')} style={{ scrollMarginTop: 80 }}>
            <EmailItem context={context} refresh={refresh} />
          </div>
        </div>
      </Flex>
    </Flex>
  );
};

export default CredentialsPanel;
