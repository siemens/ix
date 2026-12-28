import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: 'ai-chat',
    loadComponent: () => import('../routes/ai-chat/ai-chat').then((m) => m.AiChat),
  },
  {
    path: 'ai-chat-ai-sdk',
    loadComponent: () =>
      import('../routes/ai-chat-ai-sdk/ai-chat-ai-sdk').then((m) => m.AiChatAiSdk),
  },
];
