import { themes as prismThemes } from 'prism-react-renderer';
import type { Config } from '@docusaurus/types';
import type * as Preset from '@docusaurus/preset-classic';

// This runs in Node.js - Don't use client-side code here (browser APIs, JSX...)

const config: Config = {
  title: 'Atlas',
  tagline: '身份认证与授权接入指南',
  favicon: 'img/favicon.ico',

  // Future flags, see https://docusaurus.io/docs/api/docusaurus-config#future
  future: {
    v4: true, // Improve compatibility with the upcoming Docusaurus v4
  },

  // Set the production url of your site here
  url: 'https://atlas-docs.ys0921.top:4443',
  // Set the /<baseUrl>/ pathname under which your site is served
  // For GitHub pages deployment, it is often '/<projectName>/'
  baseUrl: '/',

  // GitHub pages deployment config.
  // If you aren't using GitHub pages, you don't need these.
  organizationName: 'atlas', // Usually your GitHub org/user name.
  projectName: 'atlas-docs', // Usually your repo name.

  onBrokenLinks: 'throw',

  themes: [
    '@docusaurus/theme-mermaid',
  ],

  markdown: {
    mermaid: true,
  },

  // Even if you don't use internationalization, you can use this field to set
  // useful metadata like html lang. For example, if your site is Chinese, you
  // may want to replace "en" with "zh-Hans".
  i18n: {
    defaultLocale: 'zh-Hans',
    locales: ['zh-Hans'],
  },

  presets: [
    [
      'classic',
      {
        docs: {
          sidebarPath: './sidebars.ts',
        },
        blog: false,
        theme: {
          customCss: './src/css/custom.css',
        },
      } satisfies Preset.Options,
    ],
  ],

  themeConfig: {
    // Replace with your project's social card
    image: 'img/docusaurus-social-card.jpg',
    colorMode: {
      respectPrefersColorScheme: true,
    },
    navbar: {
      title: 'Atlas',
      logo: {
        alt: 'Atlas',
        src: 'img/logo.svg',
      },
      items: [
        {to: '/docs/start', label: '接入指南', position: 'left'},
        {to: '/docs/oauth2/oidc', label: 'OIDC', position: 'left'},
        {to: '/docs/oauth2/authorization-code', label: 'OAuth 2.0', position: 'left'},
        {to: '/docs/saml2', label: 'SAML', position: 'left'},
        {to: '/docs/cas', label: 'CAS', position: 'left'},
        {to: '/docs/oauth2/qr-code-login', label: '扫码登录', position: 'left'},
        {to: '/docs/oauth2/device-code', label: '设备码授权', position: 'left'},
        {
          href: 'https://github.com/yyyyyyyysssss/atlas',
          label: 'GitHub',
          position: 'right',
        },
      ],
    },
    footer: {
      style: 'dark',
      links: [
        {
          title: '接入指南',
          items: [
            {
              label: '选择接入协议',
              to: '/docs/start',
            },
            {
              label: '扫码登录',
              to: '/docs/oauth2/qr-code-login',
            },
          ],
        },
        {
          title: '更多',
          items: [
            {
              label: 'GitHub',
              href: 'https://github.com/yyyyyyyysssss/atlas',
            },
          ],
        },
      ],
      copyright: `Copyright © ${new Date().getFullYear()} Atlas, Inc. Built with Docusaurus.`,
    },
    prism: {
      theme: prismThemes.github,
      darkTheme: prismThemes.dracula,
    },
  } satisfies Preset.ThemeConfig,
};

export default config;
