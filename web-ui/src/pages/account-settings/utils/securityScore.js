export const evaluateAccountSecurity = (context = {}) => {
  const {
    passwordSet = false,
    emailVerified = false,
    passkeyEnabled = false,
    passkeys = [],
    certificates = [],
    web3Enabled = false,
    web3Wallets = [],
    totpEnabled = false,
    gestureEnabled = false,
    backupCodeGenerated = false,
  } = context || {};

  const hasPasskey = passkeyEnabled || passkeys.length > 0;
  const hasCertificate = certificates.length > 0;
  const hasWeb3 = web3Enabled || web3Wallets.length > 0;
  const hasMfa = totpEnabled || gestureEnabled;

  let score = 20;
  if (passwordSet) score += 15;
  if (emailVerified) score += 10;
  if (totpEnabled) score += 20;
  else if (gestureEnabled) score += 12;
  if (hasPasskey) score += 20;
  if (hasCertificate) score += 10;
  if (backupCodeGenerated && totpEnabled) score += 5;
  if (hasWeb3 && score < 100) score = Math.min(100, score + 5);
  score = Math.min(100, score);

  let aal = 'AAL1';
  let levelText = '基础';
  let statusColor = 'warning';

  if (hasPasskey || hasCertificate) {
    aal = 'AAL3';
    levelText = '高';
    statusColor = 'success';
  } else if (hasMfa) {
    aal = 'AAL2';
    levelText = '良好';
    statusColor = 'processing';
  }

  const recommendations = [];
  if (!hasPasskey) {
    recommendations.push({
      key: 'passkey',
      label: '建议添加通行密钥 (Passkey) 实现抗钓鱼无密码登录',
      panel: 'credentials',
      section: 'passkey',
    });
  }
  if (!totpEnabled) {
    recommendations.push({
      key: 'totp',
      label: '推荐开启 TOTP 身份验证器作为首选二次校验',
      panel: 'mfa',
      section: 'totp',
    });
  }
  if (!emailVerified) {
    recommendations.push({
      key: 'email',
      label: '请绑定并验证电子邮箱以接收安全提醒',
      panel: 'credentials',
      section: 'email',
    });
  }

  return {
    score,
    aal,
    levelText,
    statusColor,
    hasPasskey,
    hasCertificate,
    hasWeb3,
    hasMfa,
    recommendations,
  };
};
