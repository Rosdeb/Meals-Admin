import { useRef, useState } from 'react';
import html2canvas from 'html2canvas';
import * as XLSX from 'xlsx';
import { http } from '../lib/api';
import { monthLabel, useI18n } from '../lib/i18n';
import type { Statement } from '../lib/types';
import { useMonthData } from '../state/month';
import { useSession } from '../state/session';
import { Async, Modal, useAction, useConfirm, useToast } from '../components/ui';
import { Icon } from '../components/Icon';

function download(name: string, blob: Blob) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export default function Statements() {
  const { t, lang, money, num, d: dg } = useI18n();
  const { messId } = useSession();
  const confirm = useConfirm();
  const run = useAction();
  const toast = useToast();
  const m = useMonthData();
  const area = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState<Statement | null>(null);
  const [busy, setBusy] = useState(false);
  const [excelModal, setExcelModal] = useState(false);
  const [excelSheets, setExcelSheets] = useState({ statements: true, deposits: true, bazar: true, meals: false });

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

  const closeMonth = async () => {
    if (!live || closing) return;
    const ok = await confirm({
      title: t(`${monthLabel(m.month, lang)} মাস ক্লোজ করবেন?`, `Close ${monthLabel(m.month, lang)}?`),
      message: t(`মিল রেট ${money(live.effectiveMealRate, true)}, মোট মিল ${num(live.totalMeals)}, মোট বাজার ${money(live.totalBazar)}। ক্লোজ করলে এই মাসের মিল লক হবে এবং হিসাব চূড়ান্ত হবে।`,
        `Meal rate ${money(live.effectiveMealRate, true)}, total meals ${num(live.totalMeals)}, total bazar ${money(live.totalBazar)}. Closing locks this month's meals and finalises the statement.`),
      confirmLabel: t('ক্লোজ করুন', 'Close month'), danger: true,
    });
    if (!ok) return;
    setBusy(true);
    await run(() => http.post(`/messes/${messId}/months/${m.month}/close`, {
      totalMeals: live.totalMeals, totalBazar: live.totalBazar, mealRate: live.effectiveMealRate, snapshots: live.statements,
    }), t('মাস ক্লোজ হয়েছে', 'Month closed'));
    await m.refresh();
    setBusy(false);
  };

  const png = async () => {
    if (!area.current) return;
    setBusy(true);
    try {
      const canvas = await html2canvas(area.current, { backgroundColor: '#ffffff', scale: 2 });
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

  return (
    <div>
      <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">{t('স্টেটমেন্ট', 'Statements')}</h1>
        <div className="flex flex-wrap gap-2">
          <button className="btn-outline" disabled={!d || busy} onClick={() => window.print()}><Icon name="printer" className="h-4 w-4" />PDF</button>
          <button className="btn-outline" disabled={!d || busy} onClick={png}><Icon name="image" className="h-4 w-4" />{t('ছবি', 'Image')}</button>
          <button className="btn-outline" disabled={!d || busy} onClick={csv}><Icon name="file" className="h-4 w-4" />CSV</button>
          <button className="btn-outline" disabled={!d || busy} onClick={() => setExcelModal(true)}><Icon name="excel" className="h-4 w-4" />Excel</button>
          <button className="btn-danger" disabled={!d || busy || !!closing} onClick={closeMonth}><Icon name="lock" className="h-4 w-4" />{closing ? t('মাস ক্লোজ করা হয়েছে', 'Month closed') : t('মাস ক্লোজ করুন', 'Close month')}</button>
        </div>
      </div>

      <Async loading={m.isLoading} error={m.error} onRetry={() => m.refetch()} empty={!!d && d.members.length === 0} emptyText={t('কোনো সদস্য নেই', 'No members')}>
        {d && (
          <div ref={area} className="space-y-5 bg-white p-1 text-slate-900">

            {/* ── Summary banner ── */}
            <div className="overflow-hidden rounded-2xl bg-brand text-white shadow-lg">
              <div className="px-5 pt-5 pb-4">

                {/* top: mess name + status badge */}
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xl font-extrabold tracking-tight leading-tight">{d.mess.name}</p>
                    <p className="mt-0.5 text-sm text-white/60">{t('মাসিক হিসাব বিবরণী', 'Monthly statement')} • {monthLabel(m.month, lang)}</p>
                  </div>
                  <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold
                    ${closing ? 'border-white/30 bg-white/15 text-white' : 'border-white/20 bg-white/10 text-white/80'}`}>
                    <Icon name={closing ? 'check' : 'trending'} className="h-3 w-3" />
                    {closing ? t('চূড়ান্ত', 'Final') : t('চলমান', 'In progress')}
                  </span>
                </div>

                {/* divider */}
                <div className="mt-4 border-t border-white/15" />

                {/* 3 big stat blocks */}
                <div className="mt-4 grid grid-cols-3 gap-2">
                  {[
                    { label: t('মিল রেট', 'Meal rate'), value: money(rate, true), sub: `${num(totalMeals)} ${t('মিল', 'meals')}` },
                    { label: t('মোট বাজার', 'Total bazar'), value: money(totalBazar), sub: t('অনুমোদিত', 'approved') },
                    { label: t('হাতে নগদ', 'Cash in hand'), value: money(cashInHand), sub: cashInHand >= 0 ? t('উদ্বৃত্ত', 'surplus') : t('ঘাটতি', 'deficit'), accent: cashInHand >= 0 ? 'text-white' : 'text-red-300' },
                  ].map((s) => (
                    <div key={s.label} className="rounded-xl bg-white/10 px-3 py-3">
                      <p className="text-[10px] font-semibold uppercase tracking-widest text-white/50">{s.label}</p>
                      <p className={`mt-1.5 text-lg font-extrabold leading-none ${(s as any).accent ?? 'text-white'}`}>{s.value}</p>
                      <p className="mt-1 text-[10px] text-white/40">{s.sub}</p>
                    </div>
                  ))}
                </div>

                {/* secondary row */}
                <div className="mt-3 grid grid-cols-3 divide-x divide-white/10 border-t border-white/15 pt-3 text-center">
                  {[
                    [t('মোট জমা', 'Deposits'), money(totalDeposits)],
                    [t('ফিক্সড খরচ', 'Fixed costs'), money(totalFixed)],
                    [t('আগের জের', 'Prev carry'), money(prevCarry)],
                  ].map(([label, val]) => (
                    <div key={label as string} className="px-2">
                      <p className="text-[10px] text-white/40">{label}</p>
                      <p className="mt-0.5 text-sm font-bold text-white/80">{val}</p>
                    </div>
                  ))}
                </div>
              </div>

              {closing && (
                <div className="border-t border-white/15 px-5 py-2.5 text-xs text-white/40">
                  <Icon name="check" className="mr-1 inline h-3 w-3" />
                  {t('ক্লোজ করেছেন', 'Closed by')}: {closing.closedBy} • {dg(closing.closedAt.slice(0, 10))}
                </div>
              )}
            </div>

            {/* ── Member balance cards ── */}
            <div>
              <h2 className="mb-3 text-sm font-extrabold uppercase tracking-wide text-slate-400">{t('সদস্যদের হিসাব', 'Member breakdown')}</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {sorted.map((r) => {
                  const owes = r.netBalance < 0;
                  return (
                    <button key={r.memberId} onClick={() => setOpen(r)}
                      className={`card text-left transition hover:shadow-md active:scale-[0.99] ${owes ? 'border-red-100' : 'border-emerald-100'}`}>
                      {/* top row: name + balance pill */}
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-extrabold text-slate-800">{r.memberName}</p>
                          <p className="text-xs text-slate-400">{num(r.totalMeals)} {t('মিল', 'meals')} • {money(r.mealCost)} {t('খরচ', 'cost')}</p>
                        </div>
                        <div className={`shrink-0 rounded-xl px-3 py-2 text-center ${owes ? 'bg-red-50' : 'bg-emerald-50'}`}>
                          <p className={`text-xl font-extrabold leading-none ${owes ? 'text-red-600' : 'text-emerald-600'}`}>
                            {owes ? '−' : '+'}{money(Math.abs(r.netBalance))}
                          </p>
                          <p className={`mt-0.5 text-[11px] font-bold ${owes ? 'text-red-400' : 'text-emerald-500'}`}>
                            {owes ? t('দেবেন', 'owes') : t('পাবেন', 'gets')}
                          </p>
                        </div>
                      </div>

                      {/* bottom stats row */}
                      <div className="mt-3 grid grid-cols-3 divide-x divide-slate-100 border-t border-slate-100 pt-3">
                        {[
                          [t('জমা', 'Deposits'), money(r.totalDeposits)],
                          [t('বাজার', 'Bazar paid'), money(r.bazarPaid)],
                          [t('আগের জের', 'Prev bal'), money(r.previousBalance)],
                        ].map(([label, val]) => (
                          <div key={label as string} className="px-2 text-center first:pl-0 last:pr-0">
                            <p className="text-[10px] text-slate-400">{label}</p>
                            <p className="text-xs font-bold text-slate-700">{val}</p>
                          </div>
                        ))}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <p className="px-1 text-xs text-slate-400">
              {t('উদ্বৃত্ত টাকা পরের মাসে "আগের জের (+)" এবং বকেয়া "আগের বকেয়া (−)" হিসেবে যোগ হবে।',
                'Surplus carries into next month as "previous balance (+)" and dues as "previous due (−)".')}
            </p>
          </div>
        )}
      </Async>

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
              <label key={key} className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 px-4 py-3 hover:bg-slate-50 transition-colors">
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
          <button
            className="btn-primary mt-5 w-full"
            disabled={!Object.values(excelSheets).some(Boolean)}
            onClick={exportExcel}
          >
            <Icon name="excel" className="h-4 w-4" />
            {t('ডাউনলোড করুন', 'Download Excel')}
          </button>
        </Modal>
      )}

      {open && (
        <Modal title={open.memberName} onClose={() => setOpen(null)} size="sm">
          {/* balance hero */}
          <div className={`-mx-5 -mt-4 mb-4 px-5 py-4 ${open.netBalance >= 0 ? 'bg-emerald-50' : 'bg-red-50'}`}>
            <p className="text-xs font-semibold text-slate-500">{t('নেট ব্যালেন্স', 'Net balance')}</p>
            <p className={`text-3xl font-extrabold ${open.netBalance >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
              {open.netBalance >= 0 ? '+' : '−'}{money(Math.abs(open.netBalance))}
            </p>
            <p className={`text-sm font-bold ${open.netBalance >= 0 ? 'text-emerald-500' : 'text-red-400'}`}>
              {open.netBalance >= 0 ? t('পাবেন (উদ্বৃত্ত)', 'Gets back (surplus)') : t('দেবেন (বকেয়া)', 'Owes (due)')}
            </p>
          </div>
          <dl className="space-y-2 text-sm">
            {([
              [t('মোট মিল', 'Total meals'), num(open.totalMeals)],
              [t('মিল রেট', 'Meal rate'), money(open.mealRate, true)],
              [t('মিল খরচ', 'Meal cost'), money(open.mealCost)],
              [t('শেয়ার্ড খরচ', 'Shared cost'), money(open.sharedExpensesCost)],
              ...Object.entries(open.sharedExpenseBreakdown).map(([k, v]) => [`  ↳ ${k}`, money(v)] as [string, string]),
              [t('মোট খরচ', 'Total cost'), money(open.totalCost)],
            ] as [string, string][]).map(([k, v], i) => (
              <div key={i} className="flex justify-between gap-3 border-b border-slate-100 pb-2">
                <dt className="text-slate-500">{k}</dt><dd className="font-semibold">{v}</dd>
              </div>
            ))}
            <div className="pt-1">
              <p className="mb-1 text-xs font-bold uppercase tracking-wide text-slate-400">{t('টাকার হিসাব', 'Money in')}</p>
              {([
                [t('আগের জের', 'Previous balance'), money(open.previousBalance)],
                [t('ক্যাশ জমা', 'Cash deposits'), money(open.totalDeposits)],
                [t('নিজে বাজার কিনেছেন', 'Own-pocket bazar'), money(open.bazarPaid)],
              ] as [string, string][]).map(([k, v], i) => (
                <div key={i} className="flex justify-between gap-3 py-1">
                  <dt className="text-slate-500">{k}</dt><dd className="font-semibold text-emerald-700">{v}</dd>
                </div>
              ))}
            </div>
          </dl>
        </Modal>
      )}
    </div>
  );
}
