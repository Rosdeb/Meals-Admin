import { useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { CATEGORY_BN, useI18n, monthLabel } from '../lib/i18n';
import { todayStr } from '../lib/dates';
import { useMonthData } from '../state/month';
import { Async, Empty, Segmented, StatCard } from '../components/ui';
import { Icon } from '../components/Icon';
import { Tabs, useTab } from '../components/Tabs';
import type { MonthData } from '../lib/data';
import type { Summary } from '../lib/types';

type T = (bn: string, en: string) => string;
type Money = (v: number, compact?: boolean) => string;
type Num = (v: number) => string;

const SLOT_COLORS = { b: '#f59e0b', l: '#3b82f6', d: '#8b5cf6', g: '#ec4899' };
const CAT_COLORS = ['#689D4B', '#3b82f6', '#f59e0b', '#8b5cf6', '#ec4899', '#14b8a6', '#ef4444', '#64748b'];
const catColor = (i: number) => CAT_COLORS[i % CAT_COLORS.length];
const pct = (v: number, total: number) => (total > 0 ? (v / total) * 100 : 0);

// ── Small building blocks ────────────────────────────────────────────────────

function Panel({ title, action, children, className = '' }: { title: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`card ${className}`}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-extrabold text-slate-800">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function Bar({ value, color }: { value: number; color: string }) {
  return (
    <span className="block h-2 w-full overflow-hidden rounded-full bg-slate-100">
      <span className="block h-full rounded-full transition-all" style={{ width: `${value > 0 ? Math.max(2, Math.min(100, value)) : 0}%`, background: color }} />
    </span>
  );
}

// ── Daily meals chart (hover / tap a bar) ───────────────────────────────────

type Day = { day: number; value: number; future: boolean };

function DailyChart({ data, month, num, t }: { data: Day[]; month: string; num: Num; t: T }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(...data.map((d) => d.value), 1);
  const past = data.filter((d) => !d.future);
  const avg = past.length ? past.reduce((s, d) => s + d.value, 0) / past.length : 0;
  const H = 160, W = 600, gap = 3;
  const bw = (W - gap * (data.length - 1)) / data.length;
  const avgY = H - (avg / max) * H;
  const cur = hover !== null ? data[hover] : null;

  return (
    <div>
      <div className="mb-2 flex h-6 items-center gap-2 text-sm">
        {cur ? (
          <>
            <span className="font-semibold text-slate-500">{`${month}-${String(cur.day).padStart(2, '0')}`}</span>
            <span className="font-extrabold text-slate-900">{cur.future ? '—' : `${num(cur.value)} ${t('মিল', 'meals')}`}</span>
          </>
        ) : (
          <span className="text-xs text-slate-400">{t('বিস্তারিত দেখতে কোনো দিনের উপর মাউস রাখুন বা ট্যাপ করুন', 'Hover or tap a day to see details')}</span>
        )}
      </div>
      <svg viewBox={`0 0 ${W} ${H + 18}`} className="block w-full" onMouseLeave={() => setHover(null)}>
        {[0.25, 0.5, 0.75, 1].map((r) => (
          <line key={r} x1={0} x2={W} y1={H - r * H} y2={H - r * H} stroke="#f1f5f9" />
        ))}
        {data.map((d, i) => {
          const h = d.value > 0 ? Math.max(3, (d.value / max) * H) : 0;
          const x = i * (bw + gap);
          const active = hover === i;
          return (
            <g key={i} onMouseEnter={() => setHover(i)} onClick={() => setHover(i)} style={{ cursor: 'pointer' }}>
              <rect x={x} y={0} width={bw} height={H} fill="transparent" />
              {d.future ? (
                <rect x={x} y={H - 3} width={bw} height={3} rx={1.5} fill="#e2e8f0" />
              ) : (
                <rect x={x} y={H - h} width={bw} height={h} rx={Math.min(4, bw / 2)} fill={active ? '#4F7D37' : '#689D4B'} opacity={hover === null || active ? 1 : 0.45} />
              )}
              {(d.day === 1 || d.day % 5 === 0) && (
                <text x={x + bw / 2} y={H + 14} textAnchor="middle" fontSize="11" fill="#94a3b8">{d.day}</text>
              )}
            </g>
          );
        })}
        {avg > 0 && (
          <g pointerEvents="none">
            <line x1={0} x2={W} y1={avgY} y2={avgY} stroke="#f59e0b" strokeDasharray="5 4" strokeWidth="1.5" />
            <text x={W - 4} y={Math.max(12, avgY - 5)} textAnchor="end" fontSize="11" fontWeight="bold" fill="#d97706">
              {t('গড়', 'avg')} {num(Math.round(avg * 10) / 10)}
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────

export default function Reports() {
  const { t, money, num, lang } = useI18n();
  const m = useMonthData();
  const [tab, setTab] = useTab(['overview', 'bazar'], 'overview');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">{t('রিপোর্ট ও চার্ট', 'Reports & Charts')}</h1>
          <p className="text-sm text-slate-500">{monthLabel(m.month, lang)} · {t('পুরো মাসের হিসাব এক নজরে', 'The whole month at a glance')}</p>
        </div>
        <div className="no-print flex gap-2">
          <button className="btn-outline !py-1.5 !text-xs" onClick={() => window.print()}>
            <Icon name="printer" className="h-3.5 w-3.5" /> {t('প্রিন্ট', 'Print')}
          </button>
          <Link to="/statements" className="btn-primary !py-1.5 !text-xs">
            <Icon name="file" className="h-3.5 w-3.5" /> {t('স্টেটমেন্ট', 'Statements')}
          </Link>
        </div>
      </div>
      <Async loading={m.isLoading} error={m.error} onRetry={() => m.refetch()}>
        {m.data && m.summary && (
          <ReportBody data={m.data} summary={m.summary} month={m.month} tab={tab} setTab={setTab} money={money} num={num} t={t} lang={lang} />
        )}
      </Async>
    </div>
  );
}

function useReport(data: MonthData, month: string) {
  return useMemo(() => {
    const activeMembers = data.members.filter((x) => x.isActive);
    const bazar = data.bazar.filter((b) => b.status !== 'rejected');
    const deposits = data.deposits.filter((d) => d.status === 'confirmed');

    const totalBazar = bazar.reduce((s, b) => s + b.amount, 0);
    const totalDeposits = deposits.reduce((s, d) => s + d.amount, 0);
    const totalShared = data.shared.reduce((s, e) => s + e.amount, 0);
    const fund = bazar.filter((b) => b.paidFromFund).reduce((s, b) => s + b.amount, 0);
    const own = totalBazar - fund;
    // Same formula as the Dashboard's cash-in-hand tile.
    const cashInHand = totalDeposits + own - totalBazar - totalShared;

    const slots = {
      b: data.meals.reduce((s, e) => s + e.breakfast, 0),
      l: data.meals.reduce((s, e) => s + e.lunch, 0),
      d: data.meals.reduce((s, e) => s + e.dinner, 0),
      g: data.meals.reduce((s, e) => s + e.guest, 0),
    };
    const slotTotal = slots.b + slots.l + slots.d + slots.g;

    const days = new Date(+month.slice(0, 4), +month.slice(5, 7), 0).getDate();
    const today = todayStr();
    const daily: Day[] = Array.from({ length: days }, (_, i) => {
      const date = `${month}-${String(i + 1).padStart(2, '0')}`;
      const value = data.meals.filter((e) => e.date === date).reduce((s, e) => s + e.breakfast + e.lunch + e.dinner + e.guest, 0);
      return { day: i + 1, value, future: date > today };
    });

    const catMap: Record<string, { amount: number; count: number }> = {};
    bazar.forEach((b) => {
      const c = catMap[b.category] ?? (catMap[b.category] = { amount: 0, count: 0 });
      c.amount += b.amount;
      c.count += 1;
    });
    const categories = Object.entries(catMap).map(([cat, v]) => ({ cat, ...v })).sort((a, b) => b.amount - a.amount);

    const buyers: Record<string, number> = {};
    bazar.forEach((b) => {
      const k = b.boughtByName || '—';
      buyers[k] = (buyers[k] ?? 0) + b.amount;
    });
    const topBuyers = Object.entries(buyers).sort((a, b) => b[1] - a[1]).slice(0, 5);

    return { activeMembers, bazar, deposits, totalBazar, totalDeposits, totalShared, fund, own, cashInHand, slots, slotTotal, daily, categories, topBuyers };
  }, [data, month]);
}
type R = ReturnType<typeof useReport>;

function ReportBody({ data, summary, month, tab, setTab, money, num, t, lang }: {
  data: MonthData; summary: Summary; month: string; tab: string; setTab: (t: string) => void;
  money: Money; num: Num; t: T; lang: 'bn' | 'en';
}) {
  const catLabel = (c: string) => (CATEGORY_BN[c] ?? [c, c])[lang === 'bn' ? 0 : 1];
  const r = useReport(data, month);

  return (
    <div className="space-y-6">
      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <StatCard icon="trending" tone="brand" label={t('মিল রেট', 'Meal rate')} value={money(summary.effectiveMealRate)} sub={t('প্রতি মিল', 'per meal')} />
        <StatCard icon="utensils" tone="amber" label={t('মোট মিল', 'Total meals')} value={num(summary.totalMeals)} sub={`${num(r.activeMembers.length)} ${t('জন সদস্য', 'members')}`} />
        <StatCard icon="cart" tone="blue" label={t('মোট বাজার', 'Total bazar')} value={money(r.totalBazar)} sub={`${num(r.bazar.length)} ${t('এন্ট্রি', 'entries')}`} />
        <StatCard icon="wallet" tone="purple" label={t('মোট জমা', 'Total deposits')} value={money(r.totalDeposits)} sub={`${num(r.deposits.length)} ${t('টি লেনদেন', 'transactions')}`} />
        <div className="col-span-2 lg:col-span-1">
          <StatCard icon="bolt" tone={r.cashInHand >= 0 ? 'green' : 'red'} label={t('নগদ হাতে', 'Cash in hand')}
            value={`${r.cashInHand < 0 ? '−' : ''}${money(Math.abs(r.cashInHand))}`}
            sub={r.cashInHand >= 0 ? t('ফান্ডে উদ্বৃত্ত', 'Fund surplus') : t('ফান্ডে ঘাটতি', 'Fund shortfall')} />
        </div>
      </div>

      <Tabs active={tab} onChange={setTab} tabs={[
        { id: 'overview', label: t('সারসংক্ষেপ', 'Overview') },
        { id: 'bazar', label: t('বাজার', 'Bazar') },
      ]} />

      {tab === 'overview' && <Overview r={r} month={month} money={money} num={num} t={t} catLabel={catLabel} onSeeBazar={() => setTab('bazar')} />}
      {tab === 'bazar' && <BazarTab r={r} money={money} num={num} t={t} catLabel={catLabel} />}
    </div>
  );
}

// ── Overview tab ─────────────────────────────────────────────────────────────

function Overview({ r, month, money, num, t, catLabel, onSeeBazar }: {
  r: R; month: string; money: Money; num: Num; t: T; catLabel: (c: string) => string; onSeeBazar: () => void;
}) {
  const slots = [
    { key: 'b', label: t('সকাল', 'Breakfast'), value: r.slots.b, color: SLOT_COLORS.b },
    { key: 'l', label: t('দুপুর', 'Lunch'), value: r.slots.l, color: SLOT_COLORS.l },
    { key: 'd', label: t('রাত', 'Dinner'), value: r.slots.d, color: SLOT_COLORS.d },
    { key: 'g', label: t('অতিথি', 'Guest'), value: r.slots.g, color: SLOT_COLORS.g },
  ];
  const peak = r.daily.reduce((a, b) => (b.value > a.value ? b : a), { day: 0, value: 0, future: false });

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <Panel className="lg:col-span-2" title={t('দৈনিক মিল', 'Daily meals')}
        action={peak.value > 0 && <span className="chip bg-brand-light text-brand-dark">{t('সর্বোচ্চ', 'Peak')}: {t('দিন', 'day')} {num(peak.day)} · {num(peak.value)}</span>}>
        <DailyChart data={r.daily} month={month} num={num} t={t} />
      </Panel>

      <Panel title={t('মিলের ধরন', 'Meal slots')}>
        {r.slotTotal === 0 ? <Empty text={t('এখনো কোনো মিল নেই', 'No meals yet')} icon="utensils" /> : (
          <>
            <div className="mb-5 flex h-3 w-full overflow-hidden rounded-full bg-slate-100">
              {slots.map((s) => s.value > 0 && <div key={s.key} style={{ width: `${pct(s.value, r.slotTotal)}%`, background: s.color }} title={s.label} />)}
            </div>
            <div className="space-y-3">
              {slots.map((s) => (
                <div key={s.key} className="flex items-center gap-3 text-sm">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: s.color }} />
                  <span className="flex-1 text-slate-600">{s.label}</span>
                  <span className="font-extrabold">{num(s.value)}</span>
                  <span className="w-10 text-right text-xs text-slate-400">{Math.round(pct(s.value, r.slotTotal))}%</span>
                </div>
              ))}
            </div>
          </>
        )}
      </Panel>

      <Panel className="lg:col-span-2" title={t('শীর্ষ বাজার ক্যাটাগরি', 'Top bazar categories')}
        action={r.categories.length > 0 && <button className="no-print text-xs font-bold text-brand-dark hover:underline" onClick={onSeeBazar}>{t('সব দেখুন →', 'See all →')}</button>}>
        {r.categories.length === 0 ? <Empty text={t('এখনো কোনো বাজার নেই', 'No bazar yet')} icon="cart" /> : (
          <CategoryDonut r={r} money={money} num={num} t={t} catLabel={catLabel} />
        )}
      </Panel>

      <Panel title={t('বাজারের টাকা কোথা থেকে', 'How bazar was paid')}>
        {r.totalBazar === 0 ? <Empty text={t('এখনো কোনো বাজার নেই', 'No bazar yet')} icon="wallet" /> : (
          <div className="space-y-4">
            {[
              { label: t('ফান্ড থেকে', 'From fund'), value: r.fund, color: '#689D4B' },
              { label: t('নিজের পকেট থেকে', 'Own pocket'), value: r.own, color: '#3b82f6' },
            ].map((x) => (
              <div key={x.label}>
                <div className="mb-1 flex justify-between text-sm">
                  <span className="text-slate-600">{x.label}</span>
                  <span className="font-extrabold">{money(x.value)}</span>
                </div>
                <Bar value={pct(x.value, r.totalBazar)} color={x.color} />
              </div>
            ))}
            {r.totalShared > 0 && (
              <div className="flex justify-between border-t border-slate-100 pt-3 text-sm">
                <span className="text-slate-600">{t('শেয়ারড খরচ', 'Shared expenses')}</span>
                <span className="font-extrabold">{money(r.totalShared)}</span>
              </div>
            )}
            <p className="text-xs text-slate-400">{t('ফান্ড থেকে কেনা বাজার ক্রেতাকে ক্রেডিট দেয় না', 'Fund-paid bazar does not credit the buyer')}</p>
          </div>
        )}
      </Panel>
    </div>
  );
}

// ── Category donut (percentage ring + legend) ────────────────────────────────

function CategoryDonut({ r, money, num, t, catLabel }: { r: R; money: Money; num: Num; t: T; catLabel: (c: string) => string }) {
  const [hover, setHover] = useState<number | null>(null);
  const top = r.categories.slice(0, 5);
  const rest = r.categories.slice(5).reduce((s, c) => s + c.amount, 0);
  const restCount = r.categories.slice(5).reduce((s, c) => s + c.count, 0);
  const segs = [
    ...top.map((c, i) => ({ key: c.cat, label: catLabel(c.cat), amount: c.amount, count: c.count, color: catColor(i) })),
    ...(rest > 0 ? [{ key: '__rest', label: t('অন্যান্য সব', 'All others'), amount: rest, count: restCount, color: '#cbd5e1' }] : []),
  ];

  const R0 = 42, SW = 14, CIRC = 2 * Math.PI * R0, GAP = segs.length > 1 ? 1.5 : 0;
  let offset = 0;
  const arcs = segs.map((sg) => {
    const len = (sg.amount / (r.totalBazar || 1)) * CIRC;
    const a = { ...sg, dash: Math.max(0, len - GAP), offset };
    offset += len;
    return a;
  });
  const cur = hover !== null ? segs[hover] : null;

  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center">
      <div className="relative h-44 w-44 shrink-0">
        <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" onMouseLeave={() => setHover(null)}>
          <circle cx="50" cy="50" r={R0} fill="none" stroke="#f1f5f9" strokeWidth={SW} />
          {arcs.map((a, i) => (
            <circle key={a.key} cx="50" cy="50" r={R0} fill="none" stroke={a.color}
              strokeWidth={hover === i ? SW + 4 : SW}
              strokeDasharray={`${a.dash} ${CIRC - a.dash}`} strokeDashoffset={-a.offset}
              opacity={hover === null || hover === i ? 1 : 0.35}
              className="cursor-pointer transition-all duration-200"
              onMouseEnter={() => setHover(i)} onClick={() => setHover(hover === i ? null : i)} />
          ))}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          {cur ? (
            <>
              <span className="text-2xl font-extrabold" style={{ color: cur.color === '#cbd5e1' ? '#64748b' : cur.color }}>{Math.round(pct(cur.amount, r.totalBazar))}%</span>
              <span className="max-w-[90px] truncate text-[11px] font-semibold text-slate-500">{cur.label}</span>
            </>
          ) : (
            <>
              <span className="text-[11px] font-semibold text-slate-400">{t('মোট', 'Total')}</span>
              <span className="text-base font-extrabold text-slate-900">{money(r.totalBazar)}</span>
              <span className="text-[10px] text-slate-400">{num(r.categories.length)} {t('ক্যাটাগরি', 'categories')}</span>
            </>
          )}
        </div>
      </div>

      <ul className="w-full flex-1 space-y-1">
        {segs.map((sg, i) => {
          const p = pct(sg.amount, r.totalBazar);
          return (
            <li key={sg.key}>
              <button onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} onClick={() => setHover(hover === i ? null : i)}
                className={`flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left text-sm transition ${hover === i ? 'bg-slate-50' : ''}`}>
                <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: sg.color }} />
                <span className="flex-1 truncate font-semibold text-slate-700">
                  {sg.label} <span className="text-xs font-normal text-slate-400">×{num(sg.count)}</span>
                </span>
                <span className="font-extrabold tabular-nums">{money(sg.amount)}</span>
                <span className="w-12 rounded-md py-0.5 text-center text-xs font-bold tabular-nums" style={{ background: `${sg.color}22`, color: sg.color === '#cbd5e1' ? '#64748b' : sg.color }}>
                  {Math.round(p)}%
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

// ── Bazar tab ────────────────────────────────────────────────────────────────

function BazarTab({ r, money, num, t, catLabel }: { r: R; money: Money; num: Num; t: T; catLabel: (c: string) => string }) {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('all');
  const [source, setSource] = useState<'all' | 'fund' | 'own'>('all');

  const needle = q.trim().toLowerCase();
  const rows = r.bazar
    .filter((b) => cat === 'all' || b.category === cat)
    .filter((b) => source === 'all' || (source === 'fund' ? b.paidFromFund : !b.paidFromFund))
    .filter((b) => !needle || b.boughtByName.toLowerCase().includes(needle) || b.note.toLowerCase().includes(needle) || catLabel(b.category).toLowerCase().includes(needle))
    .sort((a, b) => b.date.localeCompare(a.date));
  const filteredTotal = rows.reduce((s, b) => s + b.amount, 0);

  if (r.bazar.length === 0) return <div className="card"><Empty text={t('এই মাসে কোনো বাজার নেই', 'No bazar this month')} icon="cart" /></div>;

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-6">
        <Panel title={t('ক্যাটাগরি', 'Categories')}
          action={cat !== 'all' && <button className="no-print text-xs font-bold text-brand-dark hover:underline" onClick={() => setCat('all')}>{t('ফিল্টার মুছুন', 'Clear filter')}</button>}>
          <div className="-mx-2 space-y-1">
            {r.categories.map((c, i) => (
              <button key={c.cat} onClick={() => setCat(cat === c.cat ? 'all' : c.cat)}
                className={`block w-full rounded-xl px-3 py-2 text-left transition ${cat === c.cat ? 'bg-brand-light ring-1 ring-brand' : 'hover:bg-slate-50'}`}>
                <span className="mb-1 flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2 font-semibold text-slate-700">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: catColor(i) }} />
                    {catLabel(c.cat)} <span className="text-xs font-normal text-slate-400">×{num(c.count)}</span>
                  </span>
                  <span className="font-extrabold">{money(c.amount)}</span>
                </span>
                <Bar value={pct(c.amount, r.categories[0].amount)} color={catColor(i)} />
              </button>
            ))}
          </div>
        </Panel>
        {r.topBuyers.length > 0 && (
          <Panel title={t('কে বেশি বাজার করেছেন', 'Top buyers')}>
            <ol className="space-y-2.5">
              {r.topBuyers.map(([name, amt], i) => (
                <li key={name} className="flex items-center gap-3 text-sm">
                  <span className={`grid h-6 w-6 place-items-center rounded-full text-xs font-extrabold ${i === 0 ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-500'}`}>{num(i + 1)}</span>
                  <span className="flex-1 truncate font-semibold">{name}</span>
                  <span className="font-extrabold">{money(amt)}</span>
                </li>
              ))}
            </ol>
          </Panel>
        )}
      </div>

      <Panel className="lg:col-span-2" title={t('বাজারের তালিকা', 'Bazar entries')}
        action={<span className="text-sm text-slate-500">{num(rows.length)} {t('টি', 'items')} · <b className="text-slate-900">{money(filteredTotal)}</b></span>}>
        <div className="no-print mb-3 flex flex-wrap gap-2">
          <input className="input !w-auto min-w-[180px] flex-1 !py-1.5" placeholder={t('নাম, নোট বা ক্যাটাগরি খুঁজুন…', 'Search buyer, note or category…')} value={q} onChange={(e) => setQ(e.target.value)} />
          <select className="input !w-auto !py-1.5" value={cat} onChange={(e) => setCat(e.target.value)}>
            <option value="all">{t('সব ক্যাটাগরি', 'All categories')}</option>
            {r.categories.map((c) => <option key={c.cat} value={c.cat}>{catLabel(c.cat)}</option>)}
          </select>
          <Segmented value={source} onChange={setSource} options={[
            { id: 'all', label: t('সব', 'All') },
            { id: 'fund', label: t('ফান্ড', 'Fund') },
            { id: 'own', label: t('নিজে', 'Own') },
          ]} />
        </div>
        {rows.length === 0 ? <Empty text={t('কিছু পাওয়া যায়নি', 'Nothing found')} /> : (
          <div className="-mx-4 max-h-[560px] overflow-auto">
            <table className="w-full min-w-[520px] text-sm">
              <thead className="sticky top-0 bg-white">
                <tr className="border-b border-slate-100 text-left text-xs text-slate-400">
                  <th className="px-4 py-2">{t('তারিখ', 'Date')}</th>
                  <th className="px-3 py-2">{t('ক্রেতা', 'Buyer')}</th>
                  <th className="px-3 py-2">{t('ক্যাটাগরি', 'Category')}</th>
                  <th className="px-3 py-2 text-center">{t('উৎস', 'Source')}</th>
                  <th className="px-4 py-2 text-right">{t('পরিমাণ', 'Amount')}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((b) => (
                  <tr key={b.id} className="border-b border-slate-50 last:border-0 hover:bg-slate-50">
                    <td className="whitespace-nowrap px-4 py-2.5 text-slate-500">{b.date}</td>
                    <td className="px-3 py-2.5">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand-light text-xs font-extrabold text-brand-dark">
                          {b.boughtByName.trim().charAt(0).toLocaleUpperCase() || '?'}
                        </span>
                        <div className="min-w-0">
                          <div className="font-semibold">{b.boughtByName || '—'}</div>
                          {b.note && <div className="max-w-[220px] truncate text-xs text-slate-400">{b.note}</div>}
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-slate-600">{catLabel(b.category)}</td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-center">
                      <span className={`chip ${b.paidFromFund ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'}`}>
                        {b.paidFromFund ? t('ফান্ড', 'Fund') : t('নিজে', 'Own')}
                      </span>
                      {b.status === 'pending' && <span className="chip ml-1 bg-amber-100 text-amber-700">{t('অপেক্ষমাণ', 'Pending')}</span>}
                    </td>
                    <td className="px-4 py-2.5 text-right font-extrabold">{money(b.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}
