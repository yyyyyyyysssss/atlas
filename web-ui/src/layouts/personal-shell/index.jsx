import React, { useMemo } from 'react';
import { Avatar, Button, Flex, Typography, theme } from 'antd';
import {
  ArrowUpRight,
  Code2,
  KeyRound,
  Link2,
  Shield,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
} from 'lucide-react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import Notification from '../header/notification';
import UserProfile from '../header/user-profile';
import { useConsoleAccess } from '../../hooks/useConsoleAccess';

const { Text } = Typography;

export const getPersonalNavGroups = (hasConsoleAccess) => [
  {
    groupKey: 'identity',
    groupLabel: '身份与防护',
    items: [
      { key: 'overview', label: '安全总览', icon: ShieldCheck },
      { key: 'credentials', label: '凭证与密钥', icon: KeyRound },
      { key: 'mfa', label: '多重验证 (MFA)', icon: Smartphone },
    ],
  },
  {
    groupKey: 'account',
    groupLabel: '账号与设置',
    items: [
      {
        key: 'connections',
        label: hasConsoleAccess ? '关联账号与应用' : '第三方关联账号',
        icon: Link2,
      },
      { key: 'profile', label: '资料与偏好', icon: SlidersHorizontal },
    ],
  },
];

export const PERSONAL_NAV_KEYS = ['overview', 'credentials', 'mfa', 'connections', 'profile'];

export const resolvePersonalPanel = (panel, section) => {
  if (panel === 'security') {
    if (['totp', 'gesture', 'backupCode'].includes(section)) {
      return 'mfa';
    }
    if (section === 'providers') {
      return 'connections';
    }
    return 'credentials';
  }
  if (panel === 'preferences') {
    return 'profile';
  }
  if (PERSONAL_NAV_KEYS.includes(panel)) {
    return panel;
  }
  return 'overview';
};

