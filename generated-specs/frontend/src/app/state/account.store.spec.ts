import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi, type Mock } from 'vitest';
import { AccountStore } from './account.store';
import { ACCOUNT_CLIENT } from '../api/account-client.token';

describe('AccountStore', () => {
  function setup(execute: Mock) {
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection(), { provide: ACCOUNT_CLIENT, useValue: { execute } }] });
    return TestBed.inject(AccountStore);
  }

  it('records the event returned by the backend', async () => {
    const result = { type: 'AccountOpened', aggregateId: 'agg-1', version: 1 };
    const store = setup(vi.fn().mockResolvedValue(result));
    await store.execute('agg-1', 'open_account');
    expect(store.events()).toEqual([result]);
    expect(store.error()).toBeNull();
  });

  it('keeps the error message when the command fails', async () => {
    const store = setup(vi.fn().mockRejectedValue(new Error('Command id is required')));
    await store.execute('agg-1', 'open_account');
    expect(store.error()).toBe('Command id is required');
  });

  it('loads the items the API reads', async () => {
    const list = vi.fn().mockResolvedValue({ items: [{ id: 'agg-1', state: 'PENDING', version: 1 }], page: 1, size: 20, total: 1 });
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection(), { provide: ACCOUNT_CLIENT, useValue: { list } }] });
    const store = TestBed.inject(AccountStore);
    await store.load();
    expect(store.items().map(i => i.id)).toEqual(['agg-1']);
    expect(store.total()).toBe(1);
  });
});
