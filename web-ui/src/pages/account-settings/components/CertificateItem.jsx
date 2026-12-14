
import React, { useState } from 'react';
import {
    Button,
    Typography,
    Flex,
    App,
    theme,
    List,
    Tag,
    Popconfirm,
    Empty,
    Modal,
    Alert,
    Space,
    Radio,
    Card,
    Upload,
    Input
} from 'antd';
import {
    Plus,
    Trash2,
    Key,
    ChevronDown,
    ShieldAlert,
    FileKey,
    KeyRound,
    Info,
    RefreshCw,
    UploadIcon,
    ShieldCheck,
    Download
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import SecurityStepVerify from './verifiers/SecurityStepVerify';
import { useRequest } from 'ahooks';
import { bindCertificate, bindCertificateGenerate, unbindCertificate } from '../../../services/AccountService';
import { downloadFileBySource } from '../../../utils/Download';
import { t } from 'i18next';
import { set } from 'lodash';

const { Text, Title, Paragraph } = Typography;


const getDefaultCertificateLabel = () => {
    const ua = navigator.userAgent;

    let os = '未知设备';
    let browser = '';

    // 操作系统
    if (/Windows/i.test(ua)) {
        os = 'Windows';
    } else if (/Macintosh|Mac OS X/i.test(ua)) {
        os = 'macOS';
    } else if (/Android/i.test(ua)) {
        os = 'Android';
    } else if (/iPhone|iPad|iPod/i.test(ua)) {
        os = 'iOS';
    } else if (/Linux/i.test(ua)) {
        os = 'Linux';
    }

    // 浏览器，注意 Edge 必须在 Chrome 前面判断
    if (/Edg\//i.test(ua)) {
        browser = 'Edge';
    } else if (/Firefox\//i.test(ua)) {
        browser = 'Firefox';
    } else if (/Chrome\//i.test(ua)) {
        browser = 'Chrome';
    } else if (/Safari\//i.test(ua)) {
        browser = 'Safari';
    }

    return browser
        ? `${os} · ${browser} 证书`
        : `${os} 数字证书`;
};

/**
 * 证书状态展示
 * status 对应后端 CertificateStatusEnum
 */
const getCertificateStatus = (item) => {
    const status = item.status?.value ?? item.status;

    switch (status) {
        case 'EXPIRING':
            return {
                text: `即将过期 · 剩余 ${item.expireDays ?? '-'} 天`,
                color: 'warning'
            };

        case 'EXPIRED':
            return {
                text: '已过期',
                color: 'error'
            };

        case 'DISABLED':
            return {
                text: '已停用',
                color: 'default'
            };

        case 'REVOKED':
            return {
                text: '已吊销',
                color: 'error'
            };

        default:
            return null;
    }
};

const CertificateItem = ({ context, refresh, layout = 'list' }) => {
    const { token } = theme.useToken();
    const { message } = App.useApp();

    const [isExpanded, setIsExpanded] = useState(false);

    const [modalMode, setModalMode] = useState(null); // 'bind' | 'unbind' | null

    const [bindMode, setBindMode] = useState('CSR');

    const [csrFile, setCsrFile] = useState(null);

    const [targetItem, setTargetItem] = useState(null)

    const [certificateLabel, setCertificateLabel] = useState(
        getDefaultCertificateLabel
    );

    const [issuedCertificate, setIssuedCertificate] = useState(null);

    const [p12Password, setP12Password] = useState('');
    const [confirmP12Password, setConfirmP12Password] = useState('');

    const { runAsync: bindCertificateAsync, loading: bindCertificateLoading } = useRequest(bindCertificate, { manual: true });

    const { runAsync: bindCertificateGenerateAsync, loading: bindCertificateGenerateLoading } = useRequest(bindCertificateGenerate, { manual: true });

    const { runAsync: unbindCertificateAsync, loading: unbindCertificateLoading } = useRequest(unbindCertificate, { manual: true });

    // 后端返回的 UserCertificateVO 列表
    const certificates = context?.certificates ?? [];

    const isBound = certificates.length > 0;

    /**
     * 绑定证书
     */
    const handleBind = (e) => {
        e?.stopPropagation();
        setModalMode('bind');
    };

    const handleBindSubmit = async (ticket) => {
        const isCsr = bindMode === 'CSR'
        if (isCsr) {
            if (!csrFile) {
                message.warning('请先上传 CSR 文件')
                return
            }
        } else {
            if (!p12Password || p12Password.length < 6 || p12Password.length > 64) {
                message.warning('P12 文件密码长度必须为 6-64 位');
                return;
            }
            if (p12Password !== confirmP12Password) {
                message.warning('两次输入的密码不一致');
                return;
            }
        }

        const label = certificateLabel.trim()
        let response
        try {
            response = isCsr
                ? await bindCertificateAsync(csrFile, ticket, label)
                : await bindCertificateGenerateAsync(p12Password, ticket, label)
        } catch {
            return
        }

        // AxiosWrapper extracts JSON bodies, while file responses retain the Axios response.
        const blob = response instanceof Blob ? response : response?.data
        const contentType = blob?.type?.split(';')[0]
        const expectedType = isCsr ? 'application/x-pem-file' : 'application/x-pkcs12'
        if (!(blob instanceof Blob) || !blob.size || contentType !== expectedType) {
            let errorMessage = t('证书下载失败，服务端未返回有效的证书文件')
            if (blob instanceof Blob && contentType === 'application/json') {
                const result = await blob.text().then(JSON.parse).catch(() => null)
                errorMessage = result?.message || errorMessage
            }
            message.error(errorMessage)
            return
        }

        setIssuedCertificate({
            blob,
            fileName: isCsr ? 'atlas-client.crt' : 'atlas-client.p12',
            fileType: isCsr ? 'CRT' : 'P12',
            label,
            downloaded: false
        });
        message.success('证书签发成功')
        refresh?.()
    }

    const handleDownloadCertificate = (certificate = issuedCertificate, force = false) => {
        if (!(certificate?.blob instanceof Blob) || (certificate.downloaded && !force)) {
            return;
        }
        downloadFileBySource(certificate.blob, certificate.fileName)
        setIssuedCertificate(prev => prev
            ? { ...prev, downloaded: true }
            : prev
        );
    }

    /**
     * 移除证书
     */
    const handleUnbind = async (item, e) => {
        e?.stopPropagation();
        setTargetItem(item);
        setModalMode('unbind');
    };

    const handleUnbindSubmit = async (ticket) => {
        await unbindCertificateAsync({
            ticket: ticket,
            credentialId: targetItem.id
        })
        message.success('证书移除成功')
        handleCloseModal()
        refresh?.()
    }

    const handleCloseModal = () => {
        if (modalMode === 'bind' && issuedCertificate?.blob && !issuedCertificate.downloaded) {
            handleDownloadCertificate(issuedCertificate);
        }
        setModalMode(null);
        resetModalState()
    }

    const resetModalState = () => {
        setTargetItem(null)
        setCsrFile(null)
        setBindMode('CSR')
        setCertificateLabel(getDefaultCertificateLabel())
        setIssuedCertificate(null)
        setP12Password('')
        setConfirmP12Password('')
    }

    const handleCsrFile = (file) => {
        if (!file) return false;

        const allowedExtensions = /\.(csr|pem|txt)$/i;

        if (!allowedExtensions.test(file.name)) {
            message.warning('仅支持 CSR、PEM、TXT 格式文件');
            return false;
        }

        setCsrFile(file);
        return false;
    }

    const isBindLoading = bindCertificateLoading || bindCertificateGenerateLoading || unbindCertificateLoading

    const cardBody = layout === 'card' ? (
        <div
            className="atlas-surface-card"
            style={{
                padding: 20,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 16,
                height: '100%',
                borderTop: `3px solid ${isBound ? token.colorPrimary : token.colorBorderSecondary}`,
            }}
        >
            <Flex vertical gap={14}>
                <Flex align="center" gap={12}>
                    <Flex
                        align="center"
                        justify="center"
                        style={{
                            width: 40,
                            height: 40,
                            borderRadius: token.borderRadius,
                            background: isBound ? token.controlItemBgActive : token.colorFillAlter,
                            color: isBound ? token.colorPrimary : token.colorTextSecondary,
                            flexShrink: 0,
                        }}
                    >
                        <Key size={20} />
                    </Flex>
                    <Flex vertical gap={2}>
                        <Text strong style={{ fontSize: 15 }}>数字证书 (mTLS / X.509)</Text>
                        <Text type="secondary" style={{ fontSize: 12 }}>
                            {isBound ? `已签发 · ${certificates.length} 张客户端证书` : '未绑定 · 支持 CSR 或 PKCS#12'}
                        </Text>
                    </Flex>
                </Flex>

                {isBound ? (
                    <Flex vertical gap={8}>
                        {certificates.map((item) => {
                            const status = getCertificateStatus(item);
                            return (
                                <Flex
                                    key={item.id}
                                    align="center"
                                    justify="space-between"
                                    gap={8}
                                    style={{
                                        padding: '8px 10px',
                                        borderRadius: token.borderRadiusSM,
                                        background: token.colorFillAlter,
                                        border: `1px solid ${token.colorBorderSecondary}`,
                                    }}
                                >
                                    <Flex vertical gap={2} style={{ minWidth: 0, flex: 1 }}>
                                        <Flex align="center" gap={6} wrap="wrap">
                                            <Text strong ellipsis style={{ fontSize: 13 }}>
                                                {item.label || '未命名证书'}
                                            </Text>
                                            {status ? (
                                                <Tag color={status.color} bordered={false} style={{ marginInlineEnd: 0, fontSize: 11 }}>
                                                    {status.text}
                                                </Tag>
                                            ) : (
                                                <Tag color="success" bordered={false} style={{ marginInlineEnd: 0, fontSize: 11 }}>
                                                    有效
                                                </Tag>
                                            )}
                                        </Flex>
                                        <Text type="secondary" className="atlas-mono" ellipsis style={{ fontSize: 11 }}>
                                            有效期至 {item.notAfter || '-'}
                                        </Text>
                                    </Flex>
                                    <Button
                                        type="text"
                                        danger
                                        size="small"
                                        aria-label="移除数字证书"
                                        icon={<Trash2 size={14} />}
                                        onClick={(e) => handleUnbind(item, e)}
                                    />
                                </Flex>
                            );
                        })}
                    </Flex>
                ) : (
                    <Text type="secondary" style={{ fontSize: 13, lineHeight: '20px' }}>
                        签发并绑定客户端数字证书，通过双向 TLS (mTLS) 完成高安全级别身份认证。
                    </Text>
                )}
            </Flex>

            <Button
                block
                type={isBound ? 'default' : 'primary'}
                icon={<Plus size={15} />}
                onClick={handleBind}
            >
                {isBound ? '添加数字证书' : '签发 / 绑定证书'}
            </Button>
        </div>
    ) : null;

    return (
        <>
        {layout === 'card' ? cardBody : (
        <Flex
            vertical
            style={{
                borderBottom: `1px solid ${token.colorBorderSecondary}`,
                padding: '20px 0'
            }}
        >
            {/* 主控制行 */}
            <Flex
                justify="space-between"
                align="center"
                onClick={() => isBound && setIsExpanded(!isExpanded)}
                style={{
                    cursor: isBound ? 'pointer' : 'default'
                }}
            >
                <Flex gap={16} align="flex-start" style={{ flex: 1 }}>
                    <div
                        style={{
                            padding: 12,
                            background: token.colorFillAlter,
                            borderRadius: '50%',
                            display: 'flex'
                        }}
                    >
                        <Key
                            style={{
                                width: 20,
                                height: 20,
                                color: token.colorPrimary
                            }}
                        />
                    </div>

                    <Flex vertical gap={4}>
                        <Text strong style={{ fontSize: 16 }}>
                            数字证书
                        </Text>

                        <Text
                            style={{
                                color: token.colorTextDescription,
                                fontSize: 14,
                                lineHeight: '22px'
                            }}
                        >
                            {isBound
                                ? `已绑定 ${certificates.length} 张数字证书，可用于身份认证及安全访问。`
                                : '尚未绑定数字证书，绑定后可使用数字证书进行身份认证。'
                            }
                        </Text>
                    </Flex>
                </Flex>

                <Flex
                    align="center"
                    gap={12}
                    onClick={e => e.stopPropagation()}
                >
                    <Button
                        type={isBound ? 'default' : 'primary'}
                        onClick={handleBind}
                    >
                        {isBound ? '添加证书' : '立即添加'}
                    </Button>

                    {isBound && (
                        <div
                            onClick={() => setIsExpanded(!isExpanded)}
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                padding: 4,
                                cursor: 'pointer'
                            }}
                        >
                            <ChevronDown
                                size={18}
                                style={{
                                    color: token.colorTextDescription,
                                    transform: isExpanded
                                        ? 'rotate(180deg)'
                                        : 'rotate(0deg)',
                                    transition: 'transform 0.2s'
                                }}
                            />
                        </div>
                    )}
                </Flex>
            </Flex>

            {/* 证书列表 */}
            <AnimatePresence>
                {isBound && isExpanded && (
                    <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{
                            duration: 0.2,
                            ease: 'easeInOut'
                        }}
                        style={{
                            position: 'relative',
                            paddingLeft: 22,
                            overflow: 'hidden'
                        }}
                    >
                        {/* 垂直连接线 */}
                        <div
                            style={{
                                position: 'absolute',
                                left: 21,
                                top: -10,
                                bottom: 24,
                                width: 1.5,
                                backgroundColor: token.colorBorderSecondary,
                                zIndex: 1
                            }}
                        />

                        <List
                            itemLayout="horizontal"
                            dataSource={certificates}
                            rowKey="id"
                            split={false}
                            style={{ marginTop: 8 }}
                            renderItem={(item) => {
                                const status = getCertificateStatus(item);

                                return (
                                    <List.Item
                                        style={{
                                            padding: '12px 0 12px 24px',
                                            position: 'relative'
                                        }}
                                    >
                                        {/* 横向连接线 */}
                                        <div
                                            style={{
                                                position: 'absolute',
                                                left: 0,
                                                top: 28,
                                                width: 12,
                                                height: 1.5,
                                                backgroundColor: token.colorBorderSecondary,
                                                zIndex: 1
                                            }}
                                        />

                                        <List.Item.Meta
                                            avatar={
                                                <div
                                                    style={{
                                                        padding: 6,
                                                        background: token.colorFillAlter,
                                                        borderRadius: '50%',
                                                        display: 'flex',
                                                        border: `1px solid ${token.colorBorderSecondary}`,
                                                        zIndex: 2
                                                    }}
                                                >
                                                    <Key
                                                        style={{
                                                            width: 13,
                                                            height: 13,
                                                            color: token.colorTextDescription
                                                        }}
                                                    />
                                                </div>
                                            }
                                            title={
                                                <Flex align="center" gap={8} wrap="wrap">
                                                    <Text
                                                        style={{
                                                            fontSize: 14,
                                                            fontWeight: 500
                                                        }}
                                                    >
                                                        {item.label || '未命名证书'}
                                                    </Text>

                                                    {status && (
                                                        <Tag
                                                            color={status.color}
                                                            style={{
                                                                marginInlineEnd: 0,
                                                                fontSize: 11
                                                            }}
                                                        >
                                                            {status.text}
                                                        </Tag>
                                                    )}
                                                </Flex>
                                            }
                                            description={
                                                <Text
                                                    type="secondary"
                                                    style={{ fontSize: 12 }}
                                                >
                                                    有效期至：{item.notAfter || '-'}
                                                </Text>
                                            }
                                        />
                                        <Button
                                            type="text" danger size="small"
                                            icon={<Trash2 style={{ width: 14, height: 14 }} />}
                                            onClick={(e) => handleUnbind(item, e)}
                                            style={{ display: 'flex', alignItems: 'center', gap: 4 }}
                                        >
                                            移除
                                        </Button>
                                    </List.Item>
                                );
                            }}
                        />
                    </motion.div>
                )}
            </AnimatePresence>
        </Flex>
        )}

            <Modal
                title={
                    <div style={{ marginBottom: 16 }}>
                        <Title level={4} style={{ margin: 0, fontWeight: 600 }}>
                            {modalMode === 'unbind' ? '移除数字证书' : '添加数字证书'}
                        </Title>
                    </div>
                }
                open={modalMode !== null}
                onCancel={handleCloseModal}
                width={460}
                centered
                destroyOnHidden
                afterClose={resetModalState}
                footer={null}
            >
                {modalMode === 'bind' && (
                    issuedCertificate ? (
                        <Flex vertical gap={20} style={{ padding: '12px 0' }}>
                            <Flex vertical align="center" gap={10}>
                                <ShieldCheck
                                    size={48}
                                    color={token.colorSuccess}
                                />

                                <Title level={4} style={{ margin: 0 }}>
                                    数字证书签发成功
                                </Title>

                                <Text type="secondary">
                                    Atlas CA 已成功为您签发客户端身份认证证书。
                                </Text>
                            </Flex>

                            <Card size="small">
                                <Flex align="center" gap={12}>
                                    <FileKey
                                        size={28}
                                        color={token.colorPrimary}
                                    />

                                    <Flex vertical style={{ flex: 1, minWidth: 0 }}>
                                        <Text strong ellipsis>
                                            {issuedCertificate.fileName}
                                        </Text>

                                        <Text type="secondary" style={{ fontSize: 12 }}>
                                            {issuedCertificate.fileType === 'CRT'
                                                ? 'X.509 客户端证书 · PEM 格式'
                                                : 'PKCS#12 证书及私钥文件'}
                                        </Text>
                                    </Flex>

                                    <Tag color="success">已签发</Tag>
                                </Flex>

                                <Button
                                    type="primary"
                                    block
                                    icon={<Download style={{ transform: 'rotate(180deg)' }} />}
                                    style={{ marginTop: 16 }}
                                    onClick={() => handleDownloadCertificate(issuedCertificate, true)}
                                >
                                    {issuedCertificate?.downloaded ? '重新下载证书文件' : '下载证书文件'}
                                </Button>
                            </Card>

                            <Alert
                                type="info"
                                showIcon
                                message="证书文件的作用"
                                description={
                                    issuedCertificate.fileType === 'CRT'
                                        ? '该文件包含 CA 签发的公钥证书，用于客户端身份认证。需要与您生成 CSR 时保存在本地的私钥配合使用。'
                                        : '该文件包含数字证书及对应的私钥，可用于配置浏览器客户端证书认证。请妥善保管，不要上传或分享给他人。'
                                }
                            />

                            <Alert
                                type="warning"
                                showIcon
                                message={
                                    issuedCertificate.fileType === 'CRT'
                                        ? '请妥善保管本地私钥'
                                        : '请妥善保管证书及私钥'
                                }
                                description={
                                    issuedCertificate.fileType === 'CRT'
                                        ? 'CSR 模式不会将私钥上传到 Atlas。下载的 CRT 文件不包含私钥，请保留生成 CSR 时使用的原始私钥，否则无法使用该证书完成身份认证。'
                                        : 'P12 文件包含完整的私钥，任何获得该文件的人都可能使用您的身份进行认证。请妥善保管，不要上传、分享或发送给他人。建议将其保存在安全的位置。'
                                }
                            />

                            <Button
                                block
                                onClick={handleCloseModal}
                            >
                                完成
                            </Button>
                        </Flex>
                    ) : (
                        <SecurityStepVerify
                            scene="BIND_CERTIFICATE" // 后端风控定义对应的场景标识
                            captchaScene="default"
                            context={context}
                            stepTitle="添加数字证书"
                            confirmText={bindMode === 'CSR' ? '提交申请' : '生成并签发'}
                            confirmLoading={isBindLoading}
                            onCancel={handleCloseModal}
                            onConfirm={handleBindSubmit}
                        >
                            <Flex vertical gap={12} style={{ padding: '4px 0 16px 0' }}>
                                <Flex vertical gap={6}>
                                    <Flex align="center" justify="space-between">
                                        <Text strong>证书名称</Text>
                                        <Text type="secondary" style={{ fontSize: 12 }}>
                                            可修改
                                        </Text>
                                    </Flex>

                                    <Input
                                        value={certificateLabel}
                                        onChange={(e) => setCertificateLabel(e.target.value)}
                                        placeholder="请输入证书名称"
                                        maxLength={50}
                                        showCount
                                    />

                                    <Text type="secondary" style={{ fontSize: 12 }}>
                                        用于区分和管理已绑定的数字证书。
                                    </Text>
                                </Flex>
                                {bindMode === 'CSR' ? (
                                    <>
                                        <Flex align="center" gap={8}>
                                            <FileKey size={18} />
                                            <Text strong>提交 CSR 申请证书</Text>
                                            <Tag color="success">推荐</Tag>
                                        </Flex>

                                        <Paragraph type="secondary" style={{ fontSize: 13, margin: 0 }}>
                                            在本地生成密钥对和证书签名请求（CSR），上传后由 Atlas CA 为您签发数字证书。
                                        </Paragraph>
                                        {!csrFile ? (
                                            <Upload.Dragger
                                                accept=".csr,.pem,.txt"
                                                maxCount={1}
                                                showUploadList={false}
                                                beforeUpload={handleCsrFile}
                                                pastable
                                                tabIndex={0}
                                                style={{ padding: '12px 0' }}
                                            >
                                                <Flex vertical align="center" gap={10}>
                                                    <FileKey size={32} color={token.colorPrimary} />

                                                    <Text strong>拖拽 CSR 文件到这里</Text>

                                                    <Text type="secondary" style={{ fontSize: 12 }}>
                                                        或点击选择文件，也可以粘贴 PEM 格式的 CSR 内容
                                                    </Text>

                                                    <Tag>.csr / .pem / .txt</Tag>
                                                </Flex>
                                            </Upload.Dragger>
                                        ) : (
                                            <Flex
                                                align="center"
                                                gap={12}
                                                style={{
                                                    padding: 14,
                                                    borderRadius: 8,
                                                    border: `1px solid ${token.colorBorder}`,
                                                    background: token.colorFillAlter
                                                }}
                                            >
                                                <FileKey size={26} color={token.colorSuccess} />

                                                <Flex vertical style={{ flex: 1, minWidth: 0 }}>
                                                    <Text strong ellipsis>{csrFile.name}</Text>
                                                    <Text type="secondary" style={{ fontSize: 12 }}>
                                                        {(csrFile.size / 1024).toFixed(2)} KB · 已就绪
                                                    </Text>
                                                </Flex>

                                                <Button
                                                    type="text"
                                                    danger
                                                    size="small"
                                                    icon={<Trash2 size={15} />}
                                                    onClick={() => setCsrFile(null)}
                                                >
                                                    移除
                                                </Button>
                                            </Flex>
                                        )}
                                        <Text type="secondary" style={{ fontSize: 12 }}>
                                            支持 PEM 格式的 CSR 文件，请确保对应私钥由您自行保管。
                                        </Text>
                                    </>
                                ) : (
                                    <>
                                        <Flex align="center" gap={8}>
                                            <KeyRound size={18} />
                                            <Text strong>由 Atlas 生成密钥</Text>
                                        </Flex>

                                        <Paragraph
                                            type="secondary"
                                            style={{ fontSize: 13, margin: 0 }}
                                        >
                                            Atlas 将自动生成密钥对并签发数字证书，最终导出包含证书和私钥的 P12 文件。您只需设置文件保护密码，即可下载并导入使用。
                                        </Paragraph>

                                        <Flex vertical gap={6}>
                                            <Text strong>设置 P12 文件密码</Text>

                                            <Input.Password
                                                value={p12Password}
                                                onChange={(e) => setP12Password(e.target.value)}
                                                placeholder="请输入 P12 文件密码"
                                                maxLength={64}
                                            />

                                            <Text type="secondary" style={{ fontSize: 12 }}>
                                                密码长度为 12-64 位，用于保护导出的证书及私钥文件。
                                            </Text>
                                        </Flex>

                                        <Flex vertical gap={6}>
                                            <Text strong>确认 P12 文件密码</Text>

                                            <Input.Password
                                                value={confirmP12Password}
                                                onChange={(e) => setConfirmP12Password(e.target.value)}
                                                placeholder="请再次输入 P12 文件密码"
                                                maxLength={64}
                                            />

                                            {confirmP12Password &&
                                                p12Password !== confirmP12Password && (
                                                    <Text type="danger" style={{ fontSize: 12 }}>
                                                        两次输入的密码不一致
                                                    </Text>
                                                )}
                                        </Flex>

                                        <Alert
                                            type="warning"
                                            showIcon
                                            message="请妥善保管密码"
                                            description="导入 P12 文件时需要输入此密码。Atlas 不保存该密码，遗忘后无法找回原始文件的访问密码。"
                                        />
                                    </>
                                )}

                                <div
                                    style={{
                                        borderTop: `1px solid ${token.colorBorderSecondary}`,
                                        paddingTop: 12
                                    }}
                                >
                                    <Button
                                        type="link"
                                        size="small"
                                        icon={<RefreshCw size={14} />}
                                        style={{ padding: 0 }}
                                        onClick={() => {
                                            setBindMode(bindMode === 'CSR' ? 'ATLAS' : 'CSR');
                                            setCsrFile(null);
                                        }}
                                    >
                                        {bindMode === 'CSR'
                                            ? '不想自己生成密钥？改用 Atlas 生成'
                                            : '改为提交 CSR 申请'}
                                    </Button>
                                </div>
                            </Flex>
                        </SecurityStepVerify>
                    )
                )}

                {modalMode === 'unbind' && (
                    <SecurityStepVerify
                        scene="UNBIND_CERTIFICATE"
                        captchaScene="default"
                        context={context}
                        stepTitle="风险确认"
                        confirmText="确定移除"
                        confirmDanger={true}
                        confirmLoading={isBindLoading}
                        onCancel={handleCloseModal}
                        onConfirm={handleUnbindSubmit}
                    >
                        <Flex vertical gap={14}>
                            <Alert
                                message="数字证书移除风险提示"
                                description="移除后，该证书将解除与当前账号的关联，您将无法再使用该证书进行身份认证。如需再次使用，您需要重新添加该证书。此操作不会吊销证书本身。"
                                type="warning"
                                showIcon
                                icon={<ShieldAlert style={{ color: token.colorWarning }} />}
                            />
                            <div style={{ padding: '4px 12px', background: token.colorFillAlter, borderRadius: 8, border: `1px solid ${token.colorBorderSecondary}` }}>
                                <Space direction="vertical" size={2} style={{ padding: '8px 0' }}>
                                    <Text type="secondary" style={{ fontSize: 13 }}>即将解除关联的证书：</Text>
                                    <Text strong style={{ fontSize: 15, color: token.colorText }}>{targetItem?.label || '未命名证书'}</Text>
                                    <Text type="secondary" style={{ fontSize: 12 }}> 有效期至：{targetItem?.notAfter || '-'}</Text>
                                </Space>
                            </div>
                            <Text type="danger" style={{ fontSize: 13, fontWeight: 500 }}>
                                💡 确认无误请在完成上方风控后，点击下方的 “确定移除”。
                            </Text>
                        </Flex>
                    </SecurityStepVerify>
                )}
            </Modal>
        </>
    );
};

export default CertificateItem;
