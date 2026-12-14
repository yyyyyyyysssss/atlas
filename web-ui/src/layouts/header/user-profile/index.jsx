import React, { useState } from 'react';
import { Avatar, Button, Divider, Dropdown, Flex, Segmented, Tooltip, Typography, theme } from 'antd';
import {
  Check,
  KeyRound,
  LogOut,
  Moon,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useRequest } from 'ahooks';
import { useAuth } from '../../../router/AuthProvider';
import { logout } from '../../../services/LoginService';
import { changeUserProfile } from '../../../services/UserProfileService';
import {
  switchColorPrimary,
  switchLanguage,
  switchTheme,
} from '../../../redux/slices/userSlice';
import { COLOR_PRIMARY_OPTIONS, DEFAULT_PRIMARY_COLOR } from '../theme-color';
import './index.css';

const { Text } = Typography;

const UserProfile = () => {
  const { t, i18n } = useTranslation();
  const { signout } = useAuth();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { token } = theme.useToken();
  const [open, setOpen] = useState(false);

  const userInfo = useSelector(state => state.user.userInfo || {});
  const { fullName, username, email, avatar } = userInfo;
  const appearance = userInfo?.settings?.appearance || {};
  const language = appearance.language || 'zh';
  const themeValue = appearance.theme || 'light';
  const colorPrimary = appearance.colorPrimary || DEFAULT_PRIMARY_COLOR;

  const { runAsync: saveProfileAsync } = useRequest(changeUserProfile, { manual: true });

  const handleLogout = async () => {
    setOpen(false);
    await logout();
    await signout();
    navigate('/login');
  };

  const handleThemeChange = (val) => {
    if (val === themeValue) return;
    dispatch(switchTheme({ theme: val }));
    saveProfileAsync({ settings: { appearance: { theme: val } } }).catch(() => {});
  };

  const handleColorChange = (color) => {
    if (color === colorPrimary) return;
    dispatch(switchColorPrimary({ colorPrimary: color }));
    saveProfileAsync({ settings: { appearance: { colorPrimary: color } } }).catch(() => {});
  };

  const handleLanguageChange = (lng) => {
    if (lng === language) return;
    dispatch(switchLanguage({ language: lng }));
    i18n.changeLanguage(lng);
    saveProfileAsync({ settings: { appearance: { language: lng } } }).catch(() => {});
  };

  const handleNavigate = (path) => {
    setOpen(false);
    navigate(path);
  };

  const dropdownContent = (
    <div
      style={{
        width: 276,
        padding: 12,
        borderRadius: token.borderRadiusLG,
        background: token.colorBgElevated,
        border: `1px solid ${token.colorBorderSecondary}`,
        boxShadow: token.boxShadowSecondary,
      }}
    >
      {/* 身份概要 */}
      <Flex align="center" gap={12} style={{ padding: '4px 4px 10px' }}>
        <Avatar
          size={40}
          src={avatar}
          style={{
            border: `1px solid ${token.colorBorderSecondary}`,
            flexShrink: 0,
          }}
        >
          {(fullName || username || 'A').slice(0, 1).toUpperCase()}
        </Avatar>
        <Flex vertical gap={1} style={{ minWidth: 0, flex: 1 }}>
          <Text strong ellipsis style={{ fontSize: 14, lineHeight: '20px' }}>
            {fullName || username || 'Atlas User'}
          </Text>
          <Text type="secondary" ellipsis style={{ fontSize: 12, lineHeight: '16px' }}>
            {email || username || ''}
          </Text>
        </Flex>
      </Flex>

      <Divider style={{ margin: '6px 0 8px' }} />

      {/* 快捷导航 */}
      <Flex vertical gap={2}>
        <Button
          type="text"
          block
          onClick={() => handleNavigate('/account/settings?panel=overview')}
          style={{
            justifyContent: 'flex-start',
            height: 36,
            paddingInline: 8,
            display: 'flex',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <ShieldCheck size={15} style={{ color: token.colorTextSecondary }} />
          <span>{t('个人身份中心')}</span>
        </Button>
        <Button
          type="text"
          block
          onClick={() => handleNavigate('/account/settings?panel=credentials')}
          style={{
            justifyContent: 'flex-start',
            height: 36,
            paddingInline: 8,
            display: 'flex',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <KeyRound size={15} style={{ color: token.colorTextSecondary }} />
          <span>{t('凭证与密钥')}</span>
        </Button>
      </Flex>

      <Divider style={{ margin: '8px 0 10px' }} />

      {/* 外观设置区 */}
      <Flex vertical gap={10} style={{ padding: '0 4px' }}>
        <Flex align="center" justify="space-between">
          <Text type="secondary" style={{ fontSize: 12 }}>{t('外观主题')}</Text>
          <Segmented
            size="small"
            value={themeValue}
            onChange={handleThemeChange}
            options={[
              {
                value: 'light',
                label: (
                  <Flex align="center" gap={4} style={{ padding: '0 2px' }}>
                    <Sun size={12} />
                    <span>{t('浅色')}</span>
                  </Flex>
                ),
              },
              {
                value: 'dark',
                label: (
                  <Flex align="center" gap={4} style={{ padding: '0 2px' }}>
                    <Moon size={12} />
                    <span>{t('深色')}</span>
                  </Flex>
                ),
              },
            ]}
          />
        </Flex>

        <Flex align="center" justify="space-between">
          <Text type="secondary" style={{ fontSize: 12 }}>{t('界面语言')}</Text>
          <Segmented
            size="small"
            value={language}
            onChange={handleLanguageChange}
            options={[
              { value: 'zh', label: '中文' },
              { value: 'en', label: 'EN' },
            ]}
          />
        </Flex>

        <Flex align="center" justify="space-between" gap={8}>
          <Text type="secondary" style={{ fontSize: 12, flexShrink: 0 }}>{t('主色')}</Text>
          <Flex align="center" gap={6} wrap="wrap" justify="flex-end">
            {COLOR_PRIMARY_OPTIONS.map(opt => {
              const selected = opt.color.toLowerCase() === colorPrimary.toLowerCase();
              return (
                <Tooltip key={opt.color} title={opt.label}>
                  <button
                    type="button"
                    aria-label={opt.label}
                    onClick={() => handleColorChange(opt.color)}
                    style={{
                      width: 18,
                      height: 18,
                      borderRadius: '50%',
                      background: opt.color,
                      border: selected ? `2px solid ${token.colorBgElevated}` : 'none',
                      boxShadow: selected ? `0 0 0 1.5px ${opt.color}` : 'none',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                      padding: 0,
                    }}
                  >
                    {selected && <Check size={11} color="#fff" strokeWidth={3} />}
                  </button>
                </Tooltip>
              );
            })}
          </Flex>
        </Flex>
      </Flex>

      <Divider style={{ margin: '10px 0 8px' }} />

      <Button
        type="text"
        danger
        block
        onClick={handleLogout}
        style={{
          justifyContent: 'flex-start',
          height: 36,
          paddingInline: 8,
          display: 'flex',
          alignItems: 'center',
          gap: 10,
        }}
      >
        <LogOut size={15} />
        <span>{language === 'zh' ? '退出登录' : t('登出')}</span>
      </Button>
    </div>
  );

  return (
    <Dropdown
      open={open}
      onOpenChange={setOpen}
      popupRender={() => dropdownContent}
      trigger={['click']}
      placement="bottomRight"
    >
      <Flex
        gap={8}
        justify="center"
        align="center"
        className="atlas-user-trigger"
        style={{
          cursor: 'pointer',
          padding: '4px 8px 4px 4px',
          borderRadius: 999,
          userSelect: 'none',
          maxWidth: 180,
          border: `1px solid ${open ? token.colorBorder : 'transparent'}`,
          background: open ? token.controlItemBgHover : 'transparent',
          transition: 'background-color 0.15s ease, border-color 0.15s ease',
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.background = token.controlItemBgHover;
        }}
        onMouseLeave={(e) => {
          if (!open) e.currentTarget.style.background = 'transparent';
        }}
      >
        <Avatar
          size={30}
          src={avatar}
          style={{
            border: `1px solid ${token.colorBorderSecondary}`,
            flexShrink: 0,
          }}
        >
          {(fullName || username || 'A').slice(0, 1).toUpperCase()}
        </Avatar>
        {fullName && (
          <Text
            ellipsis
            style={{
              fontSize: 13,
              fontWeight: 500,
              color: token.colorText,
              maxWidth: 112,
            }}
          >
            {fullName}
          </Text>
        )}
      </Flex>
    </Dropdown>
  );
};

export default UserProfile;
