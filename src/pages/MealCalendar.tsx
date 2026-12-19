import { useMemo, useState } from 'react';
import { currentMonth, shiftMonth, todayStr } from '../lib/dates';
import { useI18n, monthLabel } from '../lib/i18n';
import type { MealEntry, Member } from '../lib/types';
import { useMonthData } from '../state/month';
import { Async, Empty, StatCard } from '../components/ui';
import { Icon } from '../components/Icon';

const C = { b: '#f59e0b', l: '#3b82f6', d: '#8b5cf6', g: '#ec4899' };

type DayStat = { b: number; l: number; d: number; g: number; meals: number; eaters: number; entries: MealEntry[] };
const EMPTY_DAY: DayStat = { b: 0, l: 0, d: 0, g: 0, meals: 0, eaters: 0, entries: [] };

/** B/L/D proportions as one thin stacked bar. */
function SlotBar({ b, l, d, max }: { b: number; l: number; d: number; max: number }) {
  const w = (v: number) => `${max > 0 ? (v / max) * 100 : 0}%`;
  return (
    <span className="flex h-1.5 w-full overflow-hidden rounded-full bg-slate-900/5">
      <span style={{ width: w(b), background: C.b }} />
      <span style={{ width: w(l), background: C.l }} />
      <span style={{ width: w(d), background: C.d }} />
    </span>
  );
}

