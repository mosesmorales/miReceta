import { bootstrapApplication } from '@angular/platform-browser';
import { registerOfflinePage } from './app/core/install/register-offline-page';
import { appConfig } from './app/app.config';
import { App } from './app/app';

bootstrapApplication(App, appConfig).catch((err) => console.error(err));
registerOfflinePage();
