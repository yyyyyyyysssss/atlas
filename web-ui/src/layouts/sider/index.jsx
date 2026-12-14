import { useCallback, useEffect, useMemo } from 'react';
import './index.css';
import { Menu } from 'antd';
import { generatePath, useLocation, useNavigate } from 'react-router-dom';
import { shallowEqual, useDispatch, useSelector } from 'react-redux';
import { createSelector } from '@reduxjs/toolkit';
import { Square } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { setActiveKey, setOpenKeys } from '../../redux/slices/layoutSlice';
import { lookupRouteByPath } from '../../router/router';
import { useDomain } from '../../router/DomainProvider';
import WorkspaceSwitcher from './WorkspaceSwitcher';

const GLOBAL_GROUPS = [
  {
    key: 'group-overview',
    label: '工作与概览',
    match: (path) => path === '/workbench' || path.startsWith('/dashboard'),
  },
  {
    key: 'group-integration',
    label: '项目接入',
    match: (path) => path.startsWith('/project-workspace') || path.startsWith('/identity-provider'),
  },
  {
    key: 'group-directory',
    label: '身份目录',
    match: (path) =>
      path.startsWith('/system/user') ||
      path.startsWith('/system/org') ||
      path.startsWith('/system/role') ||
      path.startsWith('/system/position'),
  },
  {
    key: 'group-governance',
    label: '平台治理',
    match: (path) =>
      path.startsWith('/system/menu') ||
      path.startsWith('/system/dict') ||
      path.startsWith('/notification') ||
      path.startsWith('/file-center'),
  },
];

const PROJECT_GROUPS = [
  {
    key: 'group-project-access',
    label: '项目接入',
    match: (path) => path.includes('/overview') || path.includes('/application'),
  },
];

const collectLeafMenus = (items = [], acc = []) => {
  for (const item of items) {
    if (item.children && item.children.length > 0) {
      collectLeafMenus(item.children, acc);
    } else if (item.routePath) {
      // 个人身份中心已有顶部独立入口，不在管理控制台侧栏重复展示
      if (item.routePath.startsWith('/account/settings')) {
        continue;
      }
      acc.push(item);
    }
  }
  return acc;
};

const toAntdLeafItem = (item, t) => {
  const route = lookupRouteByPath(item.routePath);
  return {
    key: item.id,
    label: t(item.name),
    icon: item.icon || route?.defaultIcon || <Square size={16} />,
  };
};

const buildGroupedMenuItems = (menuItems, domain, collapsed, t) => {
  const leaves = collectLeafMenus(menuItems);
  if (leaves.length === 0) return [];

  if (collapsed) {
    return leaves.map(item => toAntdLeafItem(item, t));
  }

  const groupDefs = domain === 'project' ? PROJECT_GROUPS : GLOBAL_GROUPS;
  const buckets = new Map();
  groupDefs.forEach(g => buckets.set(g.key, { label: g.label, items: [] }));
  const others = [];

  leaves.forEach(item => {
    const path = item.routePath || '';
    const matched = groupDefs.find(g => g.match(path));
    if (matched) {
      buckets.get(matched.key).items.push(toAntdLeafItem(item, t));
    } else {
      others.push(toAntdLeafItem(item, t));
    }
  });

  const result = [];
  groupDefs.forEach(g => {
    const bucket = buckets.get(g.key);
    if (bucket && bucket.items.length > 0) {
      result.push({
        type: 'group',
        key: g.key,
        label: t(bucket.label),
        children: bucket.items,
      });
    }
  });

  if (others.length > 0) {
    result.push({
      type: 'group',
      key: 'group-other',
      label: t(domain === 'project' ? '项目配置' : '其他功能'),
      children: others,
    });
  }

  return result;
};

const siderSelector = createSelector(
  state => state.user.userInfo?.settings?.appearance?.theme || 'light',
  state => state.layout.menus,
  state => state.layout.flattenMenuItems,
  state => state.layout.menuCollapsed,
  state => state.layout.activeKey,
  state => state.layout.openKeys,
  (themeValue, menus, flattenMenuItems, collapsed, activeKey, openKeys) => ({
    themeValue,
    menus,
    flattenMenuItems,
    collapsed,
    activeKey,
    openKeys,
  })
);

const Sider = () => {
  const { t } = useTranslation();
  const { themeValue, menus, flattenMenuItems, collapsed, activeKey, openKeys } = useSelector(
    siderSelector,
    shallowEqual
  );
  const { domain, domainId } = useDomain();
  const menuItems = menus?.[domain] || [];

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (location.pathname && location.pathname !== '/' && flattenMenuItems && flattenMenuItems.length > 0) {
      dispatch(setActiveKey({ path: location.pathname }));
    }
  }, [flattenMenuItems, location.pathname, dispatch]);

  const handleOpenChange = useCallback((keys) => {
    dispatch(setOpenKeys({ keys }));
  }, [dispatch]);

  const switchMenu = (e) => {
    const menuItem = flattenMenuItems.find(item => item.id === e.key);
    if (!menuItem) {
      return;
    }
    const path = menuItem.routePath.includes(':domainId')
      ? generatePath(menuItem.routePath, { domainId })
      : menuItem.routePath;
    navigate(path);
  };

  const items = useMemo(
    () => buildGroupedMenuItems(menuItems, domain, collapsed, t),
    [menuItems, domain, collapsed, t]
  );

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: 'calc(100vh - 56px)',
      }}
    >
      <WorkspaceSwitcher collapsed={collapsed} />
      <div
        className="hover-scrollbar atlas-console-sider-menu"
        style={{
          flex: 1,
          overflowY: 'auto',
          paddingBottom: 16,
        }}
      >
        <Menu
          style={{
            borderInlineEnd: 'none',
            background: 'transparent',
          }}
          theme={themeValue}
          inlineCollapsed={collapsed}
          selectedKeys={activeKey ? [activeKey] : []}
          openKeys={openKeys}
          onOpenChange={handleOpenChange}
          onClick={switchMenu}
          mode="inline"
          items={items}
        />
      </div>
    </div>
  );
};

export default Sider;
