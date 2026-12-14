import React, { createContext, useEffect, useMemo, useState } from 'react';
import './App.css';
import router from './router/router';
import { RouterProvider } from 'react-router-dom';
import { ConfigProvider, message, App as AntdApp, theme } from 'antd';
import { useSelector } from 'react-redux';
import 'antd/dist/reset.css';
import zhCN from 'antd/locale/zh_CN';
import enUS from 'antd/locale/en_US';
import 'dayjs/locale/zh-cn';
import NProgress from 'nprogress';
import { setMessageApi } from './utils/MessageUtil.jsx';
import { AuthProvider } from './router/AuthProvider.jsx';
import tinycolor from 'tinycolor2';
import dayjs from 'dayjs'
import NoDataEmpty from './components/NoDataEmpty.js';
import { DEFAULT_PRIMARY_COLOR } from './layouts/header/theme-color/index.jsx';
import { DomainProvider } from './router/DomainProvider.jsx';

dayjs.locale('zh-cn')

NProgress.configure({
  showSpinner: false
})

const App = () => {

  const [api, contextHolder] = message.useMessage()

  const colorPrimary = useSelector(state => state.user.userInfo?.settings?.appearance?.colorPrimary || DEFAULT_PRIMARY_COLOR)

  const language = useSelector(state => state.user.userInfo?.settings?.appearance?.language || 'zh')

  const themeValue = useSelector(state => state.user.userInfo?.settings?.appearance?.theme || 'light')


  useEffect(() => {
    document.documentElement.style.setProperty('--color-primary', colorPrimary)
  }, [colorPrimary])

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', themeValue)
  }, [themeValue])

  const activeBgColorDark = useMemo(() => tinycolor(colorPrimary)
    .lighten(8)
    .setAlpha(0.18)
    .toString(), [colorPrimary]
  )

  const hoverAndActiveBgColorDark = useMemo(() =>
    tinycolor(colorPrimary)
      .lighten(8)
      .setAlpha(0.26)
      .toString(),
    [colorPrimary]
  )

  const activeBgColorLight = useMemo(() => tinycolor(colorPrimary)
    .setAlpha(0.09)
    .toString(), [colorPrimary]
  )

  const hoverAndActiveBgColorLight = useMemo(() => tinycolor(colorPrimary)
    .setAlpha(0.14)
    .toString(), [colorPrimary]
  )

  const fontFamily = "'Inter', -apple-system, BlinkMacSystemFont, 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif"

  const themeConfig = useMemo(() => ({
    dark: {
      algorithm: theme.darkAlgorithm,
      cssVar: true,
      token: {
        fontFamily,
        colorText: 'rgba(241, 245, 249, 0.92)',
        colorTextHeading: '#F8FAFC',
        colorTextSecondary: 'rgba(148, 163, 184, 0.85)',
        colorTextTertiary: 'rgba(148, 163, 184, 0.52)',
        colorTextQuaternary: 'rgba(148, 163, 184, 0.32)',
        colorIcon: 'rgba(148, 163, 184, 0.78)',
        colorIconHover: '#F8FAFC',
        colorSplit: 'rgba(255, 255, 255, 0.08)',
        colorTextDescription: 'rgba(148, 163, 184, 0.75)',
        colorTextDisabled: 'rgba(148, 163, 184, 0.38)',
        colorPrimary: colorPrimary,
        colorLink: colorPrimary,
        borderRadius: 8,
        borderRadiusLG: 12,
        borderRadiusSM: 6,
        fontSize: 14,
        colorBgBase: '#0B0E14',
        colorBgLayout: '#0B0E14',
        colorBgContainer: '#151A24',
        colorBgElevated: '#1A202C',
        colorFillAlter: 'rgba(255, 255, 255, 0.03)',
        colorFillSecondary: 'rgba(255, 255, 255, 0.06)',
        colorFillTertiary: 'rgba(255, 255, 255, 0.04)',
        colorFillQuaternary: 'rgba(255, 255, 255, 0.025)',
        controlItemBgHover: 'rgba(255, 255, 255, 0.06)',
        controlItemBgActive: activeBgColorDark,
        controlItemBgActiveHover: hoverAndActiveBgColorDark,
        colorBgContainerDisabled: 'rgba(255, 255, 255, 0.05)',
        colorBorder: 'rgba(255, 255, 255, 0.12)',
        colorBorderSecondary: 'rgba(255, 255, 255, 0.08)',
        colorTextPlaceholder: 'rgba(148, 163, 184, 0.42)',
        controlOutline: 'none',
        boxShadow: '0 8px 24px -4px rgba(0, 0, 0, 0.45), 0 2px 6px -1px rgba(0, 0, 0, 0.3)',
        boxShadowSecondary: '0 12px 32px -4px rgba(0, 0, 0, 0.55), 0 4px 12px -2px rgba(0, 0, 0, 0.35)',
        boxShadowTertiary: '0 1px 2px 0 rgba(0, 0, 0, 0.25)',
      },
      components: {
        Breadcrumb: {
          linkHoverColor: colorPrimary,
        },
        Table: {
          headerBg: '#111620',
          rowHoverBg: 'rgba(255, 255, 255, 0.035)',
          bodySortBg: 'rgba(255, 255, 255, 0.02)',
          headerSortActiveBg: '#19202E',
          headerSortHoverBg: '#19202E',
          fixedHeaderSortActiveBg: '#19202E',
          borderColor: 'rgba(255, 255, 255, 0.07)',
        },
        Layout: {
          headerBg: '#0F131C',
          siderBg: '#0F131C',
          bodyBg: '#0B0E14',
          headerHeight: 56,
          headerPadding: 0,
        },
        Menu: {
          darkItemBg: 'transparent',
          darkItemHoverBg: 'rgba(255, 255, 255, 0.05)',
          darkSubMenuItemBg: 'transparent',
          darkItemSelectedBg: activeBgColorDark,
          darkItemSelectedColor: '#FFFFFF',
          darkItemColor: 'rgba(148, 163, 184, 0.88)',
          darkItemHoverColor: '#F8FAFC',
          darkPopupBg: '#151A24',
          itemBorderRadius: 8,
          itemMarginInline: 8,
          itemHeight: 38,
        },
        Card: {
          colorBgContainer: '#151A24',
          headerBg: 'transparent',
          borderRadiusLG: 12,
        },
        Tabs: {
          cardBg: '#11151E',
          inkBarColor: colorPrimary,
          itemSelectedColor: '#F8FAFC',
          itemHoverColor: '#F8FAFC',
        },
        Button: {
          primaryShadow: 'none',
          dangerShadow: 'none',
          defaultBg: 'rgba(255, 255, 255, 0.03)',
          defaultBorderColor: 'rgba(255, 255, 255, 0.12)',
        },
        Input: {
          colorBgContainer: '#0F131C',
        },
        Select: {
          colorBgContainer: '#0F131C',
          colorBgElevated: '#1A202C',
        },
        Modal: {
          contentBg: '#151A24',
          headerBg: '#151A24',
        },
        Drawer: {
          colorBgElevated: '#151A24',
        },
        Segmented: {
          trackBg: 'rgba(255, 255, 255, 0.04)',
          itemSelectedBg: 'rgba(255, 255, 255, 0.12)',
          itemColor: 'rgba(148, 163, 184, 0.85)',
          itemHoverColor: '#F8FAFC',
          itemSelectedColor: '#FFFFFF',
          itemHoverBg: 'rgba(255, 255, 255, 0.07)',
        },
        Alert: {
          colorSuccessBg: 'rgba(16, 185, 129, 0.1)',
          colorSuccessBorder: 'rgba(16, 185, 129, 0.25)',
          colorInfoBg: 'rgba(99, 102, 241, 0.12)',
          colorInfoBorder: 'rgba(99, 102, 241, 0.28)',
          colorWarningBg: 'rgba(245, 158, 11, 0.1)',
          colorWarningBorder: 'rgba(245, 158, 11, 0.25)',
          colorErrorBg: 'rgba(239, 68, 68, 0.1)',
          colorErrorBorder: 'rgba(239, 68, 68, 0.25)',
          borderRadiusLG: 10,
        },
      },
    },
    light: {
      algorithm: theme.defaultAlgorithm,
      cssVar: true,
      token: {
        fontFamily,
        colorText: '#0F172A',
        colorTextHeading: '#0F172A',
        colorTextSecondary: '#475569',
        colorTextDescription: '#64748B',
        colorTextTertiary: '#94A3B8',
        colorSplit: 'rgba(15, 23, 42, 0.07)',
        colorPrimary: colorPrimary,
        colorLink: colorPrimary,
        borderRadius: 8,
        borderRadiusLG: 12,
        borderRadiusSM: 6,
        fontSize: 14,
        colorBgLayout: '#F8FAFC',
        colorBgContainer: '#FFFFFF',
        colorBgElevated: '#FFFFFF',
        colorFillAlter: '#F8FAFC',
        colorFillQuaternary: 'rgba(15, 23, 42, 0.03)',
        controlItemBgHover: 'rgba(15, 23, 42, 0.045)',
        controlItemBgActive: activeBgColorLight,
        controlItemBgActiveHover: hoverAndActiveBgColorLight,
        colorBorder: '#E2E8F0',
        colorBorderSecondary: '#EEF2F6',
        controlOutline: 'none',
        boxShadow: '0 4px 16px -2px rgba(15, 23, 42, 0.06), 0 2px 4px -2px rgba(15, 23, 42, 0.04)',
        boxShadowSecondary: '0 10px 28px -4px rgba(15, 23, 42, 0.08), 0 4px 10px -2px rgba(15, 23, 42, 0.04)',
      },
      components: {
        Breadcrumb: {
          linkHoverColor: colorPrimary,
        },
        Table: {
          headerBg: '#F8FAFC',
          rowHoverBg: '#F8FAFC',
          bodySortBg: '#F8FAFC',
          headerSortActiveBg: '#F1F5F9',
          headerSortHoverBg: '#F1F5F9',
          fixedHeaderSortActiveBg: '#F1F5F9',
          footerBg: '#F8FAFC',
          borderColor: '#EEF2F6',
        },
        Layout: {
          headerBg: '#FFFFFF',
          siderBg: '#F7F8FA',
          bodyBg: '#FFFFFF',
          headerHeight: 56,
          headerPadding: 0,
        },
        Card: {
          borderRadiusLG: 12,
        },
        Tabs: {
          cardBg: '#FFFFFF',
        },
        Menu: {
          itemBg: 'transparent',
          subMenuItemBg: 'transparent',
          itemActiveBg: activeBgColorLight,
          itemSelectedBg: activeBgColorLight,
          itemSelectedColor: colorPrimary,
          itemHoverBg: 'rgba(15, 23, 42, 0.045)',
          itemColor: '#475569',
          itemHoverColor: '#0F172A',
          itemBorderRadius: 8,
          itemMarginInline: 8,
          itemHeight: 38,
        },
        Button: {
          primaryShadow: 'none',
          dangerShadow: 'none',
        },
        QRCode: {
          colorBgContainer: '#FFFFFF',
          colorBgMask: 'rgba(255, 255, 255, 0.75)',
        },
        Tag: {
          defaultBg: '#F8FAFC',
          defaultColor: '#334155',
        },
      }
    }
  }), [colorPrimary, activeBgColorDark, hoverAndActiveBgColorDark, activeBgColorLight, hoverAndActiveBgColorLight])

  setMessageApi(api)

  return (
    <ConfigProvider
      locale={language === 'zh' ? zhCN : enUS}
      theme={themeConfig[themeValue]}
      renderEmpty={() => (<NoDataEmpty />)}
    >
      <AntdApp>
        <AuthProvider>
          <DomainProvider>
            {contextHolder}
            <RouterProvider
              router={router}
            />
          </DomainProvider>
        </AuthProvider>
      </AntdApp>
    </ConfigProvider>
  );
}

export default App;
