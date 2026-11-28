import { AccountAggregate, DomainValidationError } from './account.aggregate';

describe('AccountAggregate', () => {
  it('starts in the initial state with no events', () => {
    const aggregate = new AccountAggregate('agg-1');
    expect(aggregate.state).toBe('PENDING');
    expect(aggregate.version).toBe(0);
    expect(aggregate.pendingEvents).toHaveLength(0);
  });

  it('rejects an aggregate without id', () => {
    expect(() => new AccountAggregate('')).toThrow(DomainValidationError);
  });

  it('openAccount records AccountOpened and bumps the version', () => {
    const aggregate = new AccountAggregate('agg-1');
    const event = aggregate.openAccount({ id: 'agg-1', payload: { source: 'test' } });
    expect(event.type).toBe('AccountOpened');
    expect(event.version).toBe(1);
    expect(aggregate.version).toBe(1);
    expect(aggregate.pendingEvents).toEqual([event]);
  });

  it('openAccount rejects a command without id', () => {
    const aggregate = new AccountAggregate('agg-1');
    expect(() => aggregate.openAccount({ id: '' })).toThrow(DomainValidationError);
    expect(aggregate.pendingEvents).toHaveLength(0);
  });
});
