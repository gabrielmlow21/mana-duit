import type { StorybookConfig } from '@storybook/react-vite'

// Components on their own, without the Worker: Storybook uses its own Vite
// config (React + Tailwind only), not the app's Cloudflare/TanStack Start one.
const config: StorybookConfig = {
  stories: ['../src/**/*.stories.tsx'],
  addons: ['@storybook/addon-a11y'],
  // Nothing about the project is sent to Storybook's servers.
  core: { disableTelemetry: true },
  framework: {
    name: '@storybook/react-vite',
    options: { builder: { viteConfigPath: '.storybook/vite.config.ts' } },
  },
}

export default config
