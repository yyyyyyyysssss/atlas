import React, { memo } from 'react';
import { Button, Flex, Tooltip, theme } from 'antd';
import { PanelLeftClose, PanelLeftOpen, ShieldUser } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { menuCollapsed } from '../../redux/slices/layoutSlice';
import TopBreadcrumbTab from '../breadcrumb-tab';
import CommandPalette from './command-palette';
import Notification from './notification';
import UserProfile from './user-profile';
import './index.css';

const Header = () => {
  const { token } = theme.useToken();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const collapsed = useSelector(state => state.layout.menuCollapsed);
  const dispatch = useDispatch();

  const handleCollapsed = () => {
    dispatch(menuCollapsed());
  };

  return (
    <Flex
      justify="space-between"
      align="center"
      style={{
        height: '100%',
        paddingInline: 16,
        borderBottom: `1px solid ${token.colorBorderSecondary}`,
      }}
    >
      <Flex align="center" gap={12} style={{ minWidth: 0 }}>
        <Tooltip title={collapsed ? t('展开侧边栏') : t('收起侧边栏')}>
          <Button
            type="text"
            aria-label={collapsed ? t('展开侧边栏') : t('收起侧边栏')}
            icon={collapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
            onClick={handleCollapsed}
            style={{
              width: 34,
              height: 34,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: token.colorTextSecondary,
            }}
          />
        </Tooltip>
        <TopBreadcrumbTab />
      </Flex>

      <Flex align="center" gap={12}>
        <CommandPalette />
        <Button
          type="text"
          onClick={() => navigate('/account/settings?panel=overview')}
          style={{
            height: 34,
            paddingInline: 10,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            color: token.colorTextSecondary,
            fontSize: 13,
            fontWeight: 500,
          }}
        >
          <ShieldUser size={15} />
          <span>{t('个人身份中心')}</span>
        </Button>
        <Notification />
        <UserProfile />
      </Flex>
    </Flex>
  );
};

export default memo(Header);
