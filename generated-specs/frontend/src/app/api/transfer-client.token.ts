import { InjectionToken } from '@angular/core';
import { createTransferClient, TransferClient } from './transfer-client';

/** Swap the API client per environment or in tests. */
export const TRANSFER_CLIENT = new InjectionToken<TransferClient>('TransferClient', {
  providedIn: 'root',
  factory: () => createTransferClient()
});
