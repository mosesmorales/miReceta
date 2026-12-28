import { httpResource } from '@angular/common/http';
import { Component, computed } from '@angular/core';
import type { paths } from '../../core/api/schema';
import { APP_NAME } from '../../core/app-name';

type Health = paths['/health']['get']['responses']['200']['content']['application/json'];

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
