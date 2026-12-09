import { bootstrapApplication } from '@angular/platform-browser';

import { App } from './app/app';
import { appConfig } from './app/app.config';
import { Backend } from './app/core/backend/backend';
import { TauriBackend, isTauri } from './app/core/backend/tauri-backend';

async function createBackend(): Promise<Backend> {
  if (isTauri()) {
    return new TauriBackend();
  }
  // Plain browser (development): load the stand-in on demand so it is not
  // part of what the desktop app executes.
  const { DemoBackend } = await import('./app/core/backend/demo-backend');
  return new DemoBackend();
}

createBackend()
  .then((backend) => {
    document.documentElement.dataset['window'] = backend.windowKind;
    return bootstrapApplication(App, {
      ...appConfig,
      providers: [...appConfig.providers, { provide: Backend, useValue: backend }],
    });
  })
  .catch((error) => console.error(error));
