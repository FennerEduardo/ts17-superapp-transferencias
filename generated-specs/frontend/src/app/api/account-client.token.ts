import { InjectionToken } from '@angular/core';
import { createAccountClient, AccountClient } from './account-client';

/** Swap the API client per environment or in tests. */
export const ACCOUNT_CLIENT = new InjectionToken<AccountClient>('AccountClient', {
  providedIn: 'root',
  factory: () => createAccountClient()
});
