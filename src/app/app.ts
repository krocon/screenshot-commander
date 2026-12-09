import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { CaptureOverlay } from './capture/capture-overlay';
import { Backend } from './core/backend/backend';
import { Editor } from './editor/editor';

/** Every window loads the same bundle; its role decides which UI it shows. */
@Component({
  selector: 'app-root',
  imports: [CaptureOverlay, Editor],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (kind === 'overlay') {
      <app-capture-overlay />
    } @else {
      <app-editor />
    }
  `,
})
export class App {
  protected readonly kind = inject(Backend).windowKind;
}
