import React from 'react';
import { Col, Flex, Row, theme } from 'antd';
import { useRequest } from 'ahooks';
import './index.css';
import HeaderCard from './components/HeaderCard';
import ProjectShortcutCard from './components/ProjectShortcutCard';
import UserActivityCard from './components/UserActivityCard';
import IntegrationGuideCard from './components/IntegrationGuideCard';
import MyApplicationsCard from './components/MyApplicationsCard';
import { useConsoleAccess } from '../../hooks/useConsoleAccess';
import { fetchAccountSecurity } from '../../services/AccountService';
import Loading from '../../components/loading';
import OverviewPanel from '../account-settings/OverviewPanel';

const Workbench = () => {
  const { token } = theme.useToken();
  const { hasConsoleAccess, isAdmin, isDeveloper } = useConsoleAccess();

  const { data: securityData, loading: securityLoading } = useRequest(
    fetchAccountSecurity,
    {
      ready: !hasConsoleAccess,
    }
  );

  // 普通用户无控制台权限时，工作台直接呈现个人身份中心安全总览
  if (!hasConsoleAccess) {
    return (
      <Loading spinning={securityLoading || !securityData} tip="正在载入个人身份总览...">
        <OverviewPanel context={securityData} />
      </Loading>
    );
  }

  return (
    <div style={{ maxWidth: 1360, width: '100%', margin: '0 auto' }}>
      <Flex vertical gap={token.marginLG}>
        <HeaderCard />

        <Row gutter={[token.marginLG, token.marginLG]}>
          <Col xs={24} lg={16} xl={17}>
            <Flex vertical gap={token.marginLG}>
              {(isAdmin || isDeveloper) && <ProjectShortcutCard />}
              {(isAdmin || isDeveloper) && <IntegrationGuideCard />}
              {(isAdmin || isDeveloper) && <MyApplicationsCard />}
            </Flex>
          </Col>

          <Col xs={24} lg={8} xl={7}>
            <UserActivityCard />
          </Col>
        </Row>
      </Flex>
    </div>
  );
};

export default Workbench;