const PersonalShell = ({ children }) => {
  const { token } = theme.useToken();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { isAdmin, isDeveloper, hasConsoleAccess, consoleEntryPath } = useConsoleAccess();
  const userInfo = useSelector(state => state.user.userInfo || {});

  const navGroups = useMemo(
    () => getPersonalNavGroups(hasConsoleAccess),
    [hasConsoleAccess]
  );

  const activeNav = useMemo(() => {
    if (location.pathname === '/workbench') {
      return 'overview';
    }
    return resolvePersonalPanel(searchParams.get('panel'), searchParams.get('section'));
  }, [location.pathname, searchParams]);

  const handleNavClick = (key) => {
    navigate(`/account/settings?panel=${key}`);
  };

  const consoleButtonLabel = isAdmin ? t('管理控制台') : t('开发者控制台');
  const ConsoleIcon = isAdmin ? Shield : Code2;

  return (
    <div
      style={{
        minHeight: '100vh',
        height: '100vh',
        display: 'flex',
        flexDirection: 'column',
        background: token.colorBgLayout,
        color: token.colorText,
      }}
    >
      {/* 极简顶部导航栏 */}
      <header
        style={{
          height: 56,
          flexShrink: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingInline: 24,
          background: token.colorBgContainer,
          borderBottom: `1px solid ${token.colorBorderSecondary}`,
          zIndex: 20,
        }}
      >
        <Flex
          align="center"
          gap={10}
          onClick={() => navigate('/account/settings?panel=overview')}
          style={{ cursor: 'pointer', userSelect: 'none' }}
        >
          <Avatar src="/logo128.png" size={28} shape="square" style={{ borderRadius: 6 }} />
          <Text strong style={{ fontSize: 17, letterSpacing: '-0.02em' }}>
            Atlas
          </Text>
          <span
            style={{
              fontSize: 12,
              lineHeight: '20px',
              padding: '1px 10px',
              borderRadius: 999,
              background: token.controlItemBgActive,
              color: token.colorPrimary,
              fontWeight: 500,
            }}
          >
            {t('个人身份中心')}
          </span>
        </Flex>

        <Flex align="center" gap={12}>
          {hasConsoleAccess && (
            <Button
              onClick={() => navigate(consoleEntryPath)}
              style={{
                height: 34,
                borderRadius: token.borderRadius,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontWeight: 500,
              }}
            >
              <ConsoleIcon size={14} style={{ color: token.colorPrimary }} />
              <span>{consoleButtonLabel}</span>
              <ArrowUpRight size={14} />
            </Button>
          )}
          <Notification />
          <UserProfile />
        </Flex>
      </header>

      {/* 主体：轻量分组左侧导航 + 居中限宽画布 */}
      <div
        style={{
          flex: 1,
          minHeight: 0,
          display: 'flex',
        }}
      >
        <aside
          className="atlas-personal-sider"
          style={{
            width: 244,
            flexShrink: 0,
            padding: '20px 14px 16px',
            borderRight: `1px solid ${token.colorBorderSecondary}`,
            background: token.colorBgContainer,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          <Flex vertical gap={20}>
            {/* 轻量身份铭牌 */}
            <Flex
              align="center"
              gap={10}
              style={{
                padding: '10px 12px',
                borderRadius: token.borderRadius,
                background: token.colorFillAlter,
                border: `1px solid ${token.colorBorderSecondary}`,
              }}
            >
              <Avatar
                size={34}
                src={userInfo.avatar}
                style={{
                  border: `1px solid ${token.colorBorderSecondary}`,
                  flexShrink: 0,
                }}
              >
                {(userInfo.fullName || userInfo.username || 'A').slice(0, 1).toUpperCase()}
              </Avatar>
              <Flex vertical gap={1} style={{ minWidth: 0, flex: 1 }}>
                <Text strong ellipsis style={{ fontSize: 13, lineHeight: '18px' }}>
                  {userInfo.fullName || userInfo.username || 'Atlas User'}
                </Text>
                <Text type="secondary" ellipsis style={{ fontSize: 11, lineHeight: '15px' }}>
                  {isAdmin ? t('平台管理员') : (isDeveloper ? t('开发者') : (userInfo.email || userInfo.username || t('个人账号')))}
                </Text>
              </Flex>
            </Flex>

            {/* 分组导航 */}
            <Flex vertical gap={18}>
              {navGroups.map((group) => (
                <Flex key={group.groupKey} vertical gap={4}>
                  <Text
                    style={{
                      fontSize: 11,
                      fontWeight: 600,
                      letterSpacing: '0.04em',
                      color: token.colorTextTertiary,
                      padding: '0 12px 4px',
                      textTransform: 'uppercase',
                    }}
                  >
                    {t(group.groupLabel)}
                  </Text>
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeNav === item.key;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => handleNavClick(item.key)}
                        style={{
                          position: 'relative',
                          width: '100%',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 10,
                          padding: '9px 12px',
                          borderRadius: token.borderRadius,
                          border: 'none',
                          cursor: 'pointer',
                          textAlign: 'left',
                          fontSize: 14,
                          fontWeight: isActive ? 600 : 500,
                          color: isActive ? token.colorPrimary : token.colorTextSecondary,
                          background: isActive ? token.controlItemBgActive : 'transparent',
                          transition: 'background-color 0.15s ease, color 0.15s ease',
                        }}
                        onMouseEnter={(e) => {
                          if (!isActive) {
                            e.currentTarget.style.background = token.controlItemBgHover;
                            e.currentTarget.style.color = token.colorText;
                          }
                        }}
                        onMouseLeave={(e) => {
                          if (!isActive) {
                            e.currentTarget.style.background = 'transparent';
                            e.currentTarget.style.color = token.colorTextSecondary;
                          }
                        }}
                      >
                        <Flex align="center" gap={10}>
                          <Icon size={16} />
                          <span>{t(item.label)}</span>
                        </Flex>
                        {isActive && (
                          <span
                            style={{
                              width: 5,
                              height: 5,
                              borderRadius: '50%',
                              background: token.colorPrimary,
                            }}
                          />
                        )}
                      </button>
                    );
                  })}
                </Flex>
              ))}
            </Flex>
          </Flex>

          <Flex
            align="center"
            justify="space-between"
            style={{
              padding: '12px 12px 4px',
              borderTop: `1px solid ${token.colorBorderSecondary}`,
            }}
          >
            <Text type="secondary" style={{ fontSize: 11 }}>
              Atlas Identity
            </Text>
            <span
              className="atlas-mono"
              style={{
                fontSize: 10,
                padding: '1px 6px',
                borderRadius: 4,
                background: token.colorFillAlter,
                color: token.colorTextTertiary,
                border: `1px solid ${token.colorBorderSecondary}`,
              }}
            >
              IAM
            </span>
          </Flex>
        </aside>

        <main
          className="hover-scrollbar"
          style={{
            position: 'relative',
            flex: 1,
            minWidth: 0,
            overflowY: 'auto',
            padding: '28px 36px 56px',
          }}
        >
          <div
            style={{
              maxWidth: 1080,
              margin: '0 auto',
              width: '100%',
            }}
          >
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};

export default PersonalShell;
