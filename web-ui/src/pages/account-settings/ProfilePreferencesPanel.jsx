import React, { useEffect, useState } from 'react';
import { Flex, Tabs, Typography } from 'antd';
import { SlidersHorizontal, User } from 'lucide-react';
import ProfileTab from './ProfileTab';
import PreferencesTab from './PreferencesTab';

const { Title, Text } = Typography;

const ProfilePreferencesPanel = ({ initialSubTab = 'profile', onNavigateToSecurity }) => {
  const [subTab, setSubTab] = useState(initialSubTab);

  useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);

  return (
    <Flex vertical gap={24}>
      <Flex vertical gap={4}>
        <Title level={3} style={{ margin: 0, fontWeight: 600 }}>
          资料与偏好
        </Title>
        <Text type="secondary" style={{ fontSize: 14 }}>
          管理你的头像、显示名称、外观主题、界面语言及消息通知偏好。
        </Text>
      </Flex>

      <div className="atlas-surface-card" style={{ padding: '12px 28px 28px' }}>
        <Tabs
          activeKey={subTab}
          onChange={setSubTab}
          items={[
            {
              key: 'profile',
              label: (
                <Flex align="center" gap={8}>
                  <User size={15} />
                  <span>个人资料</span>
                </Flex>
              ),
              children: (
                <div style={{ paddingTop: 12 }}>
                  <ProfileTab onNavigateToSecurity={onNavigateToSecurity} />
                </div>
              ),
            },
            {
              key: 'preferences',
              label: (
                <Flex align="center" gap={8}>
                  <SlidersHorizontal size={15} />
                  <span>系统偏好与通知</span>
                </Flex>
              ),
              children: (
                <div style={{ paddingTop: 12 }}>
                  <PreferencesTab />
                </div>
              ),
            },
          ]}
        />
      </div>
    </Flex>
  );
};

export default ProfilePreferencesPanel;
