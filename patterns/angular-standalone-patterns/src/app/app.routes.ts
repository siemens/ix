import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: 'ai-chat',
    loadComponent: () => import('../routes/ai-chat/ai-chat').then((m) => m.AiChat),
  },
];
