import { App, Button, Checkbox, Divider, Flex, Form, Input, Typography } from 'antd'
import { useRequest } from 'ahooks'
import { useTranslation } from 'react-i18next'
import { parseOidcExtraParams, saveIdentityProviderProtocol } from '../../services/IdentityProviderService'

const standardScopes = ['openid', 'profile', 'email', 'address', 'phone', 'offline_access']

const toFormValues = (provider, config) => {
    const returnedScopes = config.scope?.split(/[\s+]+/).filter(Boolean)
    return {
        clientName: config.clientName || provider,
        clientId: config.clientId || '',
        redirectUrl: config.redirectUrl || '',
        scopes: [...new Set(['openid', ...(returnedScopes?.length ? returnedScopes : ['profile', 'email'])])],
        extraParams: JSON.stringify(config.extraParams ?? {}, null, 2),
        clientSecret: config.clientSecret ?? '',
    }
}

const OidcProtocolForm = ({ provider, config, onSaved }) => {
    const { t } = useTranslation()
    const { message } = App.useApp()
    const [form] = Form.useForm()
    const values = toFormValues(provider, config)
    const scopeOptions = [...new Set([...standardScopes, ...values.scopes])]
        .map(scope => ({ label: scope, value: scope, disabled: scope === 'openid' }))

    const { run: save, loading: saving } = useRequest(saveIdentityProviderProtocol, {
        manual: true,
        onSuccess: updated => {
            form.setFieldsValue(toFormValues(provider, updated))
            onSaved(updated)
            message.success(t('操作成功'))
        },
        onError: () => {},
    })

    const formatExtraParams = () => {
        try {
            const formatted = JSON.stringify(parseOidcExtraParams(form.getFieldValue('extraParams')), null, 2)
            form.setFields([{ name: 'extraParams', value: formatted, errors: [] }])
        } catch {
            form.setFields([{ name: 'extraParams', errors: [t('扩展参数必须是有效的 JSON 对象')] }])
        }
    }

    return (
        <Form
            className="identity-provider-oidc-form"
            form={form}
            layout="vertical"
            initialValues={values}
            disabled={saving}
            onFinish={values => save(provider, 'oidc', {
                ...values,
                clientSecret: values.clientSecret === config.clientSecret ? undefined : values.clientSecret,
            })}
        >
            <Typography.Title level={5}>{t('客户端配置')}</Typography.Title>
            <div className="identity-provider-oidc-form__fields">
                <Form.Item name="clientName" label={t('客户端名称')} rules={[{ required: true, whitespace: true }]}>
                    <Input maxLength={128} />
                </Form.Item>
                <Form.Item label="Issuer URL" extra={t('Issuer 用于识别现有账号关联')}>
                    <Input value={config.issuerUrl ?? ''} readOnly aria-label="Issuer URL" />
                </Form.Item>
                <Form.Item
                    name="clientId"
                    label="Client ID"
                    className="identity-provider-oidc-form__full-row"
                    rules={[{ required: true, whitespace: true }]}
                >
                    <Input maxLength={512} />
                </Form.Item>
                <Form.Item name="redirectUrl" label={t('回调路径')} rules={[{ required: true, whitespace: true }]}>
                    <Input maxLength={512} />
                </Form.Item>
                <Form.Item
                    name="clientSecret"
                    label={t('客户端密钥')}
                    extra={t(config.clientSecret ? '留空保留当前密钥' : '未配置')}
                    rules={[{ whitespace: true }]}
                >
                    <Input.Password
                        maxLength={4096}
                        autoComplete="new-password"
                    />
                </Form.Item>
            </div>
            <Divider />
            <Typography.Title level={5}>{t('授权范围')}</Typography.Title>
            <Form.Item name="scopes" label="Scope">
                <Checkbox.Group options={scopeOptions} />
            </Form.Item>
            <Divider />
            <Flex align="baseline" justify="space-between" gap={12}>
                <Typography.Title level={5}>{t('扩展参数')}</Typography.Title>
                <Button size="small" onClick={formatExtraParams}>{t('格式化 JSON')}</Button>
            </Flex>
            <Form.Item
                name="extraParams"
                extra={t('OIDC 扩展参数格式说明')}
                rules={[{
                    validator: (_, value) => {
                        try {
                            parseOidcExtraParams(value)
                            return Promise.resolve()
                        } catch {
                            return Promise.reject(new Error(t('扩展参数必须是有效的 JSON 对象')))
                        }
                    },
                }]}
            >
                <Input.TextArea
                    aria-label={t('扩展参数')}
                    className="identity-provider-oidc-form__json"
                    rows={8}
                    maxLength={65536}
                    spellCheck={false}
                />
            </Form.Item>
            <Flex justify="end">
                <Button type="primary" htmlType="submit" loading={saving}>{t('保存')}</Button>
            </Flex>
        </Form>
    )
}

export default OidcProtocolForm