export default function MealCalendar({ onDayClick }: { onDayClick: (date: string) => void }) {
  const { t, lang, num, money, d: digits } = useI18n();
  const today = todayStr();
  const [month, setMonth] = useState(today.slice(0, 7));
  const [memberId, setMemberId] = useState('all');
  const [selected, setSelected] = useState<string | null>(today);
  const m = useMonthData(month);

  const changeMonth = (next: string) => {
    setMonth(next);
    setSelected(next === today.slice(0, 7) ? today : `${next}-01`);
  };

  const members: Member[] = m.data?.members.filter((x) => x.isActive) ?? [];
  const memberName = (id: string) => m.data?.members.find((x) => x.id === id)?.name ?? '—';
  const rate = m.summary?.effectiveMealRate ?? 0;
  const isClosed = !!m.data?.closings.some((c) => c.month === month);

  const year = +month.slice(0, 4), mo = +month.slice(5, 7);
  const daysInMonth = new Date(year, mo, 0).getDate();
  const firstDow = new Date(year, mo - 1, 1).getDay();
  const dateOf = (day: number) => `${month}-${String(day).padStart(2, '0')}`;

  // Per-day aggregates, respecting the member filter.
  const days = useMemo(() => {
    const map: Record<string, DayStat> = {};
    for (const e of m.data?.meals ?? []) {
      if (memberId !== 'all' && e.memberId !== memberId) continue;
      const s = map[e.date] ?? (map[e.date] = { b: 0, l: 0, d: 0, g: 0, meals: 0, eaters: 0, entries: [] });
      s.b += e.breakfast; s.l += e.lunch; s.d += e.dinner; s.g += e.guest;
      const mealCount = e.breakfast + e.lunch + e.dinner;
      s.meals += mealCount;
      if (mealCount > 0) s.eaters += 1;
      s.entries.push(e);
    }
    return map;
  }, [m.data, memberId]);
  const day = (date: string) => days[date] ?? EMPTY_DAY;

  // Month stats (past days only)
  const stats = useMemo(() => {
    let total = 0, guests = 0, counted = 0, empty = 0, peak = { date: '', meals: 0 };
    for (let i = 1; i <= daysInMonth; i++) {
      const date = dateOf(i);
      if (date > today) break;
      const s = day(date);
      counted += 1;
      total += s.meals; guests += s.g;
      if (s.meals === 0) empty += 1;
      if (s.meals > peak.meals) peak = { date, meals: s.meals };
    }
    return { total, guests, counted, empty, peak, avg: counted ? total / counted : 0 };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [days, month, today]);

  const maxDay = Math.max(1, ...Object.values(days).map((s) => s.meals));
  const perDayMax = memberId === 'all' ? Math.max(1, members.length * 3) : 3;

  // Calendar cells grouped by week
  const cells: (number | null)[] = [...Array(firstDow).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks: (number | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));

  const dowLabels = lang === 'bn' ? ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ', 'শুক্র', 'শনি'] : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const dayOfMonth = (date: string) => digits(String(+date.slice(8)));
  const longDate = (date: string) => {
    const dt = new Date(+date.slice(0, 4), +date.slice(5, 7) - 1, +date.slice(8));
    return dt.toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  };

  const heat = (meals: number) => {
    if (meals <= 0) return undefined;
    const r = Math.min(1, meals / maxDay);
    return `rgba(104, 157, 75, ${0.06 + r * 0.26})`;
  };

  const sel = selected && selected.startsWith(month) ? selected : null;
  const selStat = sel ? day(sel) : null;

  return (
    <div className="space-y-3">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1">
          <button aria-label={t('আগের মাস', 'Previous month')} className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100" onClick={() => changeMonth(shiftMonth(month, -1))}>
            <Icon name="chevron-left" className="h-4 w-4" />
          </button>
          <span className="min-w-[9rem] text-center text-sm font-extrabold text-slate-800">{monthLabel(month, lang)}</span>
          <button aria-label={t('পরের মাস', 'Next month')} className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 disabled:opacity-30" disabled={month >= currentMonth()} onClick={() => changeMonth(shiftMonth(month, 1))}>
            <Icon name="chevron-right" className="h-4 w-4" />
          </button>
          {month !== currentMonth() && (
            <button className="ml-1 rounded-lg px-2 py-1 text-xs font-bold text-brand-dark hover:bg-brand-light" onClick={() => changeMonth(currentMonth())}>{t('আজ', 'Today')}</button>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {isClosed && <span className="chip bg-amber-100 text-amber-700"><Icon name="lock" className="mr-1 h-3 w-3" />{t('মাস ক্লোজড', 'Month closed')}</span>}
          <select className="input !w-auto !py-1.5" value={memberId} onChange={(e) => setMemberId(e.target.value)}>
            <option value="all">{t('সব সদস্য', 'All members')}</option>
            {members.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </select>
        </div>
      </div>

      <Async loading={m.isLoading} error={m.error} onRetry={() => m.refetch()}>
        {/* Month stats */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">
          <StatCard compact icon="utensils" tone="brand" label={t('মোট মিল', 'Total meals')} value={num(stats.total)} sub={memberId === 'all' ? `${num(members.length)} ${t('জন সদস্য', 'members')}` : memberName(memberId)} />
          <StatCard compact icon="trending" tone="blue" label={t('দৈনিক গড়', 'Daily average')} value={num(Math.round(stats.avg * 10) / 10)} sub={`${num(stats.counted)} ${t('দিনে', 'days so far')}`} />
          <StatCard compact icon="bar-chart" tone="purple" label={t('সবচেয়ে বেশি', 'Busiest day')} value={stats.peak.meals ? num(stats.peak.meals) : '—'} sub={stats.peak.date ? `${t('তারিখ', 'on')} ${dayOfMonth(stats.peak.date)}` : undefined} />
          <StatCard compact icon="users" tone="pink" label={t('অতিথি মিল', 'Guest meals')} value={num(stats.guests)} />
          <StatCard compact icon="calendar" tone="amber" label={t('মিলহীন দিন', 'Days with no meals')} value={num(stats.empty)} />
          <StatCard compact icon="wallet" tone="teal" label={t('আনুমানিক খরচ', 'Est. meal cost')} value={money(stats.total * rate)} sub={`${money(rate)} / ${t('মিল', 'meal')}`} />
        </div>

        <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_320px]">
          {/* Calendar */}
          <div className="card !p-2.5 sm:!p-3">
            <div className="grid grid-cols-7 gap-1 md:grid-cols-[repeat(7,minmax(0,1fr))_56px]">
              {dowLabels.map((d, i) => (
                <div key={d} className={`pb-0.5 text-center text-[10px] font-bold uppercase tracking-wide ${i === 5 ? 'text-brand-dark' : 'text-slate-400'}`}>{d}</div>
              ))}
              <div className="hidden pb-0.5 text-center text-[10px] font-bold uppercase tracking-wide text-slate-400 md:block">{t('সপ্তাহ', 'Week')}</div>

              {weeks.map((week, wi) => {
                const weekTotal = week.reduce<number>((s, dd) => (dd ? s + day(dateOf(dd)).meals : s), 0);
                return [
                  ...week.map((dd, ci) => {
                    if (!dd) return <div key={`e${wi}-${ci}`} className="min-h-[46px] sm:min-h-[64px]" />;
                    const date = dateOf(dd);
                    const s = day(date);
                    const isFuture = date > today;
                    const isToday = date === today;
                    const isSel = date === sel;
                    const locked = s.entries.some((e) => e.locked);
                    return (
                      <button
                        key={date}
                        disabled={isFuture}
                        onClick={() => setSelected(date)}
                        onDoubleClick={() => onDayClick(date)}
                        style={{ background: isFuture ? undefined : heat(s.meals) }}
                        className={`group relative flex min-h-[46px] flex-col rounded-lg border p-1 text-left transition sm:min-h-[64px] sm:p-1.5
                          ${isFuture ? 'cursor-default border-dashed border-slate-200 bg-slate-50/60' : 'border-slate-200 hover:-translate-y-0.5 hover:shadow-md'}
                          ${isSel ? '!border-brand ring-2 ring-brand/40' : ''}`}
                      >
                        <span className="flex items-center justify-between gap-1">
                          <span className={`grid h-5 w-5 place-items-center rounded-full text-[11px] font-bold ${isToday ? 'bg-brand text-white' : isFuture ? 'text-slate-300' : 'text-slate-600'}`}>
                            {digits(String(dd))}
                          </span>
                          <span className="hidden items-center gap-1 sm:flex">
                            {s.g > 0 && <span className="rounded-md px-1 text-[10px] font-bold text-white" style={{ background: C.g }}>+{num(s.g)}</span>}
                            {locked && <Icon name="lock" className="h-3 w-3 text-slate-400" />}
                          </span>
                        </span>
                        {!isFuture && (
                          s.meals > 0 ? (
                            <span className="mt-auto block w-full">
                              <span className="block text-center text-sm font-extrabold leading-none text-slate-800 sm:text-left sm:text-base">{num(s.meals)}</span>
                              <span className="mt-1 hidden sm:block"><SlotBar b={s.b} l={s.l} d={s.d} max={perDayMax} /></span>
                              {memberId === 'all' && (
                                <span className="mt-0.5 hidden text-[10px] leading-none text-slate-500 2xl:block">{num(s.eaters)}/{num(members.length)} {t('জন', 'ate')}</span>
                              )}
                            </span>
                          ) : (
                            <span className="mt-auto text-center text-xs text-slate-300 sm:text-left">—</span>
                          )
                        )}
                      </button>
                    );
                  }),
                  <div key={`w${wi}`} className="hidden flex-col items-center justify-center rounded-xl bg-slate-50 text-center md:flex">
                    <span className="text-sm font-extrabold text-slate-700">{weekTotal ? num(weekTotal) : '—'}</span>
                    <span className="text-[10px] text-slate-400">{t('মিল', 'meals')}</span>
                  </div>,
                ];
              })}
            </div>

            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2 text-[10px] text-slate-500">
              <div className="flex flex-wrap items-center gap-3">
                <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full" style={{ background: C.b }} />{t('সকাল', 'Breakfast')}</span>
                <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full" style={{ background: C.l }} />{t('দুপুর', 'Lunch')}</span>
                <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full" style={{ background: C.d }} />{t('রাত', 'Dinner')}</span>
                <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full" style={{ background: C.g }} />{t('অতিথি', 'Guest')}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span>{t('কম', 'Less')}</span>
                {[0.1, 0.3, 0.6, 1].map((r) => <span key={r} className="h-3 w-3 rounded" style={{ background: `rgba(104,157,75,${0.06 + r * 0.26})` }} />)}
                <span>{t('বেশি', 'More')}</span>
                <span className="ml-2 hidden text-slate-400 lg:inline">· {t('ক্লিক = বিস্তারিত, ডাবল ক্লিক = এডিট', 'click = details, double-click = edit')}</span>
              </div>
            </div>
          </div>

          {/* Day detail */}
          <aside className="card flex h-fit flex-col !p-3.5 xl:sticky xl:top-4 xl:max-h-[calc(100vh-2rem)]">
            {!sel || !selStat ? (
              <Empty text={t('বিস্তারিত দেখতে একটি দিন বাছুন', 'Pick a day to see details')} icon="calendar" />
            ) : (
              <>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-slate-400">{sel === today ? t('আজ', 'Today') : t('নির্বাচিত দিন', 'Selected day')}</p>
                    <h3 className="text-base font-extrabold text-slate-900">{longDate(sel)}</h3>
                  </div>
                  <button className="btn-primary !px-3 !py-1.5 !text-xs" disabled={sel > today || isClosed} onClick={() => onDayClick(sel)}>
                    <Icon name="plus-minus" className="h-3.5 w-3.5" />{t('এডিট', 'Edit')}
                  </button>
                </div>

                <div className="mt-3 grid grid-cols-4 gap-1.5">
                  {([['b', t('সকাল', 'B'), selStat.b], ['l', t('দুপুর', 'L'), selStat.l], ['d', t('রাত', 'D'), selStat.d], ['g', t('অতিথি', 'G'), selStat.g]] as const).map(([k, label, v]) => (
                    <div key={k} className="rounded-lg px-1.5 py-1.5 text-center" style={{ background: `${C[k]}14` }}>
                      <p className="text-[10px] font-bold" style={{ color: C[k] }}>{label}</p>
                      <p className="text-base font-extrabold leading-tight text-slate-800">{num(v)}</p>
                    </div>
                  ))}
                </div>

                <div className="mt-3 flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-sm">
                  <span className="text-slate-500">{t('মোট', 'Total')} <b className="text-slate-900">{num(selStat.meals)}</b> {t('মিল', 'meals')}</span>
                  <span className="font-bold text-slate-700">≈ {money((selStat.meals + selStat.g) * rate)}</span>
                </div>

                <h4 className="mb-1.5 mt-3 text-xs font-bold uppercase tracking-wide text-slate-400">
                  {memberId === 'all' ? t('সদস্য অনুযায়ী', 'By member') : t('সদস্য', 'Member')}
                </h4>
                <ul className="min-h-0 flex-1 space-y-0.5 overflow-y-auto pr-1 xl:max-h-none max-h-[320px]">
                  {(memberId === 'all' ? members : members.filter((x) => x.id === memberId)).map((mem) => {
                    const e = selStat.entries.find((x) => x.memberId === mem.id);
                    const tot = e ? e.breakfast + e.lunch + e.dinner : 0;
                    return (
                      <li key={mem.id} className={`flex items-center gap-2 rounded-lg px-1.5 py-1 text-[13px] ${tot === 0 ? 'opacity-50' : 'hover:bg-slate-50'}`}>
                        <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-light text-[10px] font-extrabold text-brand-dark">
                          {mem.name.trim().charAt(0).toUpperCase() || '?'}
                        </span>
                        <span className="flex-1 truncate font-semibold">{mem.name}</span>
                        {tot === 0 ? (
                          <span className="text-xs text-slate-400">{t('মিল নেই', 'No meal')}</span>
                        ) : (
                          <span className="flex items-center gap-1">
                            {(['breakfast', 'lunch', 'dinner'] as const).map((k, i) => (
                              <span key={k} className="min-w-[22px] rounded-md px-1 py-0.5 text-center text-[11px] font-bold"
                                style={e![k] > 0 ? { background: `${[C.b, C.l, C.d][i]}1f`, color: [C.b, C.l, C.d][i] } : { color: '#cbd5e1' }}>
                                {num(e![k])}
                              </span>
                            ))}
                            {e!.guest > 0 && <span className="rounded-md px-1 py-0.5 text-[11px] font-bold text-white" style={{ background: C.g }}>+{num(e!.guest)}</span>}
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </>
            )}
          </aside>
        </div>
      </Async>
    </div>
  );
}
