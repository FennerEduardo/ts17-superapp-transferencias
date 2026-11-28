import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi, type Mock } from 'vitest';
import { TransferStore } from './transfer.store';
import { TRANSFER_CLIENT } from '../api/transfer-client.token';

describe('TransferStore', () => {
  function setup(execute: Mock) {
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection(), { provide: TRANSFER_CLIENT, useValue: { execute } }] });
    return TestBed.inject(TransferStore);
  }

  it('records the event returned by the backend', async () => {
    const result = { type: 'TransferSent', aggregateId: 'agg-1', version: 1 };
    const store = setup(vi.fn().mockResolvedValue(result));
    await store.execute('agg-1', 'send_transfer');
    expect(store.events()).toEqual([result]);
    expect(store.error()).toBeNull();
  });

  it('keeps the error message when the command fails', async () => {
    const store = setup(vi.fn().mockRejectedValue(new Error('Command id is required')));
    await store.execute('agg-1', 'send_transfer');
    expect(store.error()).toBe('Command id is required');
  });

  it('loads the items the API reads', async () => {
    const list = vi.fn().mockResolvedValue({ items: [{ id: 'agg-1', state: 'PENDING', version: 1 }], page: 1, size: 20, total: 1 });
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection(), { provide: TRANSFER_CLIENT, useValue: { list } }] });
    const store = TestBed.inject(TransferStore);
    await store.load();
    expect(store.items().map(i => i.id)).toEqual(['agg-1']);
    expect(store.total()).toBe(1);
  });
});
