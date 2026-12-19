import { describe, expect, it } from 'vitest';
import { calculateMonth, roundHalfAway } from './calc';
import type { Member } from './types';

const mk = (id: string, role: Member['role'] = 'MEMBER'): Member => ({
  id, userId: id, name: id, email: '', phone: '', role, roomId: null, joinDate: '2026-01-01', leaveDate: null, isActive: true,
});
const mess = {
  id: 'm', name: 'M', address: '',
  settings: {
    rateMode: 'calculated' as const, fixedRate: 50, guestMealWeight: 1,
    defaultBreakfast: 0, defaultLunch: 1, defaultDinner: 1,
  },
};
const meal = (memberId: string, v: number) => ({ memberId, date: '2026-12-01', breakfast: v, lunch: v, dinner: v, guest: 0, locked: false });

describe('calculateMonth', () => {
  it('rate = approved bazar / total meals; pending bazar is ignored', () => {
    const s = calculateMonth({
      month: '2026-12', mess, members: [mk('a', 'MANAGER'), mk('b')], rooms: [],
      meals: [meal('a', 1), meal('b', 1)],
      bazar: [
        { id: '1', date: '2026-12-01', amount: 600, category: 'rice', note: '', boughtByMemberId: 'a', boughtByName: 'a', status: 'approved', paidFromFund: false },
        { id: '2', date: '2026-12-01', amount: 999, category: 'fish', note: '', boughtByMemberId: 'b', boughtByName: 'b', status: 'pending', paidFromFund: false },
      ],
      deposits: [], shared: [],
    });
    expect(s.totalBazar).toBe(600);
    expect(s.totalMeals).toBe(6);
    expect(s.effectiveMealRate).toBe(100);
  });

  it('own-pocket bazar credits the buyer, fund bazar does not', () => {
    const base = { month: '2026-12', mess, members: [mk('a', 'MANAGER'), mk('b')], rooms: [], meals: [meal('a', 1), meal('b', 1)], deposits: [], shared: [] };
    const bz = (fund: boolean) => [{ id: '1', date: '2026-12-02', amount: 600, category: 'rice' as const, note: '', boughtByMemberId: 'b', boughtByName: 'b', status: 'approved' as const, paidFromFund: fund }];
    const own = calculateMonth({ ...base, bazar: bz(false) });
    const fund = calculateMonth({ ...base, bazar: bz(true) });
    expect(own.statements.find((x) => x.memberId === 'b')!.bazarPaid).toBe(600);
    expect(fund.statements.find((x) => x.memberId === 'b')!.bazarPaid).toBe(0);
    expect(own.totalDeposits).toBe(600);
    expect(fund.totalDeposits).toBe(0);
  });

  it('rounding leftover lands on the manager so costs add up', () => {
    const s = calculateMonth({
      month: '2026-12', mess, members: [mk('a', 'MANAGER'), mk('b'), mk('c')], rooms: [],
      meals: [meal('a', 1), meal('b', 1), meal('c', 1)],
      bazar: [{ id: '1', date: '2026-12-01', amount: 100, category: 'rice', note: '', boughtByMemberId: 'a', boughtByName: 'a', status: 'approved', paidFromFund: false }],
      deposits: [], shared: [],
    });
    const cost = s.statements.reduce((t, x) => t + x.totalCost, 0);
    expect(cost).toBeCloseTo(100, 6);
  });

  it('deductions (negative deposits) reduce the balance; pending deposits do not count', () => {
    const s = calculateMonth({
      month: '2026-12', mess, members: [mk('a', 'MANAGER')], rooms: [], meals: [], bazar: [], shared: [],
      deposits: [
        { id: '1', memberId: 'a', memberName: 'a', date: '2026-12-01', amount: 1000, method: 'Cash', reference: '', note: '', status: 'confirmed', recordedByName: '' },
        { id: '2', memberId: 'a', memberName: 'a', date: '2026-12-02', amount: -200, method: 'Cash', reference: '', note: '', status: 'confirmed', recordedByName: '' },
        { id: '3', memberId: 'a', memberName: 'a', date: '2026-12-03', amount: 500, method: 'bKash', reference: '', note: '', status: 'pending', recordedByName: '' },
      ],
    });
    expect(s.statements[0].netBalance).toBe(800);
  });

  it('roundHalfAway matches Dart for negatives', () => {
    expect(roundHalfAway(2.5)).toBe(3);
    expect(roundHalfAway(-2.5)).toBe(-3);
  });
});
