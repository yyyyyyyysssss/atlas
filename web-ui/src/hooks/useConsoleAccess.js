import { useMemo } from 'react';
import { shallowEqual, useSelector } from 'react-redux';

const PERSONAL_ONLY_PATHS = new Set(['/workbench', '/account/settings', '/']);

const findFirstMenu = (items = [], predicate) => {
  for (const item of items) {
    if (item.routePath && !item.routePath.includes(':') && predicate(item)) {
      return item;
    }
    if (item.children?.length) {
      const found = findFirstMenu(item.children, predicate);
      if (found) return found;
    }
  }
  return null;
};

/**
 * 基于系统内置角色区分身份：
 * - super_admin：平台管理员，可访问管理控制台（包含全部系统与开发能力）
 * - developer：开发者，可访问开发者控制台（项目空间、应用与接入指引）
 * - 普通用户（两者均无）：仅使用个人身份中心，不显示控制台入口
 */
export const useConsoleAccess = () => {
  const roles = useSelector(state => state.auth.authInfo?.roles || [], shallowEqual);
  const globalMenus = useSelector(state => state.layout.menus?.global || [], shallowEqual);

  return useMemo(() => {
    const normalizedRoles = roles.map(r => String(r).toLowerCase());
    const isAdmin = normalizedRoles.includes('super_admin');
    const isDeveloper = normalizedRoles.includes('developer');

    const hasConsoleAccess = isAdmin || isDeveloper;
    const consoleType = isAdmin ? 'admin' : (isDeveloper ? 'developer' : 'none');

    let consoleEntryPath = '/workbench';
    if (isAdmin) {
      const firstAdminMenu = findFirstMenu(
        globalMenus,
        item => !PERSONAL_ONLY_PATHS.has(item.routePath)
      );
      consoleEntryPath = firstAdminMenu?.routePath || '/workbench';
    } else if (isDeveloper) {
      const projectMenu = findFirstMenu(
        globalMenus,
        item => item.routePath === '/project-workspace'
      );
      consoleEntryPath = projectMenu?.routePath || '/workbench';
    }

    return {
      isAdmin,
      isDeveloper,
      hasConsoleAccess,
      consoleType,
      consoleEntryPath,
    };
  }, [roles, globalMenus]);
};

export default useConsoleAccess;
