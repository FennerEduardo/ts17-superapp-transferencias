import { Component } from '@angular/core';
import { SignInComponent } from './sign-in.component';
import { AccountPanelComponent } from './account-panel.component';
import { TransferPanelComponent } from './transfer-panel.component';

/** The sign-in and the panel of every feature of the service. */
@Component({
  selector: 'app-root',
  standalone: true,
  imports: [SignInComponent, AccountPanelComponent, TransferPanelComponent],
  template: `
    <app-sign-in />
    <app-account-panel />
    <app-transfer-panel />
  `
})
export class AppComponent {}
