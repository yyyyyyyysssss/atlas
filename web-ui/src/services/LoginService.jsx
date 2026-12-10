import { apiRequestWrapper } from "./ApiRequestWrapper"
import httpWrapper from "./AxiosWrapper"
import { requestCertificateChallenge } from "./CertificateService"
import { generateChallenge, generateVerifier } from "../utils/pkce"
import Cookies from 'js-cookie'


// 验证码登录
export const captchaLogin = async (req) => {

    return apiRequestWrapper(() => httpWrapper.post('/api/auth/login/captcha', req))
}

// 账号密码登录
export const passwordLogin = async (req) => {

    return apiRequestWrapper(() => httpWrapper.post('/api/auth/login/password', req))
}

// 免密登录
export const ottLogin = async (req) => {

    return apiRequestWrapper(() => httpWrapper.post('/api/auth/login/ott', req))
}

// 通行密钥登录
export const webauthnLogin = async (webauthnId, req) => {

    return apiRequestWrapper(() => httpWrapper.post('/api/auth/login/webauthn', req, {
        headers: {
            'X-Webauthn-Id': webauthnId
        }
    }))
}

// web3钱包登录
export const web3WalletLogin = async (req) => {

    return apiRequestWrapper(() => httpWrapper.post('/api/auth/login/web3', req))
}

export const certificateLogin = async (clientType, signal) => {
    if (!window.crypto?.subtle) {
        throw new Error('CERTIFICATE_CONNECTION_FAILED')
    }
    const codeVerifier = generateVerifier()
    const codeChallenge = await generateChallenge(codeVerifier)
    const { challenge } = await requestCertificateChallenge({
        purpose: 'LOGIN',
        codeChallenge,
        signal,
    })
    signal?.throwIfAborted()
    return apiRequestWrapper(() => httpWrapper.post('/api/auth/login/certificate', { clientType, challenge, codeVerifier }))
}

// 手势登录
export const gestureLogin = async (req) => {

    return apiRequestWrapper(() => httpWrapper.post('/api/auth/login/gesture', req))
}

export const sendOttLink = async (username, targetUrl = '') => {

    return apiRequestWrapper(() => httpWrapper.post('/api/auth/ott/generate', null, {
        params: {
            username: username,
            targetUrl: targetUrl
        }
    }))
}


export const mfaLogin = async (req) => {

    return apiRequestWrapper(() => httpWrapper.post('/api/auth/login/mfa', req))
}

// 登出
export const logout = () => {

    return apiRequestWrapper(() => httpWrapper.post('/api/auth/logout', null))
}

//发送登录邮箱验证码
export const sendEmailVerificationCode = (email) => {

    return apiRequestWrapper(() =>
        httpWrapper.post('/api/auth/code/email/login', {
            email: email
        })
    )
}

// 发送验证码
export const sendCaptcha = (req) => {

    return apiRequestWrapper(() =>
        httpWrapper.post('/api/auth/captcha/send', req)
    )
}

// 校验验证码
export const verifyCaptcha = (req) => {

    return apiRequestWrapper(() =>
        httpWrapper.post('/api/auth/captcha/verify', req)
    )
}

// 验证token是否有效
export const tokenValid = (token, tokenType = 'ACCESS_TOKEN') => {

    return apiRequestWrapper(() =>
        httpWrapper.get('/api/auth/open/tokenValid', {
            params: {
                token: token,
                tokenType: tokenType
            }
        })
    )
}

export const restoreThirdPartyCallback = (clientName, protocol, ticket) => {

    return apiRequestWrapper(() =>
        httpWrapper.get(`/api/auth/thirdParty/${protocol}/callback/${clientName}/ticket`, {
            params: {
                ticket: ticket,
            }
        })
    )
}
