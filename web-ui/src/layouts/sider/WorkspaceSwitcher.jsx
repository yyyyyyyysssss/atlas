import React, { useMemo } from 'react';
import { Dropdown, Flex, Tooltip, Typography, theme } from 'antd';
import { Boxes, Check, ChevronsUpDown, Globe, Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useRequest } from 'ahooks';
import { useTranslation } from 'react-i18next';
import { useDomain } from '../../router/DomainProvider';
import { getProjectPage } from '../../services/ProjectSpaceService';
import { useHasPermission } from '../../components/HasPermission';
import { useConsoleAccess } from '../../hooks/useConsoleAccess';

const { Text } = Typography;

const WorkspaceSwitcher = ({ collapsed }) => {
  const { token } = theme.useToken();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { domain, domainId } = useDomain();
  const { isAdmin } = useConsoleAccess();
  const canAccessProjects = useHasPermission('project:workspace');

  const { data: projectPage } = useRequest(
    () => getProjectPage(1, 50, 'active'),
    {
      ready: canAccessProjects,
      refreshDeps: [canAccessProjects],
    }
  );

  const projects = projectPage?.list || [];

  const currentProject = useMemo(() => {
    if (domain !== 'project' || !domainId) return null;
    return projects.find(p => String(p.projectCode) === String(domainId) || String(p.id) === String(domainId)) || null;
  }, [domain, domainId, projects]);

  const isProjectDomain = domain === 'project';
  const globalTitle = isAdmin ? t('平台全局') : t('开发者工作台');
  const globalSubtitle = isAdmin ? 'Global Domain' : 'Developer Space';
  const title = isProjectDomain
    ? (currentProject?.projectName || domainId || t('项目空间'))
    : globalTitle;
  const subtitle = isProjectDomain
    ? (currentProject?.projectCode || domainId || 'Project Domain')
    : globalSubtitle;

  const menuItems = useMemo(() => {
    const items = [
      {
        key: 'group-global',
        type: 'group',
        label: t('平台域'),
        children: [
          {
            key: 'global',
            label: (
              <Flex align="center" justify="space-between" gap={12} style={{ minWidth: 188 }}>
                <Flex align="center" gap={10}>
                  <Flex
                    align="center"
                    justify="center"
                    style={{
                      width: 26,
                      height: 26,
                      borderRadius: token.borderRadiusSM,
                      background: token.controlItemBgActive,
                      color: token.colorPrimary,
                      flexShrink: 0,
                    }}
                  >
                    <Globe size={14} />
                  </Flex>
                  <Flex vertical gap={0}>
                    <Text strong style={{ fontSize: 13, lineHeight: '18px' }}>{globalTitle}</Text>
                    <Text type="secondary" style={{ fontSize: 11, lineHeight: '14px' }}>{globalSubtitle}</Text>
                  </Flex>
                </Flex>
                {!isProjectDomain && <Check size={14} color={token.colorPrimary} />}
              </Flex>
            ),
            onClick: () => navigate('/workbench'),
          },
        ],
      },
    ];

    if (canAccessProjects) {
      items.push({ type: 'divider' });
      items.push({
        key: 'group-projects',
        type: 'group',
        label: t('项目空间'),
        children: projects.length > 0
          ? projects.map(project => {
              const isSelected = isProjectDomain && String(project.projectCode) === String(domainId);
              return {
                key: `project-${project.projectCode}`,
                label: (
                  <Flex align="center" justify="space-between" gap={12} style={{ minWidth: 188 }}>
                    <Flex align="center" gap={10} style={{ minWidth: 0 }}>
                      <Flex
                        align="center"
                        justify="center"
                        style={{
                          width: 26,
                          height: 26,
                          borderRadius: token.borderRadiusSM,
                          background: isSelected ? token.controlItemBgActive : token.colorFillAlter,
                          color: isSelected ? token.colorPrimary : token.colorTextSecondary,
                          border: `1px solid ${token.colorBorderSecondary}`,
                          flexShrink: 0,
                        }}
                      >
                        <Boxes size={14} />
                      </Flex>
                      <Flex vertical gap={0} style={{ minWidth: 0 }}>
                        <Text strong ellipsis style={{ fontSize: 13, lineHeight: '18px', maxWidth: 136 }}>
                          {project.projectName}
                        </Text>
                        <Text
                          type="secondary"
                          ellipsis
                          className="atlas-mono"
                          style={{ fontSize: 11, lineHeight: '14px', maxWidth: 136 }}
                        >
                          {project.projectCode}
                        </Text>
                      </Flex>
                    </Flex>
                    {isSelected && <Check size={14} color={token.colorPrimary} />}
                  </Flex>
                ),
                onClick: () => navigate(`/project/${project.projectCode}`),
              };
            })
          : [
              {
                key: 'empty-projects',
                disabled: true,
                label: <Text type="secondary" style={{ fontSize: 12 }}>{t('暂无活跃项目')}</Text>,
              },
            ],
      });

      items.push({ type: 'divider' });
      items.push({
        key: 'create-project',
        label: (
          <Flex align="center" gap={8} style={{ color: token.colorPrimary }}>
            <Plus size={14} />
            <span style={{ fontSize: 13, fontWeight: 500 }}>{t('新建项目空间')}</span>
          </Flex>
        ),
        onClick: () => navigate('/project-workspace/create'),
      });
    }

    return items;
  }, [canAccessProjects, domainId, isProjectDomain, navigate, projects, t, token]);

  const triggerContent = collapsed ? (
    <Tooltip title={`${title} (${subtitle})`} placement="right">
      <Flex
        align="center"
        justify="center"
        className="atlas-workspace-trigger"
        style={{
          width: 40,
          height: 40,
          margin: '4px auto 12px',
          borderRadius: token.borderRadius,
          border: `1px solid ${token.colorBorderSecondary}`,
          background: token.colorBgContainer,
          color: token.colorPrimary,
          cursor: 'pointer',
        }}
      >
        {isProjectDomain ? <Boxes size={18} /> : <Globe size={18} />}
      </Flex>
    </Tooltip>
  ) : (
    <Flex
      align="center"
      justify="space-between"
      gap={10}
      className="atlas-workspace-trigger"
      style={{
        margin: '4px 12px 14px',
        padding: '8px 10px',
        borderRadius: token.borderRadius,
        border: `1px solid ${token.colorBorderSecondary}`,
        background: token.colorBgContainer,
        cursor: 'pointer',
      }}
    >
      <Flex align="center" gap={10} style={{ minWidth: 0, flex: 1 }}>
        <Flex
          align="center"
          justify="center"
          style={{
            width: 30,
            height: 30,
            borderRadius: token.borderRadiusSM,
            background: token.controlItemBgActive,
            color: token.colorPrimary,
            flexShrink: 0,
          }}
        >
          {isProjectDomain ? <Boxes size={16} /> : <Globe size={16} />}
        </Flex>
        <Flex vertical gap={0} style={{ minWidth: 0, flex: 1 }}>
          <Text strong ellipsis style={{ fontSize: 13, lineHeight: '18px' }}>
            {title}
          </Text>
          <Text
            type="secondary"
            ellipsis
            className="atlas-mono"
            style={{ fontSize: 11, lineHeight: '14px' }}
          >
            {subtitle}
          </Text>
        </Flex>
      </Flex>
      <ChevronsUpDown size={14} style={{ color: token.colorTextTertiary, flexShrink: 0 }} />
    </Flex>
  );

  return (
    <Dropdown
      menu={{ items: menuItems }}
      trigger={['click']}
      placement={collapsed ? 'rightTop' : 'bottomLeft'}
    >
      <div>{triggerContent}</div>
    </Dropdown>
  );
};

export default WorkspaceSwitcher;
