import React from 'react';
import { Card, Typography, Flex, Button, theme, Row, Col, Tag } from 'antd';
import {
    ShieldCheck,
    ExternalLink,
    ArrowRight,
    KeyRound,
    UserCheck,
    Building2,
    Ticket,
    CheckCircle2
} from 'lucide-react';
import { useTranslation } from 'react-i18next';

const docsBase = 'https://atlas-docs.ys0921.top:4443/docs';

const { Text } = Typography;

const IntegrationGuideCard = () => {
    const { token } = theme.useToken();
    const { t } = useTranslation();

    const docsList = [
        {
            key: 'oauth2',
            title: t('OAuth 授权'),
            tag: 'OAuth 2.0',
            tagColor: 'blue',
            icon: <KeyRound size={20} color={token.colorPrimary} />,
            description: t('注册应用并获取 API 访问权限，或将 Atlas 接入上游授权服务器。'),
            features: [t('授权码与 PKCE'), t('设备码与扫码授权'), t('权限范围与令牌')],
            link: `${docsBase}/oauth2`,
        },
        {
            key: 'oidc',
            title: t('OIDC 身份认证'),
            tag: 'OIDC',
            tagColor: 'purple',
            icon: <UserCheck size={20} color={token.colorPurple || token.colorPrimary} />,
            description: t('配置 Atlas 作为身份提供方或依赖方，验证登录用户身份。'),
            features: [t('服务发现'), t('ID Token 签名校验'), t('读取用户信息')],
            link: `${docsBase}/oauth2/oidc`,
        },
        {
            key: 'saml2',
            title: t('SAML 单点登录'),
            tag: 'SAML 2.0',
            tagColor: 'orange',
            icon: <Building2 size={20} color={token.colorWarning || token.colorPrimary} />,
            description: t('配置 Atlas 作为 IdP 或 SP，与企业系统交换签名断言。'),
            features: [t('实体标识与 ACS'), t('签名证书'), t('断言与属性映射')],
            link: `${docsBase}/saml2`,
        },
        {
            key: 'cas',
            title: t('CAS 单点登录'),
            tag: 'CAS',
            tagColor: 'green',
            icon: <Ticket size={20} color={token.colorSuccess || token.colorPrimary} />,
            description: t('将业务系统接入 Atlas CAS 服务，或通过上游 CAS 登录 Atlas。'),
            features: [t('注册服务地址'), t('签发和校验服务票据'), t('回调与账号映射')],
            link: `${docsBase}/cas`,
        },
    ];

    return (
        <Card
            title={
                <Flex align="center" gap={8}>
                    <ShieldCheck size={18} color={token.colorPrimary} />
                    <Text strong>{t('接入指引')}</Text>
                </Flex>
            }
            extra={
                <Button
                    type="link"
                    size="small"
                    href={`${docsBase}/start`}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ padding: 0 }}
                >
                    {t('完整文档中心')} <ExternalLink size={12} />
                </Button>
            }
            style={{ border: `1px solid ${token.colorBorderSecondary}` }}
        >
            <Flex vertical gap={16}>
                <Row gutter={[16, 16]}>
                    {docsList.map((doc) => (
                        <Col xs={24} md={12} key={doc.key}>
                            <a
                                href={doc.link}
                                target="_blank"
                                rel="noopener noreferrer"
                                style={{
                                    padding: '16px',
                                    borderRadius: token.borderRadiusLG,
                                    border: `1px solid ${token.colorBorderSecondary}`,
                                    backgroundColor: token.colorBgContainer,
                                    cursor: 'pointer',
                                    transition: 'all 0.2s ease',
                                    height: '100%',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    justifyContent: 'space-between',
                                }}
                                className="hover-card-item"
                            >
                                <Flex vertical gap={12}>
                                    {/* 卡片头部 */}
                                    <Flex justify="space-between" align="center">
                                        <Flex align="center" gap={10}>
                                            <div
                                                style={{
                                                    padding: 8,
                                                    borderRadius: token.borderRadius,
                                                    backgroundColor: token.colorFillQuaternary,
                                                    display: 'flex',
                                                }}
                                            >
                                                {doc.icon}
                                            </div>
                                            <Text strong style={{ fontSize: 14 }}>
                                                {doc.title}
                                            </Text>
                                        </Flex>
                                        <Tag color={doc.tagColor} bordered={false}>
                                            {doc.tag}
                                        </Tag>
                                    </Flex>

                                    {/* 描述文字 */}
                                    <Text type="secondary" style={{ fontSize: 12, lineHeight: 1.5 }}>
                                        {doc.description}
                                    </Text>

                                    {/* 特性列表 */}
                                    <Flex vertical gap={6} style={{ marginTop: 4 }}>
                                        {doc.features.map((item, idx) => (
                                            <Flex align="center" gap={6} key={idx}>
                                                <CheckCircle2 size={13} color={token.colorSuccess} style={{ flexShrink: 0 }} />
                                                <Text type="secondary" style={{ fontSize: 12 }}>
                                                    {item}
                                                </Text>
                                            </Flex>
                                        ))}
                                    </Flex>
                                </Flex>

                                {/* 卡片底部跳转提示 */}
                                <Flex align="center" justify="flex-end" gap={4} style={{ marginTop: 16 }}>
                                    <Text strong style={{ fontSize: 12, color: token.colorPrimary }}>
                                        {t('阅读接入文档')}
                                    </Text>
                                    <ArrowRight size={14} color={token.colorPrimary} />
                                </Flex>
                            </a>
                        </Col>
                    ))}
                </Row>
            </Flex>
        </Card>
    );
};

export default IntegrationGuideCard;
