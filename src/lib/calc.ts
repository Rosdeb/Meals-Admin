import type { Bazar, Deposit, MealEntry, Member, Mess, Room, Shared, Statement, Summary } from './types';

/** Dart's double.roundToDouble(): halves round away from zero. */
export const roundHalfAway = (n: number) => (n < 0 ? -Math.round(-n) : Math.round(n));

interface Input {
  month: string; // YYYY-MM
  mess: Mess;
  members: Member[];
  rooms: Room[];
  meals: MealEntry[];
  bazar: Bazar[];
  deposits: Deposit[];
  shared: Shared[];
  previousBalances?: Record<string, number>;
}

/** Same rules as the mobile app, so both always show the same numbers. */
export function calculateMonth(i: Input): Summary {
  const { month, mess, members, rooms } = i;
  const prev = i.previousBalances ?? {};

  const monthBazar = i.bazar.filter((b) => b.date.startsWith(month) && b.status === 'approved');
  const totalBazar = monthBazar.reduce((s, b) => s + b.amount, 0);

  const memberMeals: Record<string, number> = {};
  members.forEach((m) => (memberMeals[m.id] = 0));
  for (const e of i.meals.filter((x) => x.date.startsWith(month))) {
    const daily = e.breakfast + e.lunch + e.dinner + e.guest * mess.settings.guestMealWeight;
    memberMeals[e.memberId] = (memberMeals[e.memberId] ?? 0) + daily;
  }
  const totalMeals = Object.values(memberMeals).reduce((s, v) => s + v, 0);

  const calculatedRate = totalMeals > 0 ? totalBazar / totalMeals : 0;
  const effectiveRate = mess.settings.rateMode === 'fixed' ? mess.settings.fixedRate : calculatedRate;

  const monthDeposits = i.deposits.filter((d) => d.date.startsWith(month) && d.status === 'confirmed');
  const memberDeposits: Record<string, number> = {};
  members.forEach((m) => (memberDeposits[m.id] = 0));
  for (const d of monthDeposits) memberDeposits[d.memberId] = (memberDeposits[d.memberId] ?? 0) + d.amount;

  // Bazar a member paid from their own pocket is credited to them. Bazar bought
  // with the pooled deposits is not (it would be counted twice).
  const bazarPaid: Record<string, number> = {};
  for (const b of monthBazar) {
    if (b.paidFromFund) continue;
    bazarPaid[b.boughtByMemberId] = (bazarPaid[b.boughtByMemberId] ?? 0) + b.amount;
  }

  const monthShared = i.shared.filter((s) => s.month === month);
  const sharedCost: Record<string, number> = {};
  const breakdown: Record<string, Record<string, number>> = {};
  members.forEach((m) => { sharedCost[m.id] = 0; breakdown[m.id] = {}; });

  const [y, mo] = month.split('-').map(Number);
  const daysInMonth = new Date(y, mo, 0).getDate();
  const monthStart = new Date(y, mo - 1, 1);
  const monthEnd = new Date(y, mo - 1, daysInMonth);
  const parse = (s: string) => { const [yy, mm, dd] = s.slice(0, 10).split('-').map(Number); return new Date(yy, mm - 1, dd); };

  for (const ex of monthShared) {
    if (ex.splitRule === 'equal') {
      const active = members.filter((m) => m.isActive);
      const per = active.length > 0 ? ex.amount / active.length : 0;
      for (const m of active) { sharedCost[m.id] += per; breakdown[m.id][ex.title] = per; }
    } else if (ex.splitRule === 'byRoomRent') {
      for (const m of members) {
        if (!m.roomId) continue;
        const room = rooms.find((r) => r.id === m.roomId) ?? { id: '', name: '', rent: 0, capacity: 1 };
        const occupants = members.filter((o) => o.roomId === m.roomId && o.isActive).length;
        const share = occupants > 0 ? room.rent / occupants : 0;
        sharedCost[m.id] += share;
        breakdown[m.id][`${ex.title} (${room.name})`] = share;
      }
    } else if (ex.splitRule === 'proratedDays') {
      let totalDays = 0;
      const presence: Record<string, number> = {};
      for (const m of members) {
        const join = parse(m.joinDate);
        const start = join > monthStart ? join.getDate() : 1;
        const leave = m.leaveDate ? parse(m.leaveDate) : null;
        const end = leave && leave < monthEnd ? leave.getDate() : daysInMonth;
        const days = Math.max(0, end - start + 1);
        presence[m.id] = days;
        totalDays += days;
      }
      for (const m of members) {
        const share = totalDays > 0 ? (ex.amount * (presence[m.id] ?? 0)) / totalDays : 0;
        sharedCost[m.id] += share;
        breakdown[m.id][ex.title] = share;
      }
    } else {
      const eligible = members.filter((m) => ex.selectedMemberIds.includes(m.id));
      const share = ex.amount / (eligible.length || 1);
      for (const m of eligible) { sharedCost[m.id] += share; breakdown[m.id][ex.title] = share; }
    }
  }

  const manager = members.find((m) => m.role === 'MANAGER' || m.role === 'OWNER') ?? members[0];
  let exactSum = 0;
  let roundedSum = 0;
  const raw: Statement[] = members.map((m) => {
    const meals = memberMeals[m.id] ?? 0;
    const rawMealCost = meals * effectiveRate;
    const shared = sharedCost[m.id] ?? 0;
    const rawCost = rawMealCost + shared;
    exactSum += rawCost;
    const rounded = roundHalfAway(rawCost);
    roundedSum += rounded;
    const dep = memberDeposits[m.id] ?? 0;
    const paid = bazarPaid[m.id] ?? 0;
    const pb = prev[m.id] ?? 0;
    const net = pb + dep + paid - rounded;
    return {
      memberId: m.id,
      memberName: m.name,
      role: m.role === 'OWNER' ? 'owner' : m.role === 'MANAGER' ? 'manager' : 'member',
      totalMeals: meals,
      mealRate: effectiveRate,
      mealCost: rawMealCost,
      sharedExpensesCost: shared,
      totalCost: rounded,
      totalDeposits: dep,
      bazarPaid: paid,
      previousBalance: pb,
      netBalance: net,
      sharedExpenseBreakdown: breakdown[m.id] ?? {},
      formulaDescription: `Meals (${meals}) × Rate (${effectiveRate.toFixed(2)}) = ${rawMealCost.toFixed(2)} + Shared (${shared.toFixed(2)}) | Deposit: ${dep.toFixed(2)} | Bazar paid: ${paid.toFixed(2)} | Balance: ${net.toFixed(2)}`,
    };
  });

  // The leftover from rounding goes on the manager's line so totals balance.
  const discrepancy = exactSum - roundedSum;
  const statements = raw.map((s) => {
    if (manager && s.memberId === manager.id && Math.abs(discrepancy) > 0.01) {
      const cost = s.totalCost + discrepancy;
      return {
        ...s,
        totalCost: cost,
        netBalance: s.previousBalance + s.totalDeposits + s.bazarPaid - cost,
        formulaDescription: `${s.formulaDescription} (Includes ৳${discrepancy.toFixed(2)} rounding adjustment)`,
      };
    }
    return s;
  });

  const totalShared = monthShared.reduce((s, e) => s + e.amount, 0);
  // money that came in: cash deposits + bazar paid from pockets
  const totalDeposits = monthDeposits.reduce((s, e) => s + e.amount, 0) + Object.values(bazarPaid).reduce((s, v) => s + v, 0);

  return { month, totalMeals, totalBazar, calculatedMealRate: calculatedRate, effectiveMealRate: effectiveRate, totalSharedExpenses: totalShared, totalDeposits, statements };
}
