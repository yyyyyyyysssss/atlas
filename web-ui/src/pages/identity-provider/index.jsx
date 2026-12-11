import { useState } from 'react'
import { Alert, App, Button, Card, Empty, Flex, Input, Skeleton, Switch, Tooltip, Typography, theme } from 'antd'
import { ArrowRightOutlined, CalendarOutlined, CheckOutlined, CloseOutlined, CloudOutlined, EditOutlined, GithubOutlined, GoogleOutlined, SafetyCertificateOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import { useRequest } from 'ahooks'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { AtlasLogo } from '../../components/icons'
import { fetchIdentityProviders, updateIdentityProvider } from '../../services/IdentityProviderService'
import './index.css'

const providerBrands = {
    github: { name: 'GitHub', icon: GithubOutlined },
    google: { name: 'Google', icon: GoogleOutlined },
    atlas: { name: 'Atlas', icon: AtlasLogo },
}

const getProviderBrand = (provider) =>
    providerBrands[provider.toLowerCase()] ?? { name: provider, icon: SafetyCertificateOutlined }

const IdentityProviderCard = ({ item, onUpdated }) => {
    const { t } = useTranslation()
    const { token } = theme.useToken()
    const { message } = App.useApp()
    const navigate = useNavigate()
    const [draftName, setDraftName] = useState(null)
    const { name: brandName, icon: Icon } = getProviderBrand(item.provider)
    const name = item.name || brandName
    const modified = item.updateTime ? dayjs(item.updateTime) : null
    const { run: save, loading: saving, params } = useRequest(updateIdentityProvider, {
        manual: true,
        onSuccess: (updated, [, changes]) => {
            onUpdated(updated)
            if (changes.name !== undefined) {
                setDraftName(null)
            }
            message.success(t('操作成功'))
        },
        onError: () => {
            // 请求封装展示错误，卡片保留上次保存的状态和待编辑的名称。
        },
    })
    const savingFields = saving ? params[1] : {}

    const saveName = (event) => {
        event.preventDefault()
        if (!saving && draftName.trim()) {
            save(item.provider, { name: draftName.trim() })
        }
    }

    return (
        <Card className="identity-provider-card" styles={{ body: { padding: 0 } }}>
            <Flex vertical gap={20} className="identity-provider-card__body">
                <Flex align="center" justify="space-between" gap={12}>
                    <span
                        className="identity-provider-card__logo"
                        style={{
                            background: token.colorFillAlter,
                            color: token.colorText,
                            border: `1px solid ${token.colorBorderSecondary}`,
                            borderRadius: token.borderRadiusLG,
                        }}
                        aria-hidden="true"
                    >
                        <Icon style={{ fontSize: 24, width: 24, height: 24 }} />
                    </span>
                    <Flex align="center" gap={8}>
                        <Typography.Text type={item.enabled ? undefined : 'secondary'}>
                            {t(item.enabled ? '已启用' : '已停用')}
                        </Typography.Text>
                        <Switch
                            aria-label={`${name} · ${t('启用状态')}`}
                            checked={item.enabled}
                            loading={savingFields.enabled !== undefined}
                            disabled={saving}
                            onChange={enabled => save(item.provider, { enabled })}
                        />
                    </Flex>
                </Flex>
                <div className="identity-provider-card__heading">
                    {draftName === null ? (
                        <Flex align="center" gap={4}>
                            <Typography.Title level={4} ellipsis={{ tooltip: name }} style={{ margin: 0 }}>
                                {name}
                            </Typography.Title>
                            <Tooltip title={t('编辑名称')}>
                                <Button
                                    type="text"
                                    size="small"
                                    icon={<EditOutlined />}
                                    style={{ color: token.colorTextSecondary, flexShrink: 0 }}
                                    aria-label={`${t('编辑名称')} · ${name}`}
                                    disabled={saving}
                                    onClick={() => setDraftName(name)}
                                />
                            </Tooltip>
                        </Flex>
                    ) : (
                        <form className="identity-provider-card__name-form" onSubmit={saveName}>
                            <Input
                                autoFocus
                                size="small"
                                maxLength={64}
                                value={draftName}
                                disabled={saving}
                                aria-label={t('显示名称')}
                                onChange={event => setDraftName(event.target.value)}
                                onKeyDown={event => {
                                    if (event.key === 'Escape' && !saving) {
                                        setDraftName(null)
                                    }
                                }}
                            />
                            <Tooltip title={t('保存')}>
                                <Button
                                    htmlType="submit"
                                    size="small"
                                    type="text"
                                    icon={<CheckOutlined />}
                                    style={{ color: token.colorPrimary }}
                                    aria-label={t('保存')}
                                    disabled={saving || !draftName.trim()}
                                    loading={savingFields.name !== undefined}
                                />
                            </Tooltip>
                            <Tooltip title={t('取消')}>
                                <Button
                                    size="small"
                                    type="text"
                                    icon={<CloseOutlined />}
                                    aria-label={t('取消')}
                                    disabled={saving}
                                    onClick={() => setDraftName(null)}
                                />
                            </Tooltip>
                        </form>
                    )}
                    <Typography.Text type="secondary">{item.provider}</Typography.Text>
                </div>
                <Flex
                    vertical
                    gap={10}
                    className="identity-provider-card__details"
                    style={{ background: token.colorFillAlter, borderRadius: token.borderRadiusLG }}
                >
                    <Flex align="center" justify="space-between" gap={12}>
                        <Typography.Text type="secondary">
                            <CalendarOutlined aria-hidden="true" /> {t('最后修改')}
                        </Typography.Text>
                        <Typography.Text>
                            {modified?.isValid() ? (
                                <time dateTime={item.updateTime}>{modified.format('YYYY-MM-DD HH:mm:ss')}</time>
                            ) : '—'}
                        </Typography.Text>
                    </Flex>
                    <Flex align="center" justify="space-between" gap={12}>
                        <Typography.Text type="secondary">
                            <CloudOutlined aria-hidden="true" /> {t('网络代理')}
                        </Typography.Text>
                        <Switch
                            size="small"
                            aria-label={`${t('网络代理')} · ${name}`}
                            checked={item.useProxy}
                            loading={savingFields.useProxy !== undefined}
                            disabled={saving}
                            onChange={useProxy => save(item.provider, { useProxy })}
                        />
                    </Flex>
                </Flex>
            </Flex>
            <Flex justify="end" className="identity-provider-card__footer"
                style={{ borderTop: `1px solid ${token.colorBorderSecondary}` }}
            >
                <Button
                    type="link"
                    icon={<ArrowRightOutlined />}
                    iconPosition="end"
                    aria-label={`${t('协议配置')} · ${name}`}
                    onClick={() => navigate(`/identity-provider/${encodeURIComponent(item.provider)}/protocols`)}
                >
                    {t('协议配置')}
                </Button>
            </Flex>
        </Card>
    )
}

const IdentityProvider = () => {
    const { t } = useTranslation()
    const { data = [], loading, error, refresh, mutate } = useRequest(fetchIdentityProviders)

    const updateCard = (updated) => {
        mutate(current => current.map(item => item.provider === updated.provider ? updated : item))
    }

    return (
        <section className="identity-provider-page" aria-labelledby="identity-provider-title">
            {error ? (
                <Alert
                    showIcon
                    type="error"
                    message={t('加载身份源配置失败')}
                    action={<Button onClick={refresh}>{t('重试')}</Button>}
                />
            ) : loading ? (
                <div className="identity-provider-grid" aria-busy="true">
                    {[0, 1, 2].map(key => (
                        <Card key={key}>
                            <Skeleton active avatar paragraph={{ rows: 4 }} />
                        </Card>
                    ))}
                </div>
            ) : data.length ? (
                <div className="identity-provider-grid">
                    {data.map(item => (
                        <IdentityProviderCard
                            key={item.provider}
                            item={item}
                            onUpdated={updateCard}
                        />
                    ))}
                </div>
            ) : (
                <Card><Empty description={t('暂无已配置的身份源')} /></Card>
            )}
        </section>
    )
}

export default IdentityProvider
