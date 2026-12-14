import React from 'react';
import { Flex, Tag, Typography, theme } from 'antd';
import { ShieldCheck, ShieldAlert } from 'lucide-react';
import TotpSecurityItem from './components/TotpSecurityItem';
import GestureItem from './components/GestureItem';
import BackupCodeSecurityItem from './components/BackupCodeSecurityItem';

const { Title, Text } = Typography;

const MfaPanel = ({ context, refresh, setSectionRef }) => {
  const { token } = theme.useToken();
  const { totpEnabled = false, gestureEnabled = false, remainingBackupCodeCount = 0 } = context || {};

  const activePrimaryText = totpEnabled
    ? '当前首选二次校验：身份验证器 (TOTP)'
    : (gestureEnabled ? '当前二次校验：手势密码（推荐开启 TOTP 提升安全等级）' : '尚未开启多重身份验证，建议立即启用');

  const sections = [
    {
      key: 'totp',
      badge: '首选策略',
      badgeColor: 'processing',
      active: totpEnabled,
      node: <TotpSecurityItem context={context} refresh={refresh} />,
    },
    {
      key: 'gesture',
      badge: '次选兜底',
      badgeColor: 'default',
      active: gestureEnabled,
      node: <GestureItem context={context} refresh={refresh} />,
    },
    {
      key: 'backupCode',
      badge: '应急恢复',
      badgeColor: 'warning',
      active: remainingBackupCodeCount > 0,
      node: <BackupCodeSecurityItem context={context} refresh={refresh} />,
    },
  ];

  return (
    <Flex vertical gap={24}>
      <Flex align="flex-start" justify="space-between" wrap="wrap" gap={12}>
        <Flex vertical gap={4}>
          <Title level={3} style={{ margin: 0, fontWeight: 600 }}>
            多重身份验证 (MFA)
          </Title>
          <Text type="secondary" style={{ fontSize: 14 }}>
            登录或执行敏感操作时的二次身份校验策略：首选 TOTP 验证器，未绑定时自动降级为手势密码，丢失设备时通过备用恢复码应急。
          </Text>
        </Flex>
      </Flex>

      {/* MFA 状态摘要条 */}
      <Flex
        align="center"
        justify="space-between"
        wrap="wrap"
        gap={12}
        className="atlas-surface-card"
        style={{
          padding: '14px 20px',
          background: totpEnabled
            ? `linear-gradient(90deg, ${token.controlItemBgActive} 0%, ${token.colorBgContainer} 65%)`
            : token.colorBgContainer,
        }}
      >
        <Flex align="center" gap={10}>
          {totpEnabled ? (
            <ShieldCheck size={18} color={token.colorSuccess} />
          ) : (
            <ShieldAlert size={18} color={token.colorWarning} />
          )}
          <Text strong style={{ fontSize: 14 }}>{activePrimaryText}</Text>
        </Flex>
        <Tag color={totpEnabled ? 'success' : (gestureEnabled ? 'processing' : 'warning')} bordered={false} style={{ marginInlineEnd: 0 }}>
          {totpEnabled ? '强二次保护已开启' : (gestureEnabled ? '基础二次保护' : '未开启')}
        </Tag>
      </Flex>

      <Flex vertical gap={14}>
        {sections.map((sec, idx) => (
          <div
            key={sec.key}
            ref={setSectionRef?.(sec.key)}
            className="atlas-surface-card atlas-mfa-card"
            style={{
              padding: '6px 24px 4px',
              scrollMarginTop: 80,
              borderLeft: `3px solid ${sec.active ? token.colorPrimary : token.colorBorderSecondary}`,
            }}
          >
            <Flex
              align="center"
              gap={8}
              style={{
                paddingTop: 14,
                paddingBottom: 2,
              }}
            >
              <span
                className="atlas-mono"
                style={{
                  fontSize: 11,
                  fontWeight: 600,
                  color: token.colorTextTertiary,
                }}
              >
                STEP 0{idx + 1}
              </span>
              <Tag color={sec.badgeColor} bordered={false} style={{ marginInlineEnd: 0, fontSize: 11 }}>
                {sec.badge}
              </Tag>
            </Flex>
            {sec.node}
          </div>
        ))}
      </Flex>
    </Flex>
  );
};

export default MfaPanel;
