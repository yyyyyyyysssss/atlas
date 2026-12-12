import { apiRequestWrapper } from './ApiRequestWrapper'
import httpWrapper from './AxiosWrapper'

const baseUrl = '/api/auth/identity-providers'

export const fetchIdentityProviders = () =>
    apiRequestWrapper(() => httpWrapper.get(baseUrl))

const protocolUrl = (provider, protocol) =>
    `${baseUrl}/${encodeURIComponent(provider)}/protocols/${encodeURIComponent(protocol)}`

export const fetchIdentityProviderProtocol = (provider, protocol) =>
    apiRequestWrapper(() => httpWrapper.get(protocolUrl(provider, protocol)))

export const parseOidcExtraParams = (value) => {
    const params = JSON.parse(value)
    if (!params || typeof params !== 'object' || Array.isArray(params)) {
        throw new Error('Expected a JSON object')
    }
    return params
}

const assembleOidcSettings = ({ clientName, clientId, redirectUrl, scopes, extraParams, clientSecret }) =>
    ({
        clientName: clientName.trim(),
        clientId: clientId.trim(),
        redirectUrl: redirectUrl.trim(),
        scopes: [...new Set(['openid', ...scopes])],
        extraParams: parseOidcExtraParams(extraParams),
        ...(clientSecret ? { clientSecret } : {}),
    })

export const saveIdentityProviderProtocol = (provider, protocol, settings) => {
    const body = protocol.toLowerCase() === 'oidc' ? assembleOidcSettings(settings) : settings
    return apiRequestWrapper(() => httpWrapper.patch(protocolUrl(provider, protocol), body))
}

export const updateIdentityProvider = (provider, body) =>
    apiRequestWrapper(() => httpWrapper.patch(`${baseUrl}/${encodeURIComponent(provider)}`, body))
