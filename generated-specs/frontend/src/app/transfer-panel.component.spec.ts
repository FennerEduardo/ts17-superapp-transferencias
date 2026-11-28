import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';
import { TransferPanelComponent } from './transfer-panel.component';
import { TRANSFER_CLIENT } from './api/transfer-client.token';

const emptyPage = { items: [], page: 1, size: 20, total: 0 };

describe('TransferPanelComponent', () => {
  it('executes a command and lists the resulting event', async () => {
    const execute = vi.fn().mockResolvedValue({ type: 'TransferSent', aggregateId: 'agg-1', version: 1 });
    TestBed.configureTestingModule({ imports: [TransferPanelComponent], providers: [provideZonelessChangeDetection(), { provide: TRANSFER_CLIENT, useValue: { execute, list: vi.fn().mockResolvedValue(emptyPage) } }] });
    const fixture = TestBed.createComponent(TransferPanelComponent);
    fixture.detectChanges();

    const input: HTMLInputElement = fixture.nativeElement.querySelector('[data-test="aggregate-id"]');
    input.value = 'agg-1';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    fixture.nativeElement.querySelector('[data-test="send_transfer"]').click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('TransferSent v1');
    expect(execute).toHaveBeenCalledWith('agg-1', 'send_transfer', expect.any(Object), expect.objectContaining({ idempotencyKey: expect.any(String) }));
  });

  it('shows the items the API reads', async () => {
    const list = vi.fn().mockResolvedValue({ items: [{ id: 'agg-9', state: 'PENDING', version: 2 }], page: 1, size: 20, total: 1 });
    TestBed.configureTestingModule({ imports: [TransferPanelComponent], providers: [provideZonelessChangeDetection(), { provide: TRANSFER_CLIENT, useValue: { list } }] });
    const fixture = TestBed.createComponent(TransferPanelComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-test="item-agg-9"]').textContent).toContain('agg-9');
  });

  it('disables commands until an aggregate id is entered', () => {
    TestBed.configureTestingModule({ imports: [TransferPanelComponent], providers: [provideZonelessChangeDetection(), { provide: TRANSFER_CLIENT, useValue: { execute: vi.fn(), list: vi.fn().mockResolvedValue(emptyPage) } }] });
    const fixture = TestBed.createComponent(TransferPanelComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-test="send_transfer"]').disabled).toBe(true);
  });
});
