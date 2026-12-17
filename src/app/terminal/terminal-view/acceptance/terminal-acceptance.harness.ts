import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { NEVER, of } from 'rxjs';
import { ActivityDataService } from '../../../activity/services/activity-data.service';
import { TerminalViewComponent } from '../terminal-view.component';

export function silentActivity(): unknown {
  return {
    getActivity: () => of({ events: [], dropped: 0 }),
    subscribeEvents: () => NEVER,
  };
}

export async function setupTerminalView(activity: unknown = silentActivity()): Promise<{
  fixture: ComponentFixture<TerminalViewComponent>;
  http: HttpTestingController;
}> {
  await TestBed.configureTestingModule({
    imports: [TerminalViewComponent],
    providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      provideRouter([]),
      { provide: ActivityDataService, useValue: activity },
    ],
  }).compileComponents();
  const fixture = TestBed.createComponent(TerminalViewComponent);
  return { fixture, http: TestBed.inject(HttpTestingController) };
}
