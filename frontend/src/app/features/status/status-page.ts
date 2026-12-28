import { httpResource } from '@angular/common/http';
import { Component, computed } from '@angular/core';
import { APP_NAME } from '../../core/app-name';

interface Health {
  status: 'ok' | 'error';
  checks: { database: 'ok' | 'error'; storage: 'ok' | 'error' };
  database_version: string | null;
  database_time: string | null;
}

/** Temporary home page: proves that Angular, Laravel, Neon and the bucket talk to each other. */
@Component({
  selector: 'app-status-page',
  templateUrl: './status-page.html',
})
export class StatusPage {
  protected readonly appName = APP_NAME;
  protected readonly health = httpResource<Health>(() => '/api/health');
  protected readonly ready = computed(
    () => this.health.hasValue() && this.health.value().status === 'ok',
  );
}
