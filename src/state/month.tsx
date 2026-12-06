import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { currentMonth } from '../lib/dates';
import { loadMonth, previousBalances, type MonthData } from '../lib/data';
import { calculateMonth } from '../lib/calc';
import type { Summary } from '../lib/types';
import { useSession } from './session';

interface Ctx { month: string; setMonth: (m: string) => void }
const MonthCtx = createContext<Ctx | null>(null);

export function MonthProvider({ children }: { children: ReactNode }) {
  const [month, setMonth] = useState(currentMonth());
  const v = useMemo(() => ({ month, setMonth }), [month]);
  return <MonthCtx.Provider value={v}>{children}</MonthCtx.Provider>;
}
export function useMonth(): Ctx {
  const c = useContext(MonthCtx);
  if (!c) throw new Error('MonthProvider missing');
  return c;
}

/** One month of mess data (+ the computed summary), cached and shared by every page. */
export function useMonthData(monthOverride?: string) {
  const { messId } = useSession();
  const { month: selected } = useMonth();
  const month = monthOverride ?? selected;
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ['month', messId, month],
    queryFn: () => loadMonth(messId!, month),
    enabled: !!messId,
  });
  const summary: Summary | null = useMemo(() => {
    const d = q.data;
    if (!d) return null;
    return calculateMonth({ ...d, mess: d.mess, previousBalances: previousBalances(d.closings, month) });
  }, [q.data, month]);
  return {
    ...q,
    data: q.data as MonthData | undefined,
    summary,
    month,
    refresh: () => qc.invalidateQueries({ queryKey: ['month', messId] }),
  };
}
