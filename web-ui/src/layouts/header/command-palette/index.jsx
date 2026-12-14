import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Empty, Flex, Input, Modal, Tag, Typography, theme } from 'antd';
import {
  ArrowRight,
  Boxes,
  Fingerprint,
  KeyRound,
  Link2,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
} from 'lucide-react';
import { generatePath, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { useRequest } from 'ahooks';
import { useTranslation } from 'react-i18next';
import { findRouteByPath } from '../../../router/router';
import { useDomain } from '../../../router/DomainProvider';
import { useHasPermission } from '../../../components/HasPermission';
import { getProjectPage } from '../../../services/ProjectSpaceService';

const { Text } = Typography;

const CommandPalette = () => {
  const { token } = theme.useToken();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { domainId } = useDomain();
  const menuItems = useSelector(state => state.layout.flattenMenuItems || []);
  const canAccessProjects = useHasPermission('project:workspace');

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef(null);

  const { data: projectPage } = useRequest(
    () => getProjectPage(1, 30, 'active'),
    {
      ready: open && canAccessProjects,
      refreshDeps: [open, canAccessProjects],
    }
  );

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 60);
    }
  }, [open]);

  const personalShortcuts = useMemo(() => [
    {
      id: 'personal-overview',
      group: t('个人身份中心'),
      label: t('安全总览'),
      description: t('查看账号安全评分、MFA 策略与近期活动'),
      path: '/account/settings?panel=overview',
      icon: <ShieldCheck size={16} />,
      keywords: 'overview security account 个人 安全 总览',
    },
    {
      id: 'personal-credentials',
      group: t('个人身份中心'),
      label: t('凭证与密钥 (Passkey / 数字证书 / 钱包)'),
      description: t('管理通行密钥、mTLS 客户端证书、Web3 钱包与登录密码'),
      path: '/account/settings?panel=credentials',
      icon: <Fingerprint size={16} />,
      keywords: 'passkey webauthn certificate mtls wallet password 凭证 密钥 证书 钱包 密码',
    },
    {
      id: 'personal-mfa',
      group: t('个人身份中心'),
      label: t('多重验证 (MFA)'),
      description: t('管理 TOTP 身份验证器、手势密码与备用恢复码'),
      path: '/account/settings?panel=mfa',
      icon: <Smartphone size={16} />,
      keywords: 'mfa totp gesture backup code 验证器 手势 备份码 恢复码',
    },
    {
      id: 'personal-connections',
      group: t('个人身份中心'),
      label: t('关联账号与应用'),
      description: t('管理第三方身份源绑定与我的 SSO 应用'),
      path: '/account/settings?panel=connections',
      icon: <Link2 size={16} />,
      keywords: 'oauth github google sso apps 第三方 应用 关联',
    },
    {
      id: 'personal-profile',
      group: t('个人身份中心'),
      label: t('资料与偏好'),
      description: t('更新头像、显示名称、外观主题与通知设置'),
      path: '/account/settings?panel=profile',
      icon: <SlidersHorizontal size={16} />,
      keywords: 'profile preferences theme language 资料 偏好 主题 语言',
    },
  ], [t]);

  const allItems = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    const list = [];

    // 1. Accessible Console Menus
    menuItems.forEach(item => {
      if (!item.routePath) return;
      const route = findRouteByPath(item.routePath);
      if (!route || !route.element) return;
      let resolvedPath = item.routePath;
      if (resolvedPath.includes(':domainId')) {
        if (!domainId) return;
        resolvedPath = generatePath(resolvedPath, { domainId });
      }
      const label = t(item.name);
      list.push({
        id: `menu-${item.id}`,
        group: t('控制台页面'),
        label,
        description: resolvedPath,
        path: resolvedPath,
        icon: route.defaultIcon || <KeyRound size={16} />,
        keywords: `${item.name} ${label} ${resolvedPath}`.toLowerCase(),
      });
    });

    // 2. Projects
    (projectPage?.list || []).forEach(project => {
      list.push({
        id: `proj-${project.id}`,
        group: t('项目空间'),
        label: project.projectName,
        description: project.projectCode,
        path: `/project/${project.projectCode}`,
        icon: <Boxes size={16} />,
        keywords: `${project.projectName} ${project.projectCode} project 项目`.toLowerCase(),
      });
    });

    // 3. Personal Center shortcuts
    personalShortcuts.forEach(item => list.push(item));

    if (!keyword) return list.slice(0, 12);
    return list.filter(item =>
      item.label.toLowerCase().includes(keyword) ||
      (item.description || '').toLowerCase().includes(keyword) ||
      (item.keywords || '').toLowerCase().includes(keyword)
    ).slice(0, 12);
  }, [domainId, menuItems, personalShortcuts, projectPage, query, t]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  const handleSelect = (item) => {
    if (!item) return;
    setOpen(false);
    navigate(item.path);
  };

  const handleInputKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex(prev => (allItems.length ? (prev + 1) % allItems.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex(prev => (allItems.length ? (prev - 1 + allItems.length) % allItems.length : 0));
    } else if (e.key === 'Enter' && allItems[activeIndex]) {
      e.preventDefault();
      handleSelect(allItems[activeIndex]);
    }
  };

  const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/i.test(navigator.platform || navigator.userAgent);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={t('全局搜索')}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          height: 34,
          minWidth: 230,
          padding: '0 10px 0 12px',
          borderRadius: token.borderRadius,
          border: `1px solid ${token.colorBorderSecondary}`,
          background: token.colorFillAlter,
          color: token.colorTextDescription,
          cursor: 'pointer',
          fontSize: 13,
          transition: 'border-color 0.2s ease, background-color 0.2s ease',
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.borderColor = token.colorBorder;
          e.currentTarget.style.background = token.controlItemBgHover;
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.borderColor = token.colorBorderSecondary;
          e.currentTarget.style.background = token.colorFillAlter;
        }}
      >
        <Flex align="center" gap={8}>
          <Search size={14} />
          <span>{t('搜索页面、项目、凭证...')}</span>
        </Flex>
        <kbd
          className="atlas-mono"
          style={{
            fontSize: 11,
            lineHeight: '18px',
            padding: '0 6px',
            borderRadius: 5,
            border: `1px solid ${token.colorBorderSecondary}`,
            background: token.colorBgContainer,
            color: token.colorTextTertiary,
          }}
        >
          {isMac ? '⌘K' : 'Ctrl K'}
        </kbd>
      </button>

      <Modal
        open={open}
        onCancel={() => setOpen(false)}
        footer={null}
        closable={false}
        width={560}
        styles={{
          content: {
            padding: 0,
            overflow: 'hidden',
            border: `1px solid ${token.colorBorderSecondary}`,
          },
          body: { padding: 0 },
        }}
      >
        <div
          style={{
            padding: '12px 16px',
            borderBottom: `1px solid ${token.colorBorderSecondary}`,
          }}
        >
          <Input
            ref={inputRef}
            variant="borderless"
            size="large"
            prefix={<Search size={16} style={{ color: token.colorTextDescription, marginRight: 6 }} />}
            placeholder={t('输入菜单名、项目名或安全配置（如 Passkey、证书）...')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleInputKeyDown}
            allowClear
          />
        </div>

        <div
          className="hover-scrollbar"
          style={{
            maxHeight: 380,
            overflowY: 'auto',
            padding: '8px',
          }}
        >
          {allItems.length === 0 ? (
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description={t('未找到匹配的页面或配置')}
              style={{ margin: '28px 0' }}
            />
          ) : (
            <Flex vertical gap={2}>
              {allItems.map((item, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <Flex
                    key={item.id}
                    align="center"
                    justify="space-between"
                    gap={12}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => handleSelect(item)}
                    style={{
                      padding: '10px 12px',
                      borderRadius: token.borderRadius,
                      cursor: 'pointer',
                      background: isActive ? token.controlItemBgActive : 'transparent',
                      transition: 'background-color 0.15s ease',
                    }}
                  >
                    <Flex align="center" gap={12} style={{ minWidth: 0, flex: 1 }}>
                      <Flex
                        align="center"
                        justify="center"
                        style={{
                          width: 32,
                          height: 32,
                          borderRadius: token.borderRadiusSM,
                          background: isActive ? token.colorBgContainer : token.colorFillAlter,
                          color: isActive ? token.colorPrimary : token.colorTextSecondary,
                          border: `1px solid ${token.colorBorderSecondary}`,
                          flexShrink: 0,
                        }}
                      >
                        {item.icon}
                      </Flex>
                      <Flex vertical gap={1} style={{ minWidth: 0, flex: 1 }}>
                        <Flex align="center" gap={8}>
                          <Text strong ellipsis style={{ fontSize: 13 }}>
                            {item.label}
                          </Text>
                          <Tag
                            bordered={false}
                            style={{
                              fontSize: 11,
                              lineHeight: '18px',
                              marginInlineEnd: 0,
                            }}
                          >
                            {item.group}
                          </Tag>
                        </Flex>
                        {item.description && (
                          <Text
                            type="secondary"
                            ellipsis
                            style={{ fontSize: 12 }}
                          >
                            {item.description}
                          </Text>
                        )}
                      </Flex>
                    </Flex>
                    {isActive && <ArrowRight size={14} color={token.colorPrimary} />}
                  </Flex>
                );
              })}
            </Flex>
          )}
        </div>

        <Flex
          align="center"
          justify="space-between"
          style={{
            padding: '8px 16px',
            borderTop: `1px solid ${token.colorBorderSecondary}`,
            background: token.colorFillAlter,
            fontSize: 12,
            color: token.colorTextDescription,
          }}
        >
          <span>{t('使用 ↑ ↓ 选择，Enter 跳转')}</span>
          <span>ESC {t('关闭')}</span>
        </Flex>
      </Modal>
    </>
  );
};

export default CommandPalette;
