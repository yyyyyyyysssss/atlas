import { App, Avatar, ConfigProvider, Flex, Layout, Typography, theme } from 'antd';
import { memo, Suspense, useCallback, useEffect, useRef } from 'react';
import { ErrorBoundary } from 'react-error-boundary';
import { useSelector, useDispatch } from 'react-redux';
import { useLocation, useMatches, useNavigate, useOutlet } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import Loading from '../components/loading';
import ServerError from '../pages/ServerError';
import Header from './header';
import Sider from './sider';
import PersonalShell from './personal-shell';
import { setActiveKey } from '../redux/slices/layoutSlice';
import { SseProvider } from '../sse/SseProvider';
import DomainLoader from '../router/DomainLoader';
import { useDomain } from '../router/DomainProvider';
import { useConsoleAccess } from '../hooks/useConsoleAccess';
import './index.css';

const { Header: LayoutHeader, Content: LayoutContent, Sider: LayoutSider } = Layout;

const AppLayout = () => {
  const outlet = useOutlet();
  const nodeRef = useRef(null);
  const mainDivRef = useRef(null);

  const collapsed = useSelector(state => state.layout.menuCollapsed);
  const themeValue = useSelector(state => state.user.userInfo?.settings?.appearance?.theme || 'light');
  const redirectTo = useSelector(state => state.layout.redirectTo);

  const { domainReady } = useDomain();
  const { hasConsoleAccess, isAdmin } = useConsoleAccess();

  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const matches = useMatches();
  const { token } = theme.useToken();

  useEffect(() => {
    if (redirectTo) {
      navigate(redirectTo);
    }
  }, [redirectTo, navigate]);

  const getPopupContainer = useCallback(() => {
    if (document.fullscreenElement) {
      return mainDivRef.current || document.body;
    }
    return document.body;
  }, []);

  const goHome = useCallback(() => {
    navigate('/workbench');
    dispatch(setActiveKey({ path: '/workbench' }));
  }, [navigate, dispatch]);

  const animationKey = [...matches]
    .reverse()
    .find(match => match.handle?.animationKey != null)
    ?.handle.animationKey ?? location.pathname;

  // 个人身份中心壳层：所有用户访问 /account/settings，或普通用户访问 /workbench
  const isPersonalMode =
    location.pathname.startsWith('/account/settings') ||
    (location.pathname === '/workbench' && domainReady && !hasConsoleAccess);

  const contentElement = (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={animationKey}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -6 }}
        transition={{ duration: 0.18, ease: 'easeOut' }}
        style={{
          height: '100%',
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <ErrorBoundary
          fallback={<ServerError />}
          resetKeys={[location.pathname]}
        >
          <Suspense fallback={<Loading />}>
            <div
              style={{
                width: '100%',
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
              }}
              ref={nodeRef}
            >
              {!domainReady ? <Loading tip="正在加载..." full={true} /> : outlet}
            </div>
          </Suspense>
        </ErrorBoundary>
      </motion.div>
    </AnimatePresence>
  );

  return (
    <>
      <DomainLoader />
      <ConfigProvider getPopupContainer={getPopupContainer}>
        <App
          notification={{
            threshold: 3,
            placement: 'topRight',
            duration: 5,
            top: 72,
          }}
        >
          <SseProvider>
            {isPersonalMode ? (
              <PersonalShell>{contentElement}</PersonalShell>
            ) : (
              <Layout style={{ minHeight: '100vh', height: '100vh', overflow: 'hidden' }}>
                <LayoutSider
                  width={240}
                  collapsedWidth={68}
                  theme={themeValue}
                  collapsible
                  collapsed={collapsed}
                  trigger={null}
                  style={{
                    borderInlineEnd: `1px solid ${token.colorBorderSecondary}`,
                  }}
                >
                  <Logo collapsed={collapsed} goHome={goHome} isAdmin={isAdmin} />
                  <Sider />
                </LayoutSider>
                <Layout style={{ minWidth: 0 }}>
                  <LayoutHeader className="layout-header">
                    <Header />
                  </LayoutHeader>
                  <LayoutContent
                    ref={mainDivRef}
                    className="main-div hover-scrollbar"
                    style={{
                      position: 'relative',
                      height: 'calc(100vh - 56px)',
                      overflow: 'auto',
                      padding: '24px 28px',
                      background: token.colorBgLayout,
                    }}
                  >
                    {contentElement}
                  </LayoutContent>
                </Layout>
              </Layout>
            )}
          </SseProvider>
        </App>
      </ConfigProvider>
    </>
  );
};

export default AppLayout;

const Logo = memo(({ collapsed, goHome, isAdmin }) => {
  const { token } = theme.useToken();
  return (
    <Flex
      onClick={goHome}
      gap={10}
      justify={collapsed ? 'center' : 'flex-start'}
      align="center"
      style={{
        height: 56,
        paddingInline: collapsed ? 0 : 16,
        cursor: 'pointer',
        userSelect: 'none',
      }}
    >
      <Avatar src="/logo128.png" size={28} shape="square" style={{ borderRadius: 6, flexShrink: 0 }} />
      {!collapsed && (
        <Flex align="center" gap={8} style={{ minWidth: 0 }}>
          <Typography.Text strong style={{ fontSize: 17, letterSpacing: '-0.02em' }}>
            Atlas
          </Typography.Text>
          <span
            style={{
              fontSize: 11,
              lineHeight: '18px',
              padding: '0 7px',
              borderRadius: 999,
              background: token.controlItemBgActive,
              color: token.colorPrimary,
              fontWeight: 500,
              whiteSpace: 'nowrap',
            }}
          >
            {isAdmin ? '管理控制台' : '开发者控制台'}
          </span>
        </Flex>
      )}
    </Flex>
  );
});
