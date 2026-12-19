import { useEffect, useRef, useState, type ReactNode } from 'react';
import html2canvas from 'html2canvas';
import * as XLSX from 'xlsx';
import { http } from '../lib/api';
import { CATEGORY_BN, monthLabel, useI18n } from '../lib/i18n';
import type { Statement } from '../lib/types';
import type { MonthData } from '../lib/data';
import { useMonthData } from '../state/month';
import { useSession } from '../state/session';
import { Async, Drawer, Empty, Modal, Segmented, useAction, useConfirm, useToast } from '../components/ui';
import { Icon, type IconName } from '../components/Icon';
import { CloseMonthModal } from './CloseMonth';

function download(name: string, blob: Blob) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

const initial = (name: string) => name.trim().charAt(0).toUpperCase() || '?';

type Filter = 'all' | 'owes' | 'gets';
type Sort = 'name' | 'balance' | 'meals';

export default function Statements() {
  const { t, lang, money, num, d: dg } = useI18n();
  const { messId } = useSession();
  const confirm = useConfirm();
  const run = useAction();
  const toast = useToast();
  const m = useMonthData();
  const area = useRef<HTMLElement>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [excelModal, setExcelModal] = useState(false);
  const [excelSheets, setExcelSheets] = useState({ statements: true, deposits: true, bazar: true, meals: false });
  const [menu, setMenu] = useState(false);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [sort, setSort] = useState<Sort>('name');

  const d = m.data;
  const closing = d?.closings.find((c) => c.month === m.month);
  // A closed month shows its saved snapshot, so it never changes afterwards.
  const live = m.summary;
  const rows: Statement[] = closing && closing.snapshots.length ? closing.snapshots : live?.statements ?? [];
  const rate = closing?.mealRate ?? live?.effectiveMealRate ?? 0;
  const totalMeals = closing?.totalMeals ?? live?.totalMeals ?? 0;
  const totalBazar = closing?.totalBazar ?? live?.totalBazar ?? 0;
  const totalFixed = rows.reduce((s, r) => s + r.sharedExpensesCost, 0);
  const totalDeposits = closing && closing.snapshots.length ? rows.reduce((s, r) => s + r.totalDeposits + r.bazarPaid, 0) : live?.totalDeposits ?? 0;
  const prevCarry = rows.reduce((s, r) => s + r.previousBalance, 0);
  const cashInHand = prevCarry + totalDeposits - (totalBazar + totalFixed);
  const sorted = [...rows].sort((a, b) => a.memberName.localeCompare(b.memberName));

  const owesTotal = rows.filter((r) => r.netBalance < 0).reduce((s, r) => s + Math.abs(r.netBalance), 0);
  const getsTotal = rows.filter((r) => r.netBalance >= 0).reduce((s, r) => s + r.netBalance, 0);
  const owesCount = rows.filter((r) => r.netBalance < 0).length;
  const maxAbs = Math.max(1, ...rows.map((r) => Math.abs(r.netBalance)));

  const needle = q.trim().toLowerCase();
  const visible = sorted
    .filter((r) => !needle || r.memberName.toLowerCase().includes(needle))
    .filter((r) => filter === 'all' || (filter === 'owes' ? r.netBalance < 0 : r.netBalance >= 0))
    .sort((a, b) => sort === 'balance' ? a.netBalance - b.netBalance : sort === 'meals' ? b.totalMeals - a.totalMeals : 0);

  const openIdx = visible.findIndex((r) => r.memberId === openId);
  const open = openIdx >= 0 ? visible[openIdx] : rows.find((r) => r.memberId === openId) ?? null;
  const go = (dir: 1 | -1) => {
    if (openIdx < 0 || visible.length === 0) return;
    setOpenId(visible[(openIdx + dir + visible.length) % visible.length].memberId);
  };

  // ← / → to move between members while the panel is open
  useEffect(() => {
    if (!openId) return;
    const h = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); go(1); }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); go(-1); }
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  });

  const [closeOpen, setCloseOpen] = useState(false);
  // Only the latest closed month may be re-opened (later months carry from it).
  const isLatestClosing = !!closing && !d?.closings.some((c) => c.month > m.month);

  const reopenMonth = async () => {
    if (!closing) return;
    const ok = await confirm({
      title: t(`${monthLabel(m.month, lang)} আবার খুলবেন?`, `Re-open ${monthLabel(m.month, lang)}?`),
      message: t('চূড়ান্ত হিসাব মুছে যাবে এবং মিল, বাজার, জমা আবার এডিট করা যাবে। সংশোধনের পর আবার ক্লোজ করতে হবে। সব সদস্যকে জানানো হবে।',
        'The final statement is removed and meals, bazar and deposits become editable again. Close it again after fixing. All members are notified.'),
      confirmLabel: t('আবার খুলুন', 'Re-open month'), danger: true,
    });
    if (!ok) return;
    setBusy(true);
    await run(() => http.post(`/messes/${messId}/months/${m.month}/reopen`), t('মাস আবার খোলা হয়েছে', 'Month re-opened'));
    await m.refresh();
    setBusy(false);
  };

  const png = async () => {
    if (!area.current) return;
    setBusy(true);
    try {
      const canvas = await html2canvas(area.current, {
        backgroundColor: '#ffffff', scale: 2,
        ignoreElements: (el) => el.classList?.contains('no-print'),
      });
      canvas.toBlob((b) => b && download(`statement-${m.month}.png`, b), 'image/png');
    } catch {
      toast(t('ছবি তৈরি করা যায়নি', 'Could not create the image'), 'err');
    } finally {
      setBusy(false);
    }
  };

  const exportExcel = () => {
    if (!d) return;
    const wb = XLSX.utils.book_new();
    const label = monthLabel(m.month, lang);

    if (excelSheets.statements) {
      const ws = XLSX.utils.aoa_to_sheet([
        ['Member', 'Meals', 'Meal Rate', 'Meal Cost', 'Shared Cost', 'Total Cost', 'Deposits', 'Bazar Paid', 'Prev Balance', 'Net Balance'],
        ...sorted.map((r) => [r.memberName, r.totalMeals, r.mealRate, r.mealCost, r.sharedExpensesCost, r.totalCost, r.totalDeposits, r.bazarPaid, r.previousBalance, r.netBalance]),
      ]);
      XLSX.utils.book_append_sheet(wb, ws, 'Statements');
    }

    if (excelSheets.deposits) {
      const deps = [...d.deposits].sort((a, b) => b.date.localeCompare(a.date));
      const ws = XLSX.utils.aoa_to_sheet([
        ['Member', 'Date', 'Amount', 'Method', 'Reference', 'Note', 'Status', 'Recorded By'],
        ...deps.map((r) => [r.memberName, r.date, r.amount, r.method, r.reference, r.note, r.status, r.recordedByName]),
      ]);
      XLSX.utils.book_append_sheet(wb, ws, 'Deposits');
    }

    if (excelSheets.bazar) {
      const baz = [...d.bazar].sort((a, b) => b.date.localeCompare(a.date));
      const ws = XLSX.utils.aoa_to_sheet([
        ['Date', 'Bought By', 'Amount', 'Category', 'Note', 'Status', 'Paid From Fund'],
        ...baz.map((r) => [r.date, r.boughtByName, r.amount, r.category, r.note, r.status, r.paidFromFund ? 'Yes' : 'No']),
      ]);
      XLSX.utils.book_append_sheet(wb, ws, 'Bazar');
    }

    if (excelSheets.meals) {
      const memberMap = Object.fromEntries(d.members.map((x) => [x.id, x.name]));
      const ws = XLSX.utils.aoa_to_sheet([
        ['Member', 'Date', 'Breakfast', 'Lunch', 'Dinner', 'Guest'],
        ...d.meals.map((r) => [memberMap[r.memberId] ?? r.memberId, r.date, r.breakfast, r.lunch, r.dinner, r.guest]),
      ]);
      XLSX.utils.book_append_sheet(wb, ws, 'Meals');
    }

    XLSX.writeFile(wb, `${d.mess.name}-${label}.xlsx`);
    setExcelModal(false);
  };

  const csv = () => {
    const head = ['Member', 'Meals', 'Rate', 'Meal cost', 'Shared cost', 'Total cost', 'Deposits', 'Bazar paid', 'Previous', 'Balance'];
    const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const lines = [head, ...sorted.map((r) => [r.memberName, r.totalMeals, r.mealRate.toFixed(2), r.mealCost.toFixed(2), r.sharedExpensesCost.toFixed(2), r.totalCost.toFixed(2), r.totalDeposits.toFixed(2), r.bazarPaid.toFixed(2), r.previousBalance.toFixed(2), r.netBalance.toFixed(2)])];
    download(`statement-${m.month}.csv`, new Blob(['﻿' + lines.map((l) => l.map(esc).join(',')).join('\n')], { type: 'text/csv;charset=utf-8' }));
  };

  const exportItems: { icon: IconName; label: string; sub: string; onClick: () => void }[] = [
    { icon: 'printer', label: 'PDF', sub: t('প্রিন্ট / PDF হিসেবে সেভ', 'Print or save as PDF'), onClick: () => window.print() },
    { icon: 'image', label: t('ছবি (PNG)', 'Image (PNG)'), sub: t('শেয়ার করার জন্য', 'Good for sharing'), onClick: png },
    { icon: 'file', label: 'CSV', sub: t('সাধারণ টেবিল', 'Plain table'), onClick: csv },
    { icon: 'excel', label: 'Excel', sub: t('একাধিক শীট', 'Multiple sheets'), onClick: () => setExcelModal(true) },
  ];

  const copySummary = async () => {
    if (!open || !d) return;
    const text = memberSummaryText(open, d.mess.name, monthLabel(m.month, lang), money, num, t);
    try { await navigator.clipboard.writeText(text); toast(t('কপি হয়েছে', 'Copied to clipboard'), 'ok'); }
    catch { toast(t('কপি করা যায়নি', 'Could not copy'), 'err'); }
  };
  const navButtons = open && visible.length > 1 && openIdx >= 0 && (
    <div className="flex gap-1">
      <button aria-label={t('আগের সদস্য', 'Previous member')} className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 hover:bg-slate-50" onClick={() => go(-1)}><Icon name="chevron-left" className="h-4 w-4" /></button>
      <button aria-label={t('পরের সদস্য', 'Next member')} className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 hover:bg-slate-50" onClick={() => go(1)}><Icon name="chevron-right" className="h-4 w-4" /></button>
    </div>
  );
  const memberTitle = open && (
    <span className="flex items-center gap-3">
      <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-light text-base font-bold text-brand-dark`}>{initial(open.memberName)}</span>
      <span className="min-w-0">
        <span className="block truncate">{open.memberName}</span>
        <span className="block text-xs font-medium text-slate-500">{monthLabel(m.month, lang)}{openIdx >= 0 && ` · ${num(openIdx + 1)}/${num(visible.length)}`}</span>
      </span>
    </span>
  );
  const detailFooter = (
    <div className="flex items-center justify-between gap-2">
      <span className="hidden text-[11px] text-slate-400 sm:block">{t('← → দিয়ে সদস্য বদলান', 'Use ← → to switch members')}</span>
      <button className="btn-outline !py-1.5 !text-xs" onClick={copySummary}>
        <Icon name="file" className="h-3.5 w-3.5" />{t('সারাংশ কপি করুন', 'Copy summary')}
      </button>
    </div>
  );

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="no-print flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">{t('স্টেটমেন্ট', 'Statements')}</h1>
          <p className="text-sm text-slate-500">{monthLabel(m.month, lang)} · {t('সদস্যদের মাসিক হিসাব', 'Monthly member balances')}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="relative">
            <button className="btn-outline" disabled={!d || busy} onClick={() => setMenu((v) => !v)} aria-expanded={menu}>
              <Icon name="file" className="h-4 w-4" />{t('এক্সপোর্ট', 'Export')}
              <Icon name="chevron-right" className={`h-3.5 w-3.5 transition ${menu ? '-rotate-90' : 'rotate-90'}`} />
            </button>
            {menu && (
              <>
                <div className="fixed inset-0 z-30" onClick={() => setMenu(false)} />
                <div className="absolute right-0 z-40 mt-2 w-60 overflow-hidden rounded-xl border border-slate-100 bg-white p-1 shadow-xl">
                  {exportItems.map((it) => (
                    <button key={it.label} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left hover:bg-slate-50"
                      onClick={() => { setMenu(false); it.onClick(); }}>
                      <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-light text-brand-dark"><Icon name={it.icon} className="h-4 w-4" /></span>
                      <span>
                        <span className="block text-sm font-bold">{it.label}</span>
                        <span className="block text-[11px] text-slate-400">{it.sub}</span>
                      </span>
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
          {closing ? (
            <>
              <span className="btn cursor-default bg-emerald-50 text-emerald-700"><Icon name="check" className="h-4 w-4" />{t('মাস ক্লোজ করা হয়েছে', 'Month closed')}</span>
              {isLatestClosing && (
                <button className="btn-outline" disabled={busy} onClick={reopenMonth} title={t('ভুল সংশোধনের জন্য মাস আবার খুলুন', 'Re-open to fix a mistake')}>
                  <Icon name="lock" className="h-4 w-4" />{t('আবার খুলুন', 'Re-open')}
                </button>
              )}
            </>
          ) : (
            <button className="btn-danger" disabled={!d || !live || busy} onClick={() => setCloseOpen(true)}><Icon name="lock" className="h-4 w-4" />{t('মাস ক্লোজ করুন', 'Close month')}</button>
          )}
        </div>
      </div>

      <Async loading={m.isLoading} error={m.error} onRetry={() => m.refetch()} empty={!!d && d.members.length === 0} emptyText={t('কোনো সদস্য নেই', 'No members')}>
        {d && (
          <section ref={area} className="space-y-4 bg-white">
            {/* Hero */}
            <div className="relative overflow-hidden rounded-3xl border border-brand/15 bg-brand-light text-slate-900" style={{ printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }}>
              <div className="relative grid gap-6 p-6 sm:p-7 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-slate-600">{d.mess.name}</span>
                    <span className="text-slate-300">•</span>
                    <span className="text-sm font-semibold text-slate-600">{monthLabel(m.month, lang)}</span>
                    <span className={`ml-1 inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${closing ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                      <span className={`h-1.5 w-1.5 rounded-full ${closing ? 'bg-emerald-400' : 'animate-pulse bg-amber-400'}`} />
                      {closing ? t('চূড়ান্ত', 'Final') : t('চলমান', 'Live')}
                    </span>
                  </div>
                  <p className="mt-5 text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">{t('হাতে নগদ', 'Cash in hand')}</p>
                  <p className={`mt-1 text-4xl font-extrabold tracking-tight sm:text-5xl ${cashInHand < 0 ? 'text-red-600' : 'text-brand-dark'}`}>
                    {cashInHand < 0 ? '−' : ''}{money(Math.abs(cashInHand))}
                  </p>
                  <p className="mt-1 text-sm text-slate-500">{cashInHand >= 0 ? t('ফান্ডে উদ্বৃত্ত আছে', 'The fund is in surplus') : t('ফান্ডে ঘাটতি আছে', 'The fund is short')}</p>

                  <div className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
                    {([
                      [t('মিল রেট', 'Meal rate'), money(rate, true)],
                      [t('মোট মিল', 'Meals'), num(totalMeals)],
                      [t('মোট বাজার', 'Bazar'), money(totalBazar)],
                      [t('সদস্য', 'Members'), num(rows.length)],
                    ] as const).map(([label, value]) => (
                      <div key={label}>
                        <p className="text-[11px] font-medium text-slate-400">{label}</p>
                        <p className="mt-0.5 text-lg font-bold text-slate-900">{value}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Money flow */}
                <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-brand/10">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">{t('টাকার প্রবাহ', 'Money flow')}</p>
                  <MoneyRing
                    moneyIn={prevCarry + totalDeposits}
                    inParts={[
                      { label: t('আগের জের', 'Brought fwd'), value: prevCarry },
                      { label: t('জমা', 'Deposits'), value: totalDeposits },
                    ]}
                    outParts={[
                      { label: t('বাজার', 'Bazar'), value: totalBazar, color: '#f59e0b' },
                      { label: t('ফিক্সড', 'Fixed'), value: totalFixed, color: '#ec4899' },
                    ]}
                    money={money} t={t}
                  />
                  {closing && (
                    <p className="mt-4 border-t border-slate-100 pt-3 text-[11px] text-slate-400">
                      <Icon name="check" className="mr-1 inline h-3 w-3" />{t('ক্লোজ করেছেন', 'Closed by')} {closing.closedBy} · {dg(closing.closedAt.slice(0, 10))}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Due / credit */}
            <div className="grid gap-4 sm:grid-cols-2">
              <Tally tone="red" label={t('আদায় করতে হবে', 'To collect')} value={money(owesTotal)} count={owesCount} total={rows.length}
                sub={t('জন সদস্যের বকেয়া', 'members owe')} active={filter === 'owes'} onClick={() => setFilter(filter === 'owes' ? 'all' : 'owes')} num={num} />
              <Tally tone="green" label={t('জমা / ফেরতযোগ্য', 'In credit')} value={money(getsTotal)} count={rows.length - owesCount} total={rows.length}
                sub={t('জন সদস্যের জমা আছে', 'members in credit')} active={filter === 'gets'} onClick={() => setFilter(filter === 'gets' ? 'all' : 'gets')} num={num} />
            </div>

            {/* Members */}
            <div className="card !p-0">
              <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                <div>
                  <h2 className="text-base font-extrabold">{t('সদস্যদের ব্যালেন্স', 'Member balances')}</h2>
                  <p className="text-xs text-slate-400">{t('বিস্তারিত দেখতে কোনো সদস্যে ক্লিক করুন', 'Click a member to open the full breakdown')}</p>
                </div>
                <div className="no-print flex flex-wrap items-center gap-2">
                  <input className="input !w-44 !py-1.5" placeholder={t('খুঁজুন…', 'Search…')} value={q} onChange={(e) => setQ(e.target.value)} />
                  <Segmented value={filter} onChange={setFilter} options={[
                    { id: 'all', label: t('সব', 'All') },
                    { id: 'owes', label: t('বকেয়া', 'Due') },
                    { id: 'gets', label: t('জমা', 'Credit') },
                  ]} />
                  <select className="input !w-auto !py-1.5 text-xs" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
                    <option value="name">{t('নাম', 'Name')}</option>
                    <option value="balance">{t('বকেয়া আগে', 'Largest due')}</option>
                    <option value="meals">{t('বেশি মিল', 'Most meals')}</option>
                  </select>
                </div>
              </div>

              {visible.length === 0 ? <Empty text={t('কিছু পাওয়া যায়নি', 'Nothing found')} /> : (
                <>
                  <div className="hidden grid-cols-[minmax(0,1.6fr)_repeat(2,minmax(0,0.8fr))_minmax(0,2fr)_20px] gap-4 border-y border-slate-100 bg-slate-50/70 px-5 py-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400 md:grid">
                    <span>{t('সদস্য', 'Member')}</span>
                    <span className="text-right">{t('খরচ', 'Cost')}</span>
                    <span className="text-right">{t('দিয়েছেন', 'Paid')}</span>
                    <span className="flex items-center justify-between pr-[124px]"><span className="text-[#FF3B30]">← {t('বকেয়া', 'Due')}</span><span className="text-[#8E8E93]">0</span><span className="text-[#248A3D]">{t('জমা', 'Credit')} →</span></span>
                    <span />
                  </div>
                  <ul className="divide-y divide-[#E5E5EA] [&>li]:ml-5 [&>li]:pr-0">
                    {visible.map((r) => {
                      const owes = r.netBalance < 0;
                      const w = r.netBalance === 0 ? 0 : Math.max(4, (Math.abs(r.netBalance) / maxAbs) * 50);
                      return (
                        <li key={r.memberId}>
                          <button onClick={() => setOpenId(r.memberId)}
                            className={`group grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-4 py-3 pl-0 pr-5 text-left transition active:bg-[#E5E5EA]/60 md:grid-cols-[minmax(0,1.6fr)_repeat(2,minmax(0,0.8fr))_minmax(0,2fr)_20px] ${r.memberId === openId ? 'bg-[#F2F2F7]' : 'hover:bg-[#F2F2F7]/60'}`}>
                            <span className="flex min-w-0 items-center gap-3">
                              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-light text-sm font-bold text-brand-dark">{initial(r.memberName)}</span>
                              <span className="min-w-0">
                                <span className="block truncate font-bold text-slate-900">{r.memberName}</span>
                                <span className="block text-xs text-slate-400">{num(r.totalMeals)} {t('মিল', 'meals')} · {money(r.mealRate, true)}</span>
                              </span>
                            </span>
                            <span className="hidden text-right text-sm font-semibold tabular-nums text-slate-700 md:block">{money(r.totalCost)}</span>
                            <span className="hidden text-right text-sm font-semibold tabular-nums text-slate-700 md:block">{money(r.totalDeposits + r.bazarPaid)}</span>
                            {/* diverging balance bar */}
                            <span className="flex items-center gap-3">
                              <span className="hidden flex-1 md:block"><BalanceBar owes={owes} width={w} /></span>
                              <span className={`w-28 shrink-0 text-right text-[15px] font-semibold tabular-nums tracking-tight ${owes ? 'text-[#FF3B30]' : 'text-[#248A3D]'}`}>
                                {owes ? '−' : '+'}{money(Math.abs(r.netBalance))}
                                <span className="block text-[11px] font-normal tracking-normal text-[#8E8E93]">{owes ? t('দেবেন', 'owes') : t('পাবেন', 'gets back')}</span>
                              </span>
                            </span>
                            <span className="col-span-2 md:hidden"><BalanceBar owes={owes} width={w} /></span>
                            <Icon name="chevron-right" className="no-print hidden h-4 w-4 text-[#C7C7CC] transition group-hover:translate-x-0.5 group-hover:text-[#8E8E93] md:block" />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </>
              )}
            </div>

            <p className="px-1 text-xs text-slate-400">
              {t('উদ্বৃত্ত টাকা পরের মাসে "আগের জের (+)" এবং বকেয়া "আগের বকেয়া (−)" হিসেবে যোগ হবে।',
                'Credit carries into next month as "brought forward (+)"; dues carry as "previous due (−)".')}
            </p>
          </section>
        )}
      </Async>

      {closeOpen && live && messId && (
        <CloseMonthModal messId={messId} month={m.month} summary={live} owesTotal={owesTotal} getsTotal={getsTotal}
          onClose={() => setCloseOpen(false)} onDone={() => m.refresh()} />
      )}

      {excelModal && (
        <Modal title={t('Excel রিপোর্ট', 'Excel Export')} onClose={() => setExcelModal(false)} size="sm">
          <p className="mb-4 text-sm text-slate-500">{t('কোন শীট এক্সপোর্ট করবেন বেছে নিন', 'Choose which sheets to include')}</p>
          <div className="space-y-3">
            {([
              ['statements', t('স্টেটমেন্ট (সদস্যওয়ারি)', 'Member statements')],
              ['deposits', t('সব জমা', 'All deposits')],
              ['bazar', t('বাজার খরচ', 'Bazar expenses')],
              ['meals', t('মিল এন্ট্রি', 'Meal entries')],
            ] as [keyof typeof excelSheets, string][]).map(([key, label]) => (
              <label key={key} className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 px-4 py-3 transition-colors hover:bg-slate-50">
                <input
                  type="checkbox"
                  checked={excelSheets[key]}
                  onChange={(e) => setExcelSheets((prev) => ({ ...prev, [key]: e.target.checked }))}
                  className="h-4 w-4 rounded accent-brand"
                />
                <span className="text-sm font-medium">{label}</span>
              </label>
            ))}
          </div>
          <button className="btn-primary mt-5 w-full" disabled={!Object.values(excelSheets).some(Boolean)} onClick={exportExcel}>
            <Icon name="excel" className="h-4 w-4" />
            {t('ডাউনলোড করুন', 'Download Excel')}
          </button>
        </Modal>
      )}

      {open && d && (
        <Drawer onClose={() => setOpenId(null)} title={memberTitle} actions={navButtons} footer={detailFooter}>
          <MemberDetail key={open.memberId} s={open} data={d} money={money} num={num} t={t} lang={lang} dg={dg} />
        </Drawer>
      )}
    </div>
  );
}

// ── pieces ───────────────────────────────────────────────────────────────────

/** iOS-style diverging bar: two capsule tracks meeting at zero, system red / green fills. */
function BalanceBar({ owes, width }: { owes: boolean; width: number }) {
  const fill = Math.min(100, width * 2); // width is 0–50 (% of whole bar) → 0–100 of one half
  return (
    <span className="flex w-full items-center gap-[3px]">
      <span className="relative h-2 flex-1 overflow-hidden rounded-full bg-[#F2F2F7]">
        {owes && fill > 0 && (
          <span className="absolute right-0 top-0 h-full rounded-full bg-[#FF3B30] transition-[width] duration-500 ease-out" style={{ width: `${fill}%` }} />
        )}
      </span>
      <span className="relative h-2 flex-1 overflow-hidden rounded-full bg-[#F2F2F7]">
        {!owes && fill > 0 && (
          <span className="absolute left-0 top-0 h-full rounded-full bg-[#34C759] transition-[width] duration-500 ease-out" style={{ width: `${fill}%` }} />
        )}
      </span>
    </span>
  );
}

/** Ring = all money that came in. Coloured arcs = what was spent; green arc = what is left. */
function MoneyRing({ moneyIn, inParts, outParts, money, t }: {
  moneyIn: number;
  inParts: { label: string; value: number }[];
  outParts: { label: string; value: number; color: string }[];
  money: (v: number, dec?: boolean) => string;
  t: (bn: string, en: string) => string;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const out = outParts.reduce((s, p) => s + p.value, 0);
  const left = moneyIn - out;
  const base = Math.max(moneyIn, out, 1);
  const spentPct = moneyIn > 0 ? Math.round((out / moneyIn) * 100) : 0;
  const segs = [...outParts, ...(left > 0 ? [{ label: t('বাকি আছে', 'Left'), value: left, color: '#10b981' }] : [])];

  const R = 40, SW = 11, C = 2 * Math.PI * R, GAP = segs.filter((x) => x.value > 0).length > 1 ? 1.2 : 0;
  let off = 0;
  const arcs = segs.map((sg) => {
    const len = (sg.value / base) * C;
    const a = { ...sg, dash: Math.max(0, len - GAP), off };
    off += len;
    return a;
  });
  const cur = hover !== null ? segs[hover] : null;
  const pctOfIn = (v: number) => (moneyIn > 0 ? Math.round((v / moneyIn) * 100) : 0);

  return (
    <div className="mt-3 flex flex-col items-center gap-5 sm:flex-row sm:items-center">
      <div className="relative h-40 w-40 shrink-0">
        <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" onMouseLeave={() => setHover(null)}>
          <circle cx="50" cy="50" r={R} fill="none" stroke="#f1f5f9" strokeWidth={SW} />
          {arcs.map((a, i) => a.value > 0 && (
            <circle key={a.label} cx="50" cy="50" r={R} fill="none" stroke={a.color} strokeLinecap="butt"
              strokeWidth={hover === i ? SW + 3 : SW}
              strokeDasharray={`${a.dash} ${C - a.dash}`} strokeDashoffset={-a.off}
              opacity={hover === null || hover === i ? 1 : 0.3}
              className="cursor-pointer transition-all duration-300"
              onMouseEnter={() => setHover(i)} onClick={() => setHover(hover === i ? null : i)} />
          ))}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          {cur ? (
            <>
              <span className="text-2xl font-extrabold" style={{ color: cur.color }}>{pctOfIn(cur.value)}%</span>
              <span className="text-[11px] font-semibold text-slate-500">{cur.label}</span>
              <span className="text-[11px] font-bold text-slate-700">{money(cur.value)}</span>
            </>
          ) : (
            <>
              <span className={`text-3xl font-extrabold ${spentPct > 100 ? 'text-red-600' : 'text-slate-900'}`}>{spentPct}%</span>
              <span className="text-[11px] font-semibold text-slate-500">{t('খরচ হয়েছে', 'spent')}</span>
            </>
          )}
        </div>
      </div>

      <div className="w-full flex-1 space-y-3 text-sm">
        <div>
          <div className="flex items-baseline justify-between">
            <span className="font-bold text-slate-700">{t('এসেছে', 'In')}</span>
            <span className="font-extrabold tabular-nums text-slate-900">{money(moneyIn)}</span>
          </div>
          {inParts.map((p) => (
            <div key={p.label} className="flex justify-between pl-3 text-xs text-slate-500">
              <span>{p.label}</span><span className="tabular-nums">{money(p.value)}</span>
            </div>
          ))}
        </div>
        <div className="border-t border-slate-100 pt-2">
          <div className="flex items-baseline justify-between">
            <span className="font-bold text-slate-700">{t('খরচ', 'Out')}</span>
            <span className="font-extrabold tabular-nums text-slate-900">{money(out)}</span>
          </div>
          {segs.map((p, i) => (
            <button key={p.label} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}
              className={`-mx-1 flex w-[calc(100%+0.5rem)] items-center gap-2 rounded-md px-1 py-0.5 text-xs transition ${hover === i ? 'bg-slate-50' : ''} ${i === outParts.length ? 'mt-1 border-t border-dashed border-slate-200 pt-1.5' : ''}`}>
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: p.color }} />
              <span className={`flex-1 text-left ${i === outParts.length ? 'font-bold text-emerald-700' : 'text-slate-600'}`}>{p.label}</span>
              <span className="w-9 text-right font-semibold text-slate-400">{pctOfIn(p.value)}%</span>
              <span className={`w-20 text-right font-bold tabular-nums ${i === outParts.length ? 'text-emerald-700' : 'text-slate-700'}`}>{money(p.value)}</span>
            </button>
          ))}
          {left < 0 && (
            <p className="mt-1 rounded-md bg-red-50 px-2 py-1 text-xs font-bold text-red-600">{t('ঘাটতি', 'Short by')} {money(Math.abs(left))}</p>
          )}
        </div>
      </div>
    </div>
  );
}

function Tally({ tone, label, value, count, total, sub, active, onClick, num }: {
  tone: 'red' | 'green'; label: string; value: string; count: number; total: number; sub: string; active: boolean; onClick: () => void; num: (v: number) => string;
}) {
  const red = tone === 'red';
  return (
    <button onClick={onClick}
      className={`card flex items-center gap-4 text-left transition hover:-translate-y-0.5 hover:shadow-md ${active ? (red ? 'ring-2 ring-red-300' : 'ring-2 ring-emerald-300') : ''}`}>
      <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl text-xl font-extrabold ${red ? 'bg-red-50 text-red-500' : 'bg-emerald-50 text-emerald-500'}`}>{red ? '↓' : '↑'}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-xs font-semibold text-slate-500">{label}</span>
        <span className={`block text-2xl font-extrabold tabular-nums ${red ? 'text-red-600' : 'text-emerald-600'}`}>{value}</span>
        <span className="mt-1.5 flex items-center gap-2">
          <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
            <span className={`block h-full rounded-full ${red ? 'bg-red-400' : 'bg-emerald-400'}`} style={{ width: `${total ? (count / total) * 100 : 0}%` }} />
          </span>
          <span className="shrink-0 text-[11px] text-slate-400">{num(count)} {sub}</span>
        </span>
      </span>
    </button>
  );
}

function Line({ label, value, strong, tone, indent }: { label: ReactNode; value: string; strong?: boolean; tone?: 'green' | 'red'; indent?: boolean }) {
  return (
    <div className={`flex items-center justify-between gap-3 py-1.5 text-sm ${indent ? 'pl-4 text-xs' : ''}`}>
      <span className={strong ? 'font-bold text-slate-800' : 'text-slate-500'}>{label}</span>
      <span className={`tabular-nums ${strong ? 'font-extrabold' : 'font-semibold'} ${tone === 'green' ? 'text-emerald-700' : tone === 'red' ? 'text-red-600' : 'text-slate-800'}`}>{value}</span>
    </div>
  );
}

function MemberDetail({ s, data, money, num, t, lang, dg }: {
  s: Statement; data: MonthData; money: (v: number, dec?: boolean) => string; num: (v: number) => string;
  t: (bn: string, en: string) => string; lang: 'bn' | 'en'; dg: (v: string | number) => string;
}) {
  const [tab, setTab] = useState<'calc' | 'deposits' | 'bazar'>('calc');
  const owes = s.netBalance < 0;
  const moneyIn = s.previousBalance + s.totalDeposits + s.bazarPaid;
  const deposits = data.deposits.filter((x) => x.memberId === s.memberId).sort((a, b) => b.date.localeCompare(a.date));
  const bazar = data.bazar.filter((x) => x.boughtByMemberId === s.memberId && x.status !== 'rejected').sort((a, b) => b.date.localeCompare(a.date));
  const meals = data.meals.filter((x) => x.memberId === s.memberId);
  const mealDays = meals.filter((x) => x.breakfast + x.lunch + x.dinner > 0).length;
  const slot = {
    b: meals.reduce((a, x) => a + x.breakfast, 0),
    l: meals.reduce((a, x) => a + x.lunch, 0),
    d: meals.reduce((a, x) => a + x.dinner, 0),
    g: meals.reduce((a, x) => a + x.guest, 0),
  };
  const cat = (c: string) => (CATEGORY_BN[c] ?? [c, c])[lang === 'bn' ? 0 : 1];
  const covered = s.totalCost > 0 ? Math.min(100, (moneyIn / s.totalCost) * 100) : 100;

  return (
    <div className="space-y-5">
      {/* Balance hero */}
      <div className={`rounded-2xl p-4 ${owes ? 'bg-red-50' : 'bg-emerald-50'}`}>
        <p className="text-xs font-semibold text-slate-500">{t('নেট ব্যালেন্স', 'Net balance')}</p>
        <p className={`text-3xl font-extrabold ${owes ? 'text-red-600' : 'text-emerald-600'}`}>{owes ? '−' : '+'}{money(Math.abs(s.netBalance))}</p>
        <p className={`text-sm font-bold ${owes ? 'text-red-500' : 'text-emerald-600'}`}>
          {owes ? t('মেসকে দিতে হবে (বকেয়া)', 'Owes the mess (due)') : t('মেস থেকে পাবেন (উদ্বৃত্ত)', 'Gets back from the mess (surplus)')}
        </p>
        <div className="mt-3">
          <div className="mb-1 flex justify-between text-[11px] text-slate-500">
            <span>{t('খরচের কতটুকু দিয়েছেন', 'Cost covered')}</span>
            <span className="font-bold">{Math.round(covered)}%</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-white">
            <div className={`h-full rounded-full ${owes ? 'bg-red-400' : 'bg-emerald-500'}`} style={{ width: `${covered}%` }} />
          </div>
        </div>
      </div>

      {/* Quick facts */}
      <div className="grid grid-cols-4 gap-2 text-center">
        {([
          [t('সকাল', 'B'), slot.b, '#f59e0b'], [t('দুপুর', 'L'), slot.l, '#3b82f6'], [t('রাত', 'D'), slot.d, '#8b5cf6'], [t('অতিথি', 'G'), slot.g, '#ec4899'],
        ] as const).map(([label, v, c]) => (
          <div key={label} className="rounded-xl py-2" style={{ background: `${c}14` }}>
            <p className="text-[10px] font-bold" style={{ color: c }}>{label}</p>
            <p className="text-base font-extrabold text-slate-800">{num(v)}</p>
          </div>
        ))}
      </div>
      <p className="-mt-3 text-center text-[11px] text-slate-400">{num(mealDays)} {t('দিন মিল খেয়েছেন', 'days with meals')}</p>

      {/* Tabs */}
      <div className="flex gap-1 rounded-xl bg-slate-100 p-1">
        {([
          ['calc', t('হিসাব', 'Calculation')],
          ['deposits', `${t('জমা', 'Deposits')} (${num(deposits.length)})`],
          ['bazar', `${t('বাজার', 'Bazar')} (${num(bazar.length)})`],
        ] as const).map(([id, label]) => (
          <button key={id} onClick={() => setTab(id)}
            className={`flex-1 rounded-lg px-2 py-1.5 text-xs font-bold transition ${tab === id ? 'bg-white text-brand-dark shadow-sm' : 'text-slate-500'}`}>
            {label}
          </button>
        ))}
      </div>

      {tab === 'calc' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-100 p-3">
            <p className="mb-1 text-[11px] font-bold uppercase tracking-wide text-slate-400">{t('খরচ', 'Costs')}</p>
            <Line label={`${t('মিল খরচ', 'Meal cost')} (${num(s.totalMeals)} × ${money(s.mealRate, true)})`} value={money(s.mealCost)} />
            <Line label={t('শেয়ার্ড খরচ', 'Shared cost')} value={money(s.sharedExpensesCost)} />
            {Object.entries(s.sharedExpenseBreakdown).map(([k, v]) => <Line key={k} indent label={`↳ ${k}`} value={money(v)} />)}
            <div className="mt-1 border-t border-slate-100 pt-1"><Line strong label={t('মোট খরচ', 'Total cost')} value={money(s.totalCost)} tone="red" /></div>
          </div>

          <div className="rounded-xl border border-slate-100 p-3">
            <p className="mb-1 text-[11px] font-bold uppercase tracking-wide text-slate-400">{t('টাকার হিসাব', 'Money in')}</p>
            <Line label={t('আগের জের', 'Previous balance')} value={money(s.previousBalance)} tone={s.previousBalance < 0 ? 'red' : undefined} />
            <Line label={t('ক্যাশ জমা', 'Cash deposits')} value={money(s.totalDeposits)} />
            <Line label={t('নিজে বাজার কিনেছেন', 'Own-pocket bazar')} value={money(s.bazarPaid)} />
            <div className="mt-1 border-t border-slate-100 pt-1"><Line strong label={t('মোট', 'Total in')} value={money(moneyIn)} tone="green" /></div>
          </div>

          <div className={`flex items-center justify-between rounded-xl px-3 py-2.5 ${owes ? 'bg-red-50' : 'bg-emerald-50'}`}>
            <span className="text-sm font-bold text-slate-700">{t('মোট − খরচ', 'In − Cost')}</span>
            <span className={`text-lg font-extrabold ${owes ? 'text-red-600' : 'text-emerald-600'}`}>{owes ? '−' : '+'}{money(Math.abs(s.netBalance))}</span>
          </div>
          {s.formulaDescription && <p className="rounded-lg bg-slate-50 px-3 py-2 text-[11px] leading-relaxed text-slate-500">{s.formulaDescription}</p>}
        </div>
      )}

      {tab === 'deposits' && (
        deposits.length === 0 ? <Empty text={t('এই মাসে কোনো জমা নেই', 'No deposits this month')} icon="wallet" /> : (
          <ul className="divide-y divide-slate-100">
            {deposits.map((x) => (
              <li key={x.id} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <p className="text-sm font-semibold">{dg(x.date)} · <span className="font-normal text-slate-500">{x.method}</span></p>
                  {(x.note || x.reference) && <p className="truncate text-xs text-slate-400">{[x.reference, x.note].filter(Boolean).join(' · ')}</p>}
                </div>
                <div className="text-right">
                  <p className="text-sm font-extrabold">{money(x.amount)}</p>
                  {x.status !== 'confirmed' && <span className="chip bg-amber-100 text-amber-700">{x.status === 'pending' ? t('অপেক্ষমাণ', 'Pending') : x.status}</span>}
                </div>
              </li>
            ))}
          </ul>
        )
      )}

      {tab === 'bazar' && (
        bazar.length === 0 ? <Empty text={t('এই মাসে কোনো বাজার করেননি', 'No bazar this month')} icon="cart" /> : (
          <ul className="divide-y divide-slate-100">
            {bazar.map((x) => (
              <li key={x.id} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <p className="text-sm font-semibold">{dg(x.date)} · <span className="font-normal text-slate-500">{cat(x.category)}</span></p>
                  {x.note && <p className="truncate text-xs text-slate-400">{x.note}</p>}
                </div>
                <div className="text-right">
                  <p className="text-sm font-extrabold">{money(x.amount)}</p>
                  <span className={`chip ${x.paidFromFund ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'}`}>
                    {x.paidFromFund ? t('ফান্ড', 'Fund') : t('নিজে', 'Own')}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )
      )}
    </div>
  );
}

function memberSummaryText(s: Statement, mess: string, month: string, money: (v: number, dec?: boolean) => string, num: (v: number) => string, t: (bn: string, en: string) => string) {
  const owes = s.netBalance < 0;
  return [
    `${mess} — ${month}`,
    `${s.memberName}`,
    `${t('মিল', 'Meals')}: ${num(s.totalMeals)} × ${money(s.mealRate, true)} = ${money(s.mealCost)}`,
    `${t('শেয়ার্ড খরচ', 'Shared cost')}: ${money(s.sharedExpensesCost)}`,
    `${t('মোট খরচ', 'Total cost')}: ${money(s.totalCost)}`,
    `${t('আগের জের', 'Previous balance')}: ${money(s.previousBalance)}`,
    `${t('জমা', 'Deposits')}: ${money(s.totalDeposits)}`,
    `${t('নিজে বাজার', 'Own bazar')}: ${money(s.bazarPaid)}`,
    `${owes ? t('দেবেন', 'Owes') : t('পাবেন', 'Gets back')}: ${money(Math.abs(s.netBalance))}`,
  ].join('\n');
}
