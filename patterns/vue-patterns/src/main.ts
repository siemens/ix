import '@siemens/ix/dist/siemens-ix/siemens-ix.css';

import { ixPlugin } from '@siemens/ix-vue';
import { createApp } from 'vue';
import { createRouter, createWebHashHistory } from 'vue-router';
import App from './App.vue';
import { corporateThemeAvailable } from './generated/corporate-theme-availability';

const getQueryParamsFromHash = () => {
  const [, queryString] = window.location.hash.split('?');
  return new URLSearchParams(queryString ?? '');
};

const applyThemeFromQueryParams = () => {
  const queryParams = getQueryParamsFromHash();
  const rawTheme = queryParams.get('theme');
  const rawColorSchema = queryParams.get('colorSchema');

  const fallbackTheme = corporateThemeAvailable ? 'brand' : 'community';
  const resolvedTheme =
    rawTheme === 'brand' && !corporateThemeAvailable
      ? 'community'
      : rawTheme ?? fallbackTheme;

  document.documentElement.setAttribute('data-ix-theme', resolvedTheme);

  document.documentElement.setAttribute(
    'data-ix-color-schema',
    rawColorSchema ?? 'system'
  );
};

const ensureCorporateThemeLoaded = () => {
  if (!corporateThemeAvailable) {
    return Promise.resolve();
  }

  const href = `${import.meta.env.BASE_URL}brand-theme.css`;
  const alreadyLoaded = document.querySelector<HTMLLinkElement>(
    `link[data-ix-corporate-theme="true"]`
  );

  if (alreadyLoaded?.sheet) {
    return Promise.resolve();
  }

  if (alreadyLoaded) {
    return new Promise<void>((resolve) => {
      alreadyLoaded.addEventListener('load', () => resolve(), { once: true });
      alreadyLoaded.addEventListener('error', () => resolve(), { once: true });
    });
  }

  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = href;
  link.dataset.ixCorporateTheme = 'true';

  const themeLoadPromise = new Promise<void>((resolve) => {
    link.addEventListener('load', () => resolve(), { once: true });
    link.addEventListener('error', () => resolve(), { once: true });
  });

  document.head.appendChild(link);

  return themeLoadPromise;
};

const syncPreviewFrameState = () => {
  applyThemeFromQueryParams();
  void ensureCorporateThemeLoaded();
};

syncPreviewFrameState();
window.addEventListener('hashchange', syncPreviewFrameState);

const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', component: () => import('./routes/index.vue') },
    {
      path: '/ai-chat',
      component: () => import('./routes/ai-chat/ai-chat.vue'),
    },
    {
      path: '/ai-chat-ai-sdk',
      component: () => import('./routes/ai-chat-ai-sdk/ai-chat-ai-sdk.vue'),
    },
  ],
});

const app = createApp(App);
app.use(ixPlugin);
app.use(router);
app.mount('#root');
