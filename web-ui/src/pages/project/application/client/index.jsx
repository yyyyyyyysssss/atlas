import React from 'react';
import './index.css';
import { App, Avatar, Button, Flex, Skeleton, Tabs, Tag, Typography, theme } from 'antd';
import { ArrowLeft, Copy, FileKey, KeyRound, Layers, Ticket } from 'lucide-react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useRequest } from 'ahooks';
import { useDomain } from '../../../../router/DomainProvider';
import useFullParams from '../../../../hooks/useFullParams';
import { getApplicationDetail } from '../../../../services/ApplicationService';

const { Title, Text } = Typography;

const ProjectApplicationClient = () => {
  const { applicationId } = useFullParams();
  const { token } = theme.useToken();
  const { message } = App.useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const { domainId } = useDomain();

  const {
    data: application,
    loading,
  } = useRequest(
    () => getApplicationDetail(domainId, applicationId),
    {
      refreshDeps: [domainId, applicationId],
      ready: !!domainId && !!applicationId,
    }
  );

  const activeKey = location.pathname
    .split('/client/')[1]
    ?.split('/')[0] || 'oauth2';

  const handleCopyId = async () => {
    const idText = application?.applicationCode || application?.id || applicationId;
    if (!idText) return;
    await navigator.clipboard.writeText(String(idText));
    message.success('应用标识已复制');
  };

  return (
    <div style={{ maxWidth: 1280, width: '100%', margin: '0 auto' }}>
      <Flex vertical gap={20}>
        {/* 应用名片头部 */}
        <div
          className="atlas-surface-card"
          style={{
            padding: '20px 24px 0',
          }}
        >
          <Flex align="flex-start" justify="space-between" wrap="wrap" gap={16} style={{ marginBottom: 16 }}>
            <Flex align="center" gap={16} style={{ minWidth: 0 }}>
              <Avatar
                size={48}
                shape="square"
                src={application?.logo}
                icon={!application?.logo && <Layers size={22} />}
                style={{
                  borderRadius: token.borderRadiusLG,
                  background: token.controlItemBgActive,
                  color: token.colorPrimary,
                  border: `1px solid ${token.colorBorderSecondary}`,
                  flexShrink: 0,
                }}
              />
              <Flex vertical gap={6} style={{ minWidth: 0 }}>
                {loading && !application ? (
                  <Skeleton.Input active size="small" style={{ width: 200 }} />
                ) : (
                  <Flex align="center" gap={10} wrap="wrap">
                    <Title level={4} style={{ margin: 0, fontWeight: 600 }}>
                      {application?.applicationName || application?.name || '应用客户端配置'}
                    </Title>
                    {application?.status && (
                      <Tag
                        color={application.status === 'active' || application.status === 'ENABLED' ? 'success' : 'default'}
                        bordered={false}
                        style={{ marginInlineEnd: 0 }}
                      >
                        {application.status === 'active' || application.status === 'ENABLED' ? '已启用' : application.status}
                      </Tag>
                    )}
                  </Flex>
                )}

                <Flex align="center" gap={8} wrap="wrap">
                  <Tag bordered={false} style={{ marginInlineEnd: 0, background: token.controlItemBgActive, color: token.colorPrimary }}>
                    OAuth 2.1 / OIDC
                  </Tag>
                  <Tag bordered={false} style={{ marginInlineEnd: 0 }}>
                    SAML 2.0
                  </Tag>
                  <Tag bordered={false} style={{ marginInlineEnd: 0 }}>
                    CAS
                  </Tag>
                  <button
                    type="button"
                    onClick={handleCopyId}
                    className="atlas-mono"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '1px 8px',
                      borderRadius: token.borderRadiusSM,
                      border: `1px solid ${token.colorBorderSecondary}`,
                      background: token.colorFillAlter,
                      color: token.colorTextSecondary,
                      fontSize: 12,
                      cursor: 'pointer',
                    }}
                  >
                    <span>App ID: {application?.applicationCode || applicationId}</span>
                    <Copy size={12} />
                  </button>
                </Flex>
              </Flex>
            </Flex>

            <Button
              type="text"
              icon={<ArrowLeft size={15} />}
              onClick={() => navigate(`/project/${domainId}/application`)}
              style={{ display: 'inline-flex', alignItems: 'center', color: token.colorTextSecondary }}
            >
              返回应用列表
            </Button>
          </Flex>

          <Tabs
            activeKey={activeKey}
            onChange={(key) => navigate(`/project/${domainId}/application/${applicationId}/client/${key}`)}
            tabBarStyle={{ marginBottom: 0 }}
            items={[
              {
                key: 'oauth2',
                label: (
                  <Flex align="center" gap={8}>
                    <KeyRound size={15} />
                    <span>OAuth2 / OIDC 客户端</span>
                  </Flex>
                ),
              },
              {
                key: 'saml2',
                label: (
                  <Flex align="center" gap={8}>
                    <FileKey size={15} />
                    <span>SAML 2.0 客户端</span>
                  </Flex>
                ),
              },
              {
                key: 'cas',
                label: (
                  <Flex align="center" gap={8}>
                    <Ticket size={15} />
                    <span>CAS 客户端</span>
                  </Flex>
                ),
              },
            ]}
          />
        </div>

        {/* 协议客户端内容区 */}
        <div
          className="atlas-surface-card"
          style={{
            padding: 20,
            minHeight: 460,
          }}
        >
          <Outlet context={{ application, loading }} />
        </div>
      </Flex>
    </div>
  );
};

export default ProjectApplicationClient;
