import React, { useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useRequest } from 'ahooks';
import useFullParams from '../../hooks/useFullParams';
import { fetchAccountSecurity } from '../../services/AccountService';
import { resolvePersonalPanel } from '../../layouts/personal-shell';
import Loading from '../../components/loading';
import OverviewPanel from './OverviewPanel';
import CredentialsPanel from './CredentialsPanel';
import MfaPanel from './MfaPanel';
import ConnectionsPanel from './ConnectionsPanel';
import ProfilePreferencesPanel from './ProfilePreferencesPanel';
import './index.css';

const AccountSettings = () => {
  const navigate = useNavigate();
  const { panel = 'overview', section } = useFullParams();

  const activePanel = useMemo(
    () => resolvePersonalPanel(panel, section),
    [panel, section]
  );

  const { data: securityData, loading, refresh } = useRequest(fetchAccountSecurity);

  const sectionRefs = useRef({});
  const setSectionRef = (key) => (element) => {
    sectionRefs.current[key] = element;
  };

  useEffect(() => {
    if (loading || !securityData || !section) {
      return;
    }
    const target = sectionRefs.current[section];
    if (target) {
      target.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }
  }, [loading, securityData, section, activePanel]);

  const needsSecurityData = ['overview', 'credentials', 'mfa', 'connections'].includes(activePanel);

  return (
    <Loading spinning={needsSecurityData && (loading || !securityData)} tip="正在载入安全配置...">
      {activePanel === 'overview' && (
        <OverviewPanel context={securityData} />
      )}
      {activePanel === 'credentials' && (
        <CredentialsPanel
          context={securityData}
          refresh={refresh}
          setSectionRef={setSectionRef}
        />
      )}
      {activePanel === 'mfa' && (
        <MfaPanel
          context={securityData}
          refresh={refresh}
          setSectionRef={setSectionRef}
        />
      )}
      {activePanel === 'connections' && (
        <ConnectionsPanel
          context={securityData}
          refresh={refresh}
          setSectionRef={setSectionRef}
        />
      )}
      {activePanel === 'profile' && (
        <ProfilePreferencesPanel
          initialSubTab={panel === 'preferences' ? 'preferences' : 'profile'}
          onNavigateToSecurity={() => navigate('/account/settings?panel=credentials')}
        />
      )}
    </Loading>
  );
};

export default AccountSettings;
