import React from 'react';
import { Card, Typography, Flex, Tag, theme } from 'antd';
import { ArrowUpRight, CheckCircle2, AppWindow } from 'lucide-react';
import atlasLogo from '/logo128_eclipse.svg';

const { Text } = Typography;

const MyApplicationsCard = () => {
  const { token } = theme.useToken();

  const applications = [
    {
      key: 'atlas',
      name: 'Atlas',
      category: '身份中心',
      description: '统一身份认证与账号管理，保障数字身份安全。',
      logo: atlasLogo,
      status: '当前平台',
      link: 'https://atlas.ys0921.sbs:4443',
    },
  ];

  const gotoApp = (app) => {
    window.open(app.link, '_blank', 'noopener,noreferrer');
  };

  return (
    <Card
      title={
        <Flex align="center" gap={8}>
          <AppWindow size={18} color={token.colorPrimary} />
          <Text strong>我的已授权应用 (SSO)</Text>
        </Flex>
      }
      style={{ border: `1px solid ${token.colorBorderSecondary}`, height: '100%' }}
    >
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
          gap: 16,
        }}
      >
        {applications.map((app) => (
          <div
            key={app.key}
            role="button"
            tabIndex={0}
            className="atlas-surface-card atlas-surface-card--interactive"
            onClick={() => gotoApp(app)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                gotoApp(app);
              }
            }}
            style={{
              padding: 18,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: 14,
              minHeight: 152,
            }}
          >
            <Flex vertical gap={12} style={{ minWidth: 0 }}>
              <Flex align="center" justify="space-between" gap={10}>
                <Flex align="center" gap={12} style={{ minWidth: 0, flex: 1 }}>
                  <Flex
                    align="center"
                    justify="center"
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: token.borderRadius,
                      background: token.colorFillAlter,
                      border: `1px solid ${token.colorBorderSecondary}`,
                      flexShrink: 0,
                      padding: 6,
                    }}
                  >
                    <img
                      src={app.logo}
                      alt={`${app.name} Logo`}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'contain',
                      }}
                    />
                  </Flex>
                  <Text strong style={{ fontSize: 15 }} ellipsis>
                    {app.name}
                  </Text>
                </Flex>
                <Tag
                  color="success"
                  bordered={false}
                  style={{ marginInlineEnd: 0, flexShrink: 0 }}
                >
                  {app.category}
                </Tag>
              </Flex>

              <Text
                type="secondary"
                style={{
                  fontSize: 13,
                  lineHeight: '20px',
                }}
              >
                {app.description}
              </Text>
            </Flex>

            <Flex
              align="center"
              justify="space-between"
              gap={8}
              style={{
                paddingTop: 12,
                borderTop: `1px solid ${token.colorBorderSecondary}`,
              }}
            >
              <Flex align="center" gap={6}>
                <CheckCircle2 size={14} color={token.colorSuccess} />
                <Text type="secondary" style={{ fontSize: 12 }}>
                  {app.status}
                </Text>
              </Flex>

              <Flex align="center" gap={4} style={{ color: token.colorPrimary }}>
                <Text strong style={{ fontSize: 12, color: token.colorPrimary }}>
                  一键进入
                </Text>
                <ArrowUpRight size={14} />
              </Flex>
            </Flex>
          </div>
        ))}
      </div>

      <Text
        type="secondary"
        style={{
          display: 'block',
          marginTop: 16,
          fontSize: 12,
          textAlign: 'center',
        }}
      >
        接入 Atlas 的业务应用将在此展示
      </Text>
    </Card>
  );
};

export default MyApplicationsCard;
