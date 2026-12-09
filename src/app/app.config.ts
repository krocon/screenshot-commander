import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';

/** Zoneless by default: change detection is driven by signals and events. */
export const appConfig: ApplicationConfig = {
  providers: [provideBrowserGlobalErrorListeners()],
};
