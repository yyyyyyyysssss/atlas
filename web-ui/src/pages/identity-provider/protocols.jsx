import { Alert, Button, Empty, Grid, Skeleton, Tabs } from 'antd'
import { useRequest } from 'ahooks'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useParams } from 'react-router-dom'
import { fetchIdentityProviderProtocol } from '../../services/IdentityProviderService'
import OidcProtocolForm from './OidcProtocolForm'
import './index.css'

const IdentityProviderProtocols = () => {
    const { t } = useTranslation()
    const { provider } = useParams()
    const { md } = Grid.useBreakpoint()
    const [protocol, setProtocol] = useState('oidc')
    const { data, loading, error, refresh, mutate } = useRequest(
        () => fetchIdentityProviderProtocol(provider, protocol),
        { refreshDeps: [provider, protocol] }
    )

    return (
        <section className="identity-provider-protocol-page">
            <Tabs
                key={provider}
                className="identity-provider-protocol-page__tabs"
                tabPosition={md ? 'left' : 'top'}
                activeKey={protocol}
                onChange={setProtocol}
                items={[{
                    key: 'oidc',
                    label: 'OpenID Connect',
                    children: (
                        <div className="identity-provider-protocol-page__body">
                            {error ? (
                                <Alert
                                    type="error"
                                    showIcon
                                    message={t('加载协议配置失败')}
                                    action={<Button onClick={refresh}>{t('重试')}</Button>}
                                />
                            ) : loading ? (
                                <Skeleton active />
                            ) : data ? (
                                <OidcProtocolForm provider={provider} config={data} onSaved={mutate} />
                            ) : (
                                <Empty description={t('此身份源尚未配置 OIDC')} />
                            )}
                        </div>
                    ),
                }]}
            />
        </section>
    )
}

export default IdentityProviderProtocols
