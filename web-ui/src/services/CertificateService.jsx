export const requestCertificateChallenge = async ({ purpose, codeChallenge, signal }) => {
    const body = new URLSearchParams({ purpose })
    if (codeChallenge !== undefined) {
        body.set('codeChallenge', codeChallenge)
    }
    let response
    try {
        response = await fetch(new URL('/api/auth/certificate/challenge', import.meta.env.VITE_API_CERT_URL), {
            method: 'POST',
            credentials: 'include',
            headers: { Accept: 'application/json' },
            body,
            cache: 'no-store',
            redirect: 'error',
            signal,
        })
    } catch {
        throw new Error('CERTIFICATE_CONNECTION_FAILED')
    }

    const result = await response.json().catch(() => null)
    const challenge = result?.data?.challenge
    if (!response.ok || result?.code !== 0 || typeof challenge !== 'string' || !challenge) {
        throw new Error('CERTIFICATE_VERIFICATION_FAILED')
    }
    return result.data
}
