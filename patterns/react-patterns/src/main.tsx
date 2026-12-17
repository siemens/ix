import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter, Routes, Route } from 'react-router-dom';
import '@siemens/ix/dist/siemens-ix/siemens-ix.css';
import { corporateThemeAvailable } from './generated/corporate-theme-availability';

import Index from './routes/index';
import AiChat from './routes/ai-chat/ai-chat';
import AiChatAiSdk from './routes/ai-chat-ai-sdk/ai-chat-ai-sdk';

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

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HashRouter>
      <Routes>
        <Route path="/" element={<Index />} />
        <Route path="/ai-chat" element={<AiChat />} />
        <Route path="/ai-chat-ai-sdk" element={<AiChatAiSdk />} />
      </Routes>
    </HashRouter>
  </StrictMode>
);
