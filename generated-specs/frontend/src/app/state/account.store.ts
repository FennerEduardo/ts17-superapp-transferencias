import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { CommandName, CommandResult, AccountItem } from '../api/account-client';
import { ACCOUNT_CLIENT } from '../api/account-client.token';

interface AccountStateModel {
  events: CommandResult[];
  items: AccountItem[];
  total: number;
  loading: boolean;
  error: string | null;
}

const newKey = () => globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2);

export const AccountStore = signalStore(
  { providedIn: 'root' },
  withState<AccountStateModel>({ events: [], items: [], total: 0, loading: false, error: null }),
  withMethods((store, client = inject(ACCOUNT_CLIENT)) => ({
    /** Reads the tenant's SuperApp savings accounts aggregates (the List query). */
    async load(filters: Record<string, string> = {}): Promise<void> {
      try {
        const page = await client.list(filters);
        patchState(store, { items: page.items, total: page.total, error: null });
      } catch (err) {
        patchState(store, { error: err instanceof Error ? err.message : 'Request failed' });
      }
    },
    async execute(id: string, command: CommandName, payload?: Record<string, unknown>): Promise<void> {
      patchState(store, { loading: true, error: null });
      try {
        const event = await client.execute(id, command, payload, { idempotencyKey: newKey() });
        patchState(store, { events: [...store.events(), event], loading: false });
      } catch (err) {
        patchState(store, { loading: false, error: err instanceof Error ? err.message : 'Request failed' });
      }
    },
    /** Applies an event pushed by the backend (SignalR). */
    receive(event: CommandResult): void {
      patchState(store, { events: [...store.events(), event] });
    }
  }))
);
