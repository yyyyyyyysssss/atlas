import { App } from "antd"
import { useTranslation } from "react-i18next"
import { motion } from 'framer-motion';
import { useEffect, useRef, useState } from "react";
import UniversalCertificateVerifier from "../../../account-settings/components/verifiers/UniversalCertificateVerifier";
import { certificateLogin } from "../../../../services/LoginService";

const CertificateLogin = ({ onSuccess }) => {

    const { t } = useTranslation()

    const { message } = App.useApp()

    const quickCertificateRef = useRef(null)
    const activeRequest = useRef(null)

    const [verified, setVerified] = useState(false)
    const [verifyLoading, setVerifyLoading] = useState(false)

    useEffect(() => () => activeRequest.current?.abort(), [])

    const verifyCertificate = async () => {
        if (activeRequest.current) {
            return
        }

        const request = new AbortController()
        activeRequest.current = request
        setVerified(false)
        setVerifyLoading(true)
        try {
            const result = await certificateLogin('WEB', request.signal)
            if (!request.signal.aborted) {
                setVerified(true)
                onSuccess?.(result)
            }
        } catch (error) {
            if (!request.signal.aborted) {
                if (error.message === 'CERTIFICATE_CONNECTION_FAILED') {
                    message.error(t('无法连接证书验证服务，请检查 HTTPS 连接和客户端证书'))
                } else if (error.message === 'CERTIFICATE_VERIFICATION_FAILED') {
                    message.error(t('证书验证失败，请选择当前账号绑定的有效证书'))
                }
            }
        } finally {
            activeRequest.current = null
            if (!request.signal.aborted) {
                setVerifyLoading(false)
            }
        }
    }

    return (
        <motion.div
            key="certificate-login"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            onAnimationComplete={({ opacity }) => {
                if (opacity === 1) {
                    quickCertificateRef.current?.onVerify()
                }
            }}
        >
            <div style={{ marginBottom: 24 }}>
                <UniversalCertificateVerifier
                    verifierRef={quickCertificateRef}
                    onVerifyAction={verifyCertificate}
                    verifyLoading={verifyLoading}
                    verified={verified}
                    label=""
                />
            </div>
        </motion.div>
    )
}

export default CertificateLogin
