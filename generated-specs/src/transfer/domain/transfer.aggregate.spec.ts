import { TransferAggregate, DomainValidationError } from './transfer.aggregate';

describe('TransferAggregate', () => {
  it('starts in the initial state with no events', () => {
    const aggregate = new TransferAggregate('agg-1');
    expect(aggregate.state).toBe('PENDING');
    expect(aggregate.version).toBe(0);
    expect(aggregate.pendingEvents).toHaveLength(0);
  });

  it('rejects an aggregate without id', () => {
    expect(() => new TransferAggregate('')).toThrow(DomainValidationError);
  });

  it('sendTransfer records TransferSent and bumps the version', () => {
    const aggregate = new TransferAggregate('agg-1');
    const event = aggregate.sendTransfer({ id: 'agg-1', payload: { source: 'test' } });
    expect(event.type).toBe('TransferSent');
    expect(event.version).toBe(1);
    expect(aggregate.version).toBe(1);
    expect(aggregate.pendingEvents).toEqual([event]);
  });

  it('sendTransfer rejects a command without id', () => {
    const aggregate = new TransferAggregate('agg-1');
    expect(() => aggregate.sendTransfer({ id: '' })).toThrow(DomainValidationError);
    expect(aggregate.pendingEvents).toHaveLength(0);
  });
});
