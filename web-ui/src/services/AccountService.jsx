
import { apiRequestWrapper } from "./ApiRequestWrapper"
import httpWrapper from "./AxiosWrapper"
import { requestCertificateChallenge } from "./CertificateService"



export const changeUsername = async (req) => {

    return apiRequestWrapper(() => httpWrapper.put('/api/auth/account/username', req))
}

export const fetchAccountSecurity = async () => {

    return apiRequestWrapper(() => httpWrapper.get('/api/auth/account/security'))
}

export const initPassword = async (req) => {

    return apiRequestWrapper(() => httpWrapper.put('/api/auth/account/password/init', req))
}

export const changePassword = async (req) => {

    return apiRequestWrapper(() => httpWrapper.put('/api/auth/account/password', req))
}

export const verifyPassword = async (req) => {

    return apiRequestWrapper(() => httpWrapper.post('/api/auth/account/password/verify', req))
}

export const initEmail = async (req) => {

    return apiRequestWrapper(() => httpWrapper.put('/api/auth/account/email/init', req))
}

export const changeEmail = async (req) => {

    return apiRequestWrapper(() => httpWrapper.put('/api/auth/account/email', req))
}

export const verifyCaptcha = async (req) => {

    return apiRequestWrapper(() => httpWrapper.post('/api/auth/account/captcha/verify', req))
}

export const webauthnRegisterOptions = async () => {

    return apiRequestWrapper(() => httpWrapper.post('/api/auth/webauthn/register/options'), { raw: true })
}

export const webauthnRegister = async (webauthnId, req) => {

    return apiRequestWrapper(() => httpWrapper.post('/api/auth/account/webauthn/register', req, {
        headers: {
            'X-Webauthn-Id': webauthnId
        }
    }), { raw: true })
}

export const webauthnAuthenticateOptions = async () => {

    return apiRequestWrapper(() => httpWrapper.post('/api/auth/webauthn/authenticate/options'), { raw: true })
}

export const verifyWebauthn = async (webauthnId, req, securityScene) => {

    return apiRequestWrapper(() => httpWrapper.post(
        `/api/auth/account/webauthn/verify?securityScene=${securityScene}`,
        req,
        {
            headers: {
                'X-Webauthn-Id': webauthnId
            }
        }
    ))
}

export const unbindWebauthn = async (req) => {

    return apiRequestWrapper(() => httpWrapper.delete('/api/auth/account/webauthn/unbind', { data: req }))
}

export const bindCertificate = async (file, ticket, label) => {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('ticket', ticket)
    formData.append('label', label)
    return apiRequestWrapper(() => httpWrapper.post('/api/auth/account/certificate/csr', formData, {
        responseType: 'blob',
        headers: {
            'Content-Type': 'multipart/form-data',
        },
    }), { raw: true })
}

export const bindCertificateGenerate = async (password, ticket, label) => {
    const req = {
        password: password,
        ticket: ticket,
        label: label
    }
    return apiRequestWrapper(() => httpWrapper.post('/api/auth/account/certificate/generate', req, {
        responseType: 'blob',
    }), { raw: true })
}

export const unbindCertificate = async (req) => {

    return apiRequestWrapper(() => httpWrapper.delete('/api/auth/account/certificate', { data: req }))
}

export const verifyCertificate = async () => {
    const { challenge } = await requestCertificateChallenge({ purpose: 'ACCOUNT_VERIFY' })

    let verification
    try {
        verification = await apiRequestWrapper(
            () => httpWrapper.post('/api/auth/account/certificate/verify', { challenge })
        )
    } catch {
        return
    }
    if (!verification?.verified || !verification.ticket) {
        throw new Error('CERTIFICATE_VERIFICATION_FAILED')
    }
    return verification
}

export const initTotp = async (req) => {

    return apiRequestWrapper(() => httpWrapper.post('/api/auth/account/totp', req))
}

export const activateTotp = async (req) => {

    return apiRequestWrapper(() => httpWrapper.put('/api/auth/account/totp', req))
}

export const unbindTotp = async (req) => {

    return apiRequestWrapper(() => httpWrapper.delete('/api/auth/account/totp', { data: req }))
}

export const verifyTotp = async (req) => {

    return apiRequestWrapper(() => httpWrapper.post('/api/auth/account/totp/verify', req))
}

export const refreshBackupCode = async (req) => {

    return apiRequestWrapper(() => httpWrapper.post('/api/auth/account/backupCode/refresh', req))
}


export const bindGesture = async (req) => {

    return apiRequestWrapper(() => httpWrapper.post('/api/auth/account/gesture', req))
}

export const unbindGesture = async (req) => {

    return apiRequestWrapper(() => httpWrapper.delete('/api/auth/account/gesture', { data: req }))
}

export const verifyGesture = async (req) => {

    return apiRequestWrapper(() => httpWrapper.post('/api/auth/account/gesture/verify', req))
}


export const web3RegisterOptions = async (req) => {

    return apiRequestWrapper(() => httpWrapper.post('/api/auth/web3/wallet/register/options', req))
}

export const web3Bind = async (req) => {

    return apiRequestWrapper(() => httpWrapper.post('/api/auth/account/web3/wallet', req))
}

export const web3Unbind = async (req) => {

    return apiRequestWrapper(() => httpWrapper.delete('/api/auth/account/web3/wallet', { data: req }))
}


export const verifyWeb3Wallet = async (req) => {

    return apiRequestWrapper(() => httpWrapper.post('/api/auth/account/web3/wallet/verify', req))
}


export const bindthirdPartyProvider = async (req) => {

    return apiRequestWrapper(() => httpWrapper.post('/api/auth/account/thirdParty/provider', req))
}

export const unbindthirdPartyProvider = async (req) => {

    return apiRequestWrapper(() => httpWrapper.delete('/api/auth/account/thirdParty/provider', { data: req }))
}
