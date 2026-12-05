import { bootstrapApplication } from '@angular/platform-browser';

import { AppShellComponent } from './app/app-shell/app-shell.component';
import { appConfig } from './app/app.config';

bootstrapApplication(AppShellComponent, appConfig).catch((error: unknown) => {
  // Frontera de arranque: se registra el fallo de bootstrap sin silenciarlo.
  console.error('No se pudo arrancar la vista de Intents.', error);
});
