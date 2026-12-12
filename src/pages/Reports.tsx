import { useI18n, monthLabel } from '../lib/i18n';
import { useMonthData } from '../state/month';
import { useSession } from '../state/session';
import { Async } from '../components/ui';
import type { MonthData } from '../lib/data';

// ── SVG chart primitives ────────────────────────────────────────────────────

function BarChart({
  data, maxVal, color, valueLabel,
}: {
  data: { label: string; value: number }[];
  maxVal: number;
  color: string;
  valueLabel: (v: number) => string;
}) {
  const H = 140;
  const barW = 36;
  const gap = 12;
  const padL = 4;
  const totalW = data.length * (barW + gap) - gap + padL * 2;

  if (data.length === 0) return <div className="flex h-40 items-center justify-center text-sm text-slate-400">—</div>;

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${totalW} ${H + 44}`}
        preserveAspectRatio="xMidYMid meet"
        className="block"
        style={{ minWidth: Math.min(totalW, 320), width: '100%', maxHeight: 220 }}
      >
        {[0, 0.25, 0.5, 0.75, 1].map((r) => {
          const y = H - r * H;
          return <line key={r} x1={padL} y1={y} x2={totalW - padL} y2={y} stroke="#e2e8f0" strokeWidth="1" />;
        })}
        {data.map((d, i) => {
          const barH = maxVal > 0 ? Math.max(2, (d.value / maxVal) * H) : 2;
          const x = padL + i * (barW + gap);
          const y = H - barH;
          const lbl = d.label.length > 8 ? d.label.slice(0, 7) + '…' : d.label;
          const val = valueLabel(d.value);
          return (
            <g key={i}>
              <rect x={x} y={y} width={barW} height={barH} rx="4" fill={color} opacity="0.85" />
              <text x={x + barW / 2} y={H + 16} textAnchor="middle" fontSize="9" fill="#64748b">{lbl}</text>
              <text x={x + barW / 2} y={Math.max(y - 4, 10)} textAnchor="middle" fontSize="9" fontWeight="bold" fill="#1e293b">
                {val}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function HBarChart({
  data, maxVal, color, valueLabel,
}: {
  data: { label: string; value: number }[];
  maxVal: number;
  color: string;
  valueLabel: (v: number) => string;
}) {
  const rowH = 30;
  const labelW = 80;
  const chartW = 200;
  const valW = 55;
  const totalW = labelW + chartW + valW;
  const totalH = data.length * rowH + 4;

  if (data.length === 0) return <div className="flex h-40 items-center justify-center text-sm text-slate-400">—</div>;

  return (
    <div className="w-full overflow-x-auto">
      <svg viewBox={`0 0 ${totalW} ${totalH}`} preserveAspectRatio="xMinYMid meet" className="w-full" style={{ maxWidth: 480, minWidth: 240 }}>
        {data.map((d, i) => {
          const y = i * rowH + 4;
          const barW = maxVal > 0 ? Math.max(2, (d.value / maxVal) * chartW) : 2;
          const lbl = d.label.length > 11 ? d.label.slice(0, 10) + '…' : d.label;
          return (
            <g key={i}>
              <text x={labelW - 6} y={y + 13} textAnchor="end" fontSize="10" fill="#475569">{lbl}</text>
              <rect x={labelW} y={y + 2} width={barW} height={16} rx="3" fill={color} opacity="0.82" />
              <text x={labelW + barW + 5} y={y + 13} fontSize="10" fontWeight="bold" fill="#1e293b">{valueLabel(d.value)}</text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function MiniLineChart({ data, color }: { data: number[]; color: string }) {
  if (data.length < 2) return null;
  const max = Math.max(...data, 0.01);
  const W = 320, H = 72, padX = 6, padY = 8;
  const pts = data.map((v, i) => {
    const x = padX + (i / (data.length - 1)) * (W - padX * 2);
    const y = padY + (1 - v / max) * (H - padY * 2);
    return `${x},${y}`;
  });
  return (
    <div className="w-full overflow-hidden">
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet" className="w-full" style={{ maxHeight: 100 }}>
        {/* fill area under line */}
        <defs>
          <linearGradient id="lg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.18" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        <polygon points={`${pts[0].split(',')[0]},${H} ${pts.join(' ')} ${pts[pts.length - 1].split(',')[0]},${H}`} fill="url(#lg)" />
        <polyline points={pts.join(' ')} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        {data.map((v, i) => {
          const x = padX + (i / (data.length - 1)) * (W - padX * 2);
          const y = padY + (1 - v / max) * (H - padY * 2);
          return <circle key={i} cx={x} cy={y} r="3" fill={color} />;
        })}
      </svg>
    </div>
  );
}

function DonutChart({ segments }: { segments: { label: string; value: number; color: string }[] }) {
  const total = segments.reduce((s, x) => s + x.value, 0);
  if (total === 0) return <div className="flex h-32 items-center justify-center text-sm text-slate-400">—</div>;
  const R = 44, cx = 60, cy = 60;
  let angle = -Math.PI / 2;
  const paths = segments.map((seg) => {
    const sweep = (seg.value / total) * 2 * Math.PI;
    const x1 = cx + R * Math.cos(angle);
    const y1 = cy + R * Math.sin(angle);
    angle += sweep;
    const x2 = cx + R * Math.cos(angle);
    const y2 = cy + R * Math.sin(angle);
    const large = sweep > Math.PI ? 1 : 0;
    return { d: `M ${cx} ${cy} L ${x1} ${y1} A ${R} ${R} 0 ${large} 1 ${x2} ${y2} Z`, color: seg.color, label: seg.label, value: seg.value };
  });
  return (
    <div className="flex flex-wrap items-center gap-6">
      <svg viewBox="0 0 120 120" className="h-24 w-24 shrink-0">
        {paths.map((p, i) => <path key={i} d={p.d} fill={p.color} stroke="white" strokeWidth="2" />)}
        <circle cx={cx} cy={cy} r={R * 0.5} fill="white" />
      </svg>
      <div className="space-y-1.5">
        {segments.map((s) => (
          <div key={s.label} className="flex items-center gap-2 text-sm">
            <span className="h-3 w-3 rounded-sm shrink-0" style={{ background: s.color }}></span>
            <span className="text-slate-600">{s.label}</span>
            <span className="font-bold text-slate-800">৳{(s.value).toFixed(0)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Section wrapper ──────────────────────────────────────────────────────────

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="card">
      <h2 className="mb-4 font-extrabold text-slate-800">{title}</h2>
      {children}
    </section>
  );
}

// ── Main page ────────────────────────────────────────────────────────────────

export default function Reports() {
  const { t, money, num, lang } = useI18n();
  useSession();
  const m = useMonthData();

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold">{t('রিপোর্ট ও চার্ট', 'Reports & Charts')}</h1>
      <Async loading={m.isLoading} error={m.error} onRetry={() => m.refetch()}>
        {m.data && m.summary && (
          <ReportCharts data={m.data} month={m.month} money={money} num={num} t={t} lang={lang} />
        )}
      </Async>
    </div>
  );
}

function ReportCharts({
  data, month, money, num, t, lang,
}: {
  data: MonthData;
  month: string;
  money: (v: number, compact?: boolean) => string;
  num: (v: number) => string;
  t: (bn: string, en: string) => string;
  lang: 'bn' | 'en';
}) {
  const activeMembers = data.members.filter((m) => m.isActive);
  const _approvedBazar = data.bazar.filter((b) => b.status !== 'rejected'); void _approvedBazar;
  const confirmedDeposits = data.deposits.filter((d) => d.status === 'confirmed');

  // ── 1. Member meal totals ──
  const memberMeals = activeMembers.map((mem) => {
    const entries = data.meals.filter((e) => e.memberId === mem.id);
    const total = entries.reduce((s, e) => s + e.breakfast + e.lunch + e.dinner + e.guest, 0);
    return { label: mem.name, value: total };
  }).sort((a, b) => b.value - a.value);
  const maxMeals = Math.max(...memberMeals.map((x) => x.value), 0.01);

  // ── 2. Daily total meals for current month ──
  const year = parseInt(month.slice(0, 4));
  const mo = parseInt(month.slice(5, 7));
  const daysInMonth = new Date(year, mo, 0).getDate();
  const today = new Date().toISOString().slice(0, 10);
  const dailyMeals = Array.from({ length: daysInMonth }, (_, i) => {
    const dateStr = `${month}-${String(i + 1).padStart(2, '0')}`;
    if (dateStr > today) return 0;
    return data.meals.filter((e) => e.date === dateStr).reduce((s, e) => s + e.breakfast + e.lunch + e.dinner, 0);
  });

  // ── 3. Bazar by category ──
  const catMap: Record<string, number> = {};
  data.bazar.filter((b) => b.status !== 'rejected').forEach((b) => {
    catMap[b.category] = (catMap[b.category] ?? 0) + b.amount;
  });
  const bazarByCategory = Object.entries(catMap).map(([cat, val]) => ({ label: cat, value: val }))
    .sort((a, b) => b.value - a.value).slice(0, 8);
  const maxBazar = Math.max(...bazarByCategory.map((x) => x.value), 0.01);

  // ── 4. Member deposits ──
  const memberDeposits = activeMembers.map((mem) => {
    const total = confirmedDeposits.filter((d) => d.memberId === mem.id).reduce((s, d) => s + d.amount, 0);
    return { label: mem.name, value: total };
  }).sort((a, b) => b.value - a.value);
  const maxDeposit = Math.max(...memberDeposits.map((x) => x.value), 0.01);

  // ── 5. Bazar method split (fund vs own-pocket) ──
  const totalFund = data.bazar.filter((b) => b.paidFromFund && b.status !== 'rejected').reduce((s, b) => s + b.amount, 0);
  const totalOwnPocket = data.bazar.filter((b) => !b.paidFromFund && b.status !== 'rejected').reduce((s, b) => s + b.amount, 0);

  // ── 6. Meal slot breakdown (B/L/D) across all members ──
  const totalB = data.meals.reduce((s, e) => s + e.breakfast, 0);
  const totalL = data.meals.reduce((s, e) => s + e.lunch, 0);
  const totalD = data.meals.reduce((s, e) => s + e.dinner, 0);
  const totalGuest = data.meals.reduce((s, e) => s + e.guest, 0);

  // ── Summary cards ──
  const totalApprovedBazar = data.bazar.filter((b) => b.status !== 'rejected').reduce((s, b) => s + b.amount, 0);
  const totalConfirmedDeposit = confirmedDeposits.reduce((s, d) => s + d.amount, 0);
  const totalMeals = data.meals.reduce((s, e) => s + e.breakfast + e.lunch + e.dinner + e.guest, 0);
  const mealRate = totalMeals > 0 ? totalApprovedBazar / totalMeals : 0;

  return (
    <div className="space-y-6">
      {/* Summary strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: t('মোট মিল', 'Total meals'), value: num(totalMeals), sub: `${num(activeMembers.length)} ${t('জন সদস্য', 'members')}` },
          { label: t('মিল রেট', 'Meal rate'), value: money(mealRate), sub: t('প্রতি মিল', 'per meal') },
          { label: t('মোট বাজার', 'Total bazar'), value: money(totalApprovedBazar), sub: `${data.bazar.filter((b) => b.status !== 'rejected').length} ${t('এন্ট্রি', 'entries')}` },
          { label: t('মোট জমা', 'Total deposits'), value: money(totalConfirmedDeposit), sub: `${confirmedDeposits.length} ${t('টি', 'txns')}` },
        ].map((s) => (
          <div key={s.label} className="card">
            <p className="text-xs font-semibold text-slate-500">{s.label}</p>
            <p className="mt-1 text-xl font-extrabold text-brand-dark">{s.value}</p>
            <p className="mt-0.5 text-xs text-slate-400">{s.sub}</p>
          </div>
        ))}
      </div>

      {/* Meal slot breakdown */}
      <Section title={t('মিলের ধরন বিভাজন', 'Meal slot breakdown')}>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[
            { label: t('সকাল', 'Breakfast'), value: totalB, color: 'bg-orange-100 text-orange-700' },
            { label: t('দুপুর', 'Lunch'), value: totalL, color: 'bg-blue-100 text-blue-700' },
            { label: t('রাত', 'Dinner'), value: totalD, color: 'bg-purple-100 text-purple-700' },
            { label: t('অতিথি', 'Guest'), value: totalGuest, color: 'bg-amber-100 text-amber-700' },
          ].map((slot) => (
            <div key={slot.label} className={`rounded-xl px-4 py-3 ${slot.color}`}>
              <p className="text-xs font-semibold opacity-70">{slot.label}</p>
              <p className="text-2xl font-extrabold">{num(slot.value)}</p>
            </div>
          ))}
        </div>
      </Section>

      {/* Daily meals trend */}
      <Section title={t(`দৈনিক মিলের ট্রেন্ড — ${monthLabel(month, lang)}`, `Daily meal trend — ${monthLabel(month, lang)}`)}>
        <MiniLineChart data={dailyMeals} color="#16a34a" />
        <p className="mt-2 text-xs text-slate-400">{t('প্রতিটি বিন্দু = সেই দিনের সকল সদস্যের সম্মিলিত মিল', 'Each point = total meals of all members on that day')}</p>
      </Section>

      {/* Member meal bar chart */}
      <Section title={t('সদস্য অনুযায়ী মোট মিল', 'Total meals per member')}>
        <BarChart data={memberMeals} maxVal={maxMeals} color="#16a34a" valueLabel={(v) => num(v)} />
      </Section>

      {/* Bazar breakdown */}
      {bazarByCategory.length > 0 && (
        <Section title={t('ক্যাটাগরি অনুযায়ী বাজার', 'Bazar by category')}>
          <div className="grid gap-6 grid-cols-1 md:grid-cols-2">
            <div>
              <HBarChart data={bazarByCategory} maxVal={maxBazar} color="#2563eb" valueLabel={(v) => `৳${v.toFixed(0)}`} />
            </div>
            <div>
              <DonutChart segments={[
                { label: t('ফান্ড থেকে', 'From fund'), value: totalFund, color: '#16a34a' },
                { label: t('নিজের থেকে', 'Own pocket'), value: totalOwnPocket, color: '#2563eb' },
              ]} />
              <p className="mt-3 text-xs text-slate-400">{t('ফান্ড থেকে কেনা বাজার ক্রেতাকে ক্রেডিট দেয় না', 'Fund-paid bazar does not credit the buyer')}</p>
            </div>
          </div>
        </Section>
      )}

      {/* Member deposits */}
      <Section title={t('সদস্য অনুযায়ী জমার পরিমাণ', 'Deposits per member')}>
        <BarChart data={memberDeposits} maxVal={maxDeposit} color="#7c3aed" valueLabel={(v) => money(v, true)} />
      </Section>

      {/* Daily bazar entries this month */}
      {data.bazar.filter((b) => b.status !== 'rejected').length > 0 && (
        <Section title={t('বাজারের বিবরণ', 'Bazar entries')}>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left text-xs text-slate-500">
                  <th className="py-2">{t('তারিখ', 'Date')}</th>
                  <th className="py-2">{t('কে কিনেছেন', 'Buyer')}</th>
                  <th className="py-2">{t('ক্যাটাগরি', 'Category')}</th>
                  <th className="py-2 text-right">{t('পরিমাণ', 'Amount')}</th>
                  <th className="py-2 text-center">{t('উৎস', 'Source')}</th>
                </tr>
              </thead>
              <tbody>
                {data.bazar
                  .filter((b) => b.status !== 'rejected')
                  .sort((a, b) => b.date.localeCompare(a.date))
                  .map((b) => (
                    <tr key={b.id} className="border-b border-slate-100 hover:bg-slate-50">
                      <td className="py-1.5 text-slate-500">{b.date.slice(5)}</td>
                      <td className="py-1.5 font-medium">{b.boughtByName}</td>
                      <td className="py-1.5 text-slate-500">{b.category}</td>
                      <td className="py-1.5 text-right font-bold">{money(b.amount)}</td>
                      <td className="py-1.5 text-center">
                        <span className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${b.paidFromFund ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'}`}>
                          {b.paidFromFund ? t('ফান্ড', 'Fund') : t('নিজে', 'Own')}
                        </span>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </Section>
      )}
    </div>
  );
}
