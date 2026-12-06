import { describe, expect, it } from 'vitest';
import { guardDecision, type SessionState } from './session';

const base: SessionState = { status: 'ready', user: { id: 'u', name: '', email: '' }, messes: [], messId: null, role: null };

describe('guardDecision', () => {
  it('sends signed-out users to login', () => expect(guardDecision({ ...base, status: 'out' })).toBe('login'));
  it('waits while loading', () => expect(guardDecision({ ...base, status: 'loading' })).toBe('wait'));
  it('blocks members', () => {
    expect(guardDecision({ ...base, messes: [{ id: 'm' } as any], messId: 'm', role: 'MEMBER' })).toBe('no-access');
  });
  it('blocks a user with no mess', () => expect(guardDecision(base)).toBe('no-access'));
  it('lets managers and owners in', () => {
    expect(guardDecision({ ...base, messes: [{ id: 'm' } as any], messId: 'm', role: 'MANAGER' })).toBe('allow');
    expect(guardDecision({ ...base, messes: [{ id: 'm' } as any], messId: 'm', role: 'OWNER' })).toBe('allow');
  });
  it('waits until the role of the picked mess is known', () => {
    expect(guardDecision({ ...base, messes: [{ id: 'm' } as any], messId: null })).toBe('wait');
  });
});
