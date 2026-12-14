import React, { useMemo } from 'react';
import { Avatar, Button, Col, Flex, Progress, Row, Tag, Typography, theme } from 'antd';
import {
  CheckCircle2,
  ChevronRight,
  FileKey,
  Fingerprint,
  Grid3x3,
  Key,
  KeyRound,
  Link2,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { GoogleOutlined, GithubOutlined } from '@ant-design/icons';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { evaluateAccountSecurity } from './utils/securityScore';
import UserActivityCard from '../workbench/components/UserActivityCard';

const { Title, Text } = Typography;

const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 6) return '凌晨好';
  if (hour < 12) return '上午好';
  if (hour < 18) return '下午好';
  return '晚上好';
};

const PROVIDER_DISPLAY = {
  google: { name: 'Google', icon: GoogleOutlined },
  github: { name: 'GitHub', icon: GithubOutlined },
  atlas: { name: 'Atlas 账号', isSvg: true, src: '/logo128_eclipse.svg' },
};

const OverviewPanel = ({ context }) => {
  const { token } = theme.useToken();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const userInfo = useSelector(state => state.user.userInfo || {});

  const {
    score,
    aal,
    levelText,
    statusColor,
    hasPasskey,
    hasCertificate,
    hasWeb3,
    recommendations,
  } = useMemo(() => evaluateAccountSecurity(context), [context]);

  const {
    passwordSet = false,
    emailVerified = false,
    boundEmail = '',
    totpEnabled = false,
    gestureEnabled = false,
    backupCodeGenerated = false,
    remainingBackupCodeCount = 0,
    passkeys = [],
    certificates = [],
    web3Wallets = [],
    providers = [],
  } = context || {};

  const credentialCards = [
    {
      key: 'passkey',
      title: '通行密钥 (Passkey)',
      icon: Fingerprint,
      active: hasPasskey,
      badge: hasPasskey ? `${passkeys.length} 台设备` : '未绑定',
      desc: hasPasskey
        ? (passkeys[0]?.label || '已启用无密码硬件认证')
        : '推荐绑定指纹、面容或安全密钥',
      target: '/account/settings?panel=credentials&section=passkey',
    },
    {
      key: 'certificate',
      title: '数字证书 (mTLS)',
      icon: Key,
      active: hasCertificate,
      badge: hasCertificate ? `${certificates.length} 张证书` : '未签发',
      desc: hasCertificate
        ? `有效期至 ${certificates[0]?.notAfter || '-'}`
        : '支持 CSR 或 PKCS#12 客户端证书认证',
      target: '/account/settings?panel=credentials&section=certificate',
    },
    {
      key: 'wallet',
      title: 'Web3 加密钱包',
      icon: Wallet,
      active: hasWeb3,
      badge: hasWeb3 ? `${web3Wallets.length} 个地址` : '未绑定',
      desc: hasWeb3 && web3Wallets[0]?.address
        ? web3Wallets[0].address.replace(/(.{6}).*(.{4})/, '$1...$2')
        : '支持钱包链下签名无密码验证',
      monoDesc: hasWeb3,
      target: '/account/settings?panel=credentials&section=wallet',
    },
    {
      key: 'basic',
      title: '密码与验证邮箱',
      icon: KeyRound,
      active: passwordSet && emailVerified,
      badge: passwordSet && emailVerified ? '已完善' : '待完善',
      desc: boundEmail || (passwordSet ? '已设置登录密码，建议验证邮箱' : '尚未设置登录密码'),
      target: '/account/settings?panel=credentials&section=password',
    },
  ];

  const mfaTiers = [
    {
      key: 'totp',
      step: '01',
      rank: '首选',
      title: '身份验证器 (TOTP)',
      desc: '通过 Authenticator 获取 6 位动态验证码',
      enabled: totpEnabled,
      statusText: totpEnabled ? '已启用' : '未启用',
      icon: Smartphone,
    },
    {
      key: 'gesture',
      step: '02',
      rank: '次选',
      title: '手势密码',
      desc: '未绑定 TOTP 时作为二次校验兜底',
      enabled: gestureEnabled,
      statusText: gestureEnabled ? '已配置' : '未配置',
      icon: Grid3x3,
    },
    {
      key: 'backupCode',
      step: '03',
      rank: '应急',
      title: '备用恢复码',
      desc: backupCodeGenerated
        ? `设备丢失时应急登录，剩余 ${remainingBackupCodeCount} 组`
        : '开启 TOTP 后生成应急恢复码',
      enabled: backupCodeGenerated && remainingBackupCodeCount > 0,
      statusText: backupCodeGenerated ? `剩余 ${remainingBackupCodeCount} 组` : '未生成',
      icon: FileKey,
    },
  ];

  return (
    <Flex vertical gap={24}>
      {/* 顶部个人身份与安全态势卡 */}
      <div
        className="atlas-surface-card"
        style={{
          padding: '26px 28px',
          background: `radial-gradient(circle at 92% 18%, ${token.controlItemBgActive} 0%, transparent 52%), ${token.colorBgContainer}`,
        }}
      >
        <Flex align="center" justify="space-between" wrap="wrap" gap={24}>
          <Flex align="center" gap={18} style={{ minWidth: 0 }}>
            <Avatar
              size={64}
              src={userInfo.avatar}
              style={{
                border: `2px solid ${token.colorBorderSecondary}`,
                flexShrink: 0,
              }}
            >
              {(userInfo.fullName || userInfo.username || 'A').slice(0, 1).toUpperCase()}
            </Avatar>
            <Flex vertical gap={5} style={{ minWidth: 0 }}>
              <Flex align="center" gap={10} wrap="wrap">
                <Title level={4} style={{ margin: 0, fontWeight: 600 }}>
                  {getGreeting()}，{userInfo.fullName || userInfo.username || '用户'}
                </Title>
                <Tag
                  color={statusColor}
                  bordered={false}
                  style={{
                    marginInlineEnd: 0,
                    borderRadius: 999,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    fontWeight: 500,
                  }}
                >
                  {aal === 'AAL3' ? <ShieldCheck size={13} /> : <ShieldAlert size={13} />}
                  <span>{aal} · {levelText}安全强度</span>
                </Tag>
              </Flex>

              <Text type="secondary" style={{ fontSize: 12 }}>
                集中管理你的无密码通行密钥、数字证书、多重身份验证与安全登录记录。
              </Text>
            </Flex>
          </Flex>

          <Flex align="center" gap={16}>
            <Progress
              type="circle"
              percent={score}
              size={72}
              strokeWidth={7}
              strokeColor={token.colorPrimary}
              format={(percent) => (
                <Flex vertical align="center" gap={0}>
                  <span style={{ fontSize: 19, fontWeight: 700, lineHeight: '22px', color: token.colorText }}>
                    {percent}
                  </span>
                  <span style={{ fontSize: 10, color: token.colorTextTertiary }}>
                    {t('安全评分')}
                  </span>
                </Flex>
              )}
            />
            <Button
              type="primary"
              onClick={() => navigate('/account/settings?panel=credentials')}
              style={{ height: 36, fontWeight: 500 }}
            >
              管理我的凭证
            </Button>
          </Flex>
        </Flex>

        {/* 安全建议条 */}
        {recommendations.length > 0 ? (
          <Flex
            align="center"
            justify="space-between"
            wrap="wrap"
            gap={12}
            style={{
              marginTop: 20,
              padding: '10px 14px',
              borderRadius: token.borderRadius,
              background: token.colorFillAlter,
              border: `1px solid ${token.colorBorderSecondary}`,
            }}
          >
            <Flex align="center" gap={8}>
              <Sparkles size={15} color={token.colorPrimary} />
              <Text style={{ fontSize: 13 }}>{recommendations[0].label}</Text>
            </Flex>
            <Button
              size="small"
              type="link"
              style={{ padding: 0, fontWeight: 500 }}
              onClick={() =>
                navigate(`/account/settings?panel=${recommendations[0].panel}&section=${recommendations[0].section}`)
              }
            >
              前往配置 →
            </Button>
          </Flex>
        ) : (
          <Flex
            align="center"
            gap={8}
            style={{
              marginTop: 20,
              padding: '10px 14px',
              borderRadius: token.borderRadius,
              background: token.colorFillAlter,
              border: `1px solid ${token.colorBorderSecondary}`,
            }}
          >
            <CheckCircle2 size={15} color={token.colorSuccess} />
            <Text style={{ fontSize: 13 }}>
              你的账号已启用核心强认证与多重保护，当前处于高安全防护状态。
            </Text>
          </Flex>
        )}
      </div>

      {/* 主体双栏 Bento 布局 */}
      <Row gutter={[20, 20]} align="top">
        {/* 左栏：核心凭证矩阵 + MFA 策略流水线 */}
        <Col xs={24} lg={14}>
          <Flex vertical gap={24}>
            {/* 核心身份凭证矩阵 */}
            <Flex vertical gap={12}>
              <Flex align="center" justify="space-between">
                <Text strong style={{ fontSize: 15, color: token.colorTextHeading }}>
                  我的身份凭证
                </Text>
                <Button
                  type="text"
                  size="small"
                  onClick={() => navigate('/account/settings?panel=credentials')}
                  style={{ color: token.colorPrimary, display: 'inline-flex', alignItems: 'center', gap: 2 }}
                >
                  <span>全部凭证</span>
                  <ChevronRight size={14} />
                </Button>
              </Flex>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
                  gap: 14,
                }}
              >
                {credentialCards.map((card) => {
                  const Icon = card.icon;
                  return (
                    <div
                      key={card.key}
                      role="button"
                      tabIndex={0}
                      className="atlas-surface-card atlas-surface-card--interactive"
                      onClick={() => navigate(card.target)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          navigate(card.target);
                        }
                      }}
                      style={{
                        padding: '16px 18px',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        gap: 12,
                      }}
                    >
                      <Flex align="center" justify="space-between" gap={8}>
                        <Flex
                          align="center"
                          justify="center"
                          style={{
                            width: 36,
                            height: 36,
                            borderRadius: token.borderRadius,
                            background: card.active ? token.controlItemBgActive : token.colorFillAlter,
                            color: card.active ? token.colorPrimary : token.colorTextSecondary,
                            flexShrink: 0,
                          }}
                        >
                          <Icon size={18} />
                        </Flex>
                        <Tag
                          color={card.active ? 'success' : 'default'}
                          bordered={false}
                          style={{ marginInlineEnd: 0, fontSize: 11 }}
                        >
                          {card.badge}
                        </Tag>
                      </Flex>

                      <Flex vertical gap={3} style={{ minWidth: 0 }}>
                        <Text strong style={{ fontSize: 14 }}>{card.title}</Text>
                        <Text
                          type="secondary"
                          ellipsis
                          className={card.monoDesc ? 'atlas-mono' : undefined}
                          style={{ fontSize: 12 }}
                        >
                          {card.desc}
                        </Text>
                      </Flex>
                    </div>
                  );
                })}
              </div>
            </Flex>

            {/* 多重身份验证策略 */}
            <Flex vertical gap={12}>
              <Flex align="center" justify="space-between">
                <Text strong style={{ fontSize: 15, color: token.colorTextHeading }}>
                  多重身份验证策略 · MFA
                </Text>
                <Button
                  type="text"
                  size="small"
                  onClick={() => navigate('/account/settings?panel=mfa')}
                  style={{ color: token.colorPrimary, display: 'inline-flex', alignItems: 'center', gap: 2 }}
                >
                  <span>配置策略</span>
                  <ChevronRight size={14} />
                </Button>
              </Flex>

              <div className="atlas-surface-card" style={{ padding: '6px 18px' }}>
                {mfaTiers.map((tier, index) => {
                  const Icon = tier.icon;
                  return (
                    <Flex
                      key={tier.key}
                      align="center"
                      justify="space-between"
                      gap={14}
                      onClick={() => navigate(`/account/settings?panel=mfa&section=${tier.key}`)}
                      style={{
                        padding: '14px 4px',
                        cursor: 'pointer',
                        borderBottom: index < mfaTiers.length - 1 ? `1px solid ${token.colorBorderSecondary}` : 'none',
                      }}
                    >
                      <Flex align="center" gap={12} style={{ minWidth: 0, flex: 1 }}>
                        <Flex
                          align="center"
                          justify="center"
                          style={{
                            width: 36,
                            height: 36,
                            borderRadius: token.borderRadius,
                            background: tier.enabled ? token.controlItemBgActive : token.colorFillAlter,
                            color: tier.enabled ? token.colorPrimary : token.colorTextSecondary,
                            flexShrink: 0,
                          }}
                        >
                          <Icon size={17} />
                        </Flex>
                        <Flex vertical gap={2} style={{ minWidth: 0 }}>
                          <Flex align="center" gap={8}>
                            <span
                              className="atlas-mono"
                              style={{ fontSize: 11, color: token.colorTextTertiary, fontWeight: 600 }}
                            >
                              {tier.step}
                            </span>
                            <Tag bordered={false} style={{ marginInlineEnd: 0, fontSize: 11 }}>
                              {tier.rank}
                            </Tag>
                            <Text strong style={{ fontSize: 14 }}>{tier.title}</Text>
                          </Flex>
                          <Text type="secondary" ellipsis style={{ fontSize: 12 }}>
                            {tier.desc}
                          </Text>
                        </Flex>
                      </Flex>

                      <Flex align="center" gap={6} style={{ flexShrink: 0 }}>
                        <Tag
                          color={tier.enabled ? 'success' : 'default'}
                          bordered={false}
                          style={{ marginInlineEnd: 0, fontSize: 11 }}
                        >
                          {tier.statusText}
                        </Tag>
                        <ChevronRight size={14} style={{ color: token.colorTextTertiary }} />
                      </Flex>
                    </Flex>
                  );
                })}
              </div>
            </Flex>
          </Flex>
        </Col>

        {/* 右栏：第三方账号关联速览 + 近期安全活动 */}
        <Col xs={24} lg={10}>
          <Flex vertical gap={20}>
            {providers.length > 0 && (
              <div className="atlas-surface-card" style={{ padding: '16px 20px' }}>
                <Flex align="center" justify="space-between" style={{ marginBottom: 14 }}>
                  <Flex align="center" gap={8}>
                    <Link2 size={16} color={token.colorPrimary} />
                    <Text strong style={{ fontSize: 14 }}>第三方关联账号</Text>
                  </Flex>
                  <Button
                    type="link"
                    size="small"
                    style={{ padding: 0 }}
                    onClick={() => navigate('/account/settings?panel=connections')}
                  >
                    管理 →
                  </Button>
                </Flex>

                <Flex vertical gap={10}>
                  {providers.map((item) => {
                    const meta = PROVIDER_DISPLAY[item.provider?.toLowerCase()] || {
                      name: item.provider?.toUpperCase() || 'Provider',
                    };
                    const IconComp = meta.icon;
                    return (
                      <Flex
                        key={item.id || item.provider}
                        align="center"
                        justify="space-between"
                        gap={10}
                        style={{
                          padding: '10px 12px',
                          borderRadius: token.borderRadius,
                          background: token.colorFillAlter,
                          border: `1px solid ${token.colorBorderSecondary}`,
                        }}
                      >
                        <Flex align="center" gap={10} style={{ minWidth: 0 }}>
                          {meta.isSvg ? (
                            <img src={meta.src} alt={meta.name} style={{ width: 18, height: 18 }} />
                          ) : IconComp ? (
                            <IconComp style={{ fontSize: 17, color: token.colorText }} />
                          ) : (
                            <Link2 size={16} style={{ color: token.colorTextSecondary }} />
                          )}
                          <Flex vertical gap={0} style={{ minWidth: 0 }}>
                            <Text strong style={{ fontSize: 13 }}>{meta.name}</Text>
                            {item.isBound && item.boundName && (
                              <Text type="secondary" ellipsis style={{ fontSize: 11 }}>
                                {item.boundName}
                              </Text>
                            )}
                          </Flex>
                        </Flex>
                        <Tag
                          color={item.isBound ? 'success' : 'default'}
                          bordered={false}
                          style={{ marginInlineEnd: 0, fontSize: 11 }}
                        >
                          {item.isBound ? '已关联' : '未关联'}
                        </Tag>
                      </Flex>
                    );
                  })}
                </Flex>
              </div>
            )}

            <UserActivityCard />
          </Flex>
        </Col>
      </Row>
    </Flex>
  );
};

export default OverviewPanel;
