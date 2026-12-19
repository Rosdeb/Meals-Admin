import { http } from './api';
import type {
  Bazar, Closing, Deposit, MealEntry, MealRequest, Member, Mess, Room, Shared, Statement,
} from './types';

const half = (v: unknown) => (Number(v ?? 0) || 0) / 2;
const taka = (v: unknown) => (Number(v ?? 0) || 0) / 100;
const day = (v: unknown) => String(v ?? '').slice(0, 10);
export const toPaisa = (taka: number) => Math.round(taka * 100);

export const mapMess = (j: any): Mess => ({
  id: String(j.id ?? ''),
  name: j.name ?? '',
  address: j.address ?? '',
  settings: {
    rateMode: j.settings?.rateMode === 'fixed' ? 'fixed' : 'calculated',
    fixedRate: Number(j.settings?.fixedRate ?? 50),
    guestMealWeight: Number(j.settings?.guestMealWeight ?? 1),
    defaultBreakfast: Number(j.settings?.defaultBreakfast ?? 0),
    defaultLunch: Number(j.settings?.defaultLunch ?? 1),
    defaultDinner: Number(j.settings?.defaultDinner ?? 1),
  },
});
export const mapRoom = (j: any): Room => ({ id: j.id, name: j.name ?? '', rent: taka(j.rentPaisa), capacity: j.capacity ?? 1 });
export const mapMember = (j: any): Member => ({
  id: j.id, userId: j.userId ?? '', name: j.name ?? '', email: j.email ?? '', phone: j.phone ?? '',
  role: j.role ?? 'MEMBER', roomId: j.roomId ?? null, joinDate: day(j.joinDate), leaveDate: j.leaveDate ? day(j.leaveDate) : null,
  isActive: j.isActive ?? true,
});
export const mapMeal = (j: any): MealEntry => ({
  memberId: j.memberId, date: day(j.mealDate), breakfast: half(j.breakfastHalf), lunch: half(j.lunchHalf),
  dinner: half(j.dinnerHalf), guest: half(j.guestHalf), locked: !!j.locked,
});
export const mapBazar = (j: any): Bazar => ({
  id: j.id, date: day(j.date), amount: taka(j.amountPaisa), category: j.category ?? 'other', note: j.note ?? '',
  boughtByMemberId: j.boughtByMemberId ?? '', boughtByName: j.boughtByName ?? '',
  status: String(j.status ?? 'APPROVED').toLowerCase() as Bazar['status'], paidFromFund: !!j.paidFromFund,
});
export const mapDeposit = (j: any): Deposit => ({
  id: j.id, memberId: j.memberId, memberName: j.memberName ?? '', date: day(j.date), amount: taka(j.amountPaisa),
  method: j.method ?? 'Cash', reference: j.reference ?? '', note: j.note ?? '',
  status: String(j.status ?? 'CONFIRMED').toLowerCase() as Deposit['status'], recordedByName: j.recordedByName ?? '',
});
export const mapShared = (j: any): Shared => ({
  id: j.id, month: j.month ?? '', title: j.title ?? '', amount: taka(j.amountPaisa),
  splitRule: j.splitRule ?? 'equal', selectedMemberIds: j.selectedMemberIds ?? [],
});
export const mapRequest = (j: any): MealRequest => ({
  id: j.id, memberId: j.memberId, memberName: j.memberName ?? '', date: day(j.date),
  breakfast: half(j.breakfastHalf), lunch: half(j.lunchHalf), dinner: half(j.dinnerHalf), guest: half(j.guestHalf), note: j.note ?? '',
});
export const mapClosing = (j: any): Closing => ({
  id: j.id, month: j.month, totalMeals: Number(j.totalMeals ?? 0), totalBazar: Number(j.totalBazar ?? 0),
  mealRate: Number(j.mealRate ?? 0), closedBy: j.closedBy ?? '', closedAt: j.closedAt ?? '',
  snapshots: (j.snapshots ?? []) as Statement[],
});

export interface MonthData {
  month: string;
  mess: Mess;
  members: Member[];
  rooms: Room[];
  meals: MealEntry[];
  bazar: Bazar[];
  deposits: Deposit[];
  shared: Shared[];
  closings: Closing[];
}

export async function loadMonth(messId: string, month: string): Promise<MonthData> {
  const b = `/messes/${messId}`;
  const [mess, members, rooms, meals, bazar, deposits, shared, closings] = await Promise.all([
    http.get<any>(b),
    http.get<any[]>(`${b}/members`, { includeInactive: true }),
    http.get<any[]>(`${b}/rooms`),
    http.get<any[]>(`${b}/meals`, { month }),
    http.get<any[]>(`${b}/bazar`, { month }),
    http.get<any[]>(`${b}/deposits`, { month }),
    http.get<any[]>(`${b}/shared-expenses`, { month }),
    http.get<any[]>(`${b}/months/closings`),
  ]);
  return {
    month,
    mess: mapMess(mess),
    members: members.map(mapMember),
    rooms: rooms.map(mapRoom),
    meals: meals.map(mapMeal),
    bazar: bazar.map(mapBazar),
    deposits: deposits.map(mapDeposit),
    shared: shared.map(mapShared),
    closings: closings.map(mapClosing),
  };
}

/** Closing balance of the latest closed month before [month] = the carry-in. */
export function previousBalances(closings: Closing[], month: string): Record<string, number> {
  let latest: Closing | null = null;
  for (const c of closings) if (c.month < month && (!latest || c.month > latest.month)) latest = c;
  const out: Record<string, number> = {};
  latest?.snapshots.forEach((s) => (out[s.memberId] = s.netBalance));
  return out;
}

export async function loadPendingRequests(messId: string): Promise<MealRequest[]> {
  const r = await http.get<any[]>(`/messes/${messId}/meal-requests`, { status: 'PENDING' });
  return r.map(mapRequest);
}

/** Valid Bangladeshi number in +8801XXXXXXXXX form; null when empty; throws when invalid. */
export function normalizePhone(input: string): string | null {
  let d = input.replace(/[\s\-()]/g, '');
  if (!d) return null;
  if (d.startsWith('+')) { /* international already */ }
  else if (d.startsWith('880')) d = `+${d}`;
  else if (d.startsWith('0')) d = `+88${d}`;
  else d = `+880${d}`;
  if (!/^\+8801[3-9]\d{8}$/.test(d)) throw new Error('INVALID_PHONE');
  return d;
}
