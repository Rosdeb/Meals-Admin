import { useState } from 'react';
import { http } from '../lib/api';
import { toPaisa } from '../lib/data';
import { todayStr } from '../lib/dates';
import { CATEGORY_BN, useI18n } from '../lib/i18n';
import { CATEGORIES, type Bazar, type Category } from '../lib/types';
import { useMonthData } from '../state/month';
import { useSession } from '../state/session';
import { Async, Chip, Field, Modal, useAction, useConfirm, useToast, ClosedMonthNotice } from '../components/ui';
import { Tabs, useTab } from '../components/Tabs';
import { Icon } from '../components/Icon';

export function useCat() {
  const { lang } = useI18n();
  return (c: string) => (CATEGORY_BN[c] ?? CATEGORY_BN.other)[lang === 'bn' ? 0 : 1];
}

export default function BazarPage() {
  const { t, num } = useI18n();
  const { messId } = useSession();
  const cat = useCat();
  const confirm = useConfirm();
  const run = useAction();
  const m = useMonthData();
  const monthClosed = !!m.data?.closings.some((c) => c.month === m.month);
  const [tab, setTab] = useTab(['pending', 'all'], 'all');
  const [adding, setAdding] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const { money, d: dg } = useI18n();

  const pending = m.data?.bazar.filter((b) => b.status === 'pending') ?? [];
  const all = [...(m.data?.bazar ?? [])].sort((a, b) => b.date.localeCompare(a.date));
  const approvedTotal = all.filter((b) => b.status === 'approved').reduce((s, b) => s + b.amount, 0);

  const decide = async (b: Bazar, approve: boolean) => {
    const ok = await confirm({
      title: approve ? t('বাজার অনুমোদন করবেন?', 'Approve this bazar?') : t('বাজার বাতিল করবেন?', 'Reject this bazar?'),
      message: `${b.boughtByName} — ${cat(b.category)} (${dg(b.date)}): ${money(b.amount)}`,
      danger: !approve,
    });
    if (!ok) return;
    setBusyId(b.id);
    await run(() => http.put(`/messes/${messId}/bazar/${b.id}/status`, { status: approve ? 'APPROVED' : 'REJECTED' }),
      approve ? t('অনুমোদন করা হয়েছে (মিল রেটে ধরা হবে)', 'Approved (counts toward the meal rate)') : t('বাতিল করা হয়েছে', 'Rejected'));
    await m.refresh();
    setBusyId(null);
  };

  const statusChip = (s: Bazar['status']) =>
    s === 'approved' ? <Chip color="green">{t('অনুমোদিত', 'Approved')}</Chip> : s === 'pending' ? <Chip color="amber">{t('অপেক্ষমাণ', 'Pending')}</Chip> : <Chip color="red">{t('বাতিল', 'Rejected')}</Chip>;

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">{t('বাজার', 'Bazar')}</h1>
        <button className="btn-primary" disabled={!m.data || monthClosed} onClick={() => setAdding(true)}><Icon name="plus" className="h-4 w-4" />{t('বাজার যোগ', 'Add bazar')}</button>
      </div>
      <ClosedMonthNotice closed={monthClosed} />
      <Tabs active={tab} onChange={setTab} tabs={[
        { id: 'pending', label: <>{t('অনুমোদন', 'Approvals')}{pending.length > 0 && <span className="ml-1.5"><Chip color="amber">{num(pending.length)}</Chip></span>}</> },
        { id: 'all', label: t('সব বাজার', 'All bazar') },
      ]} />
      <Async loading={m.isLoading} error={m.error} onRetry={() => m.refetch()}>
        {tab === 'pending' ? (
          pending.length === 0 ? <p className="py-12 text-center text-slate-500"><Icon name="check" className="mx-auto mb-2 h-9 w-9 text-emerald-500" />{t('কোনো অপেক্ষমাণ বাজার নেই', 'No pending bazar')}</p> : (
            <div className="grid gap-3 md:grid-cols-2">
              {pending.map((b) => (
                <div key={b.id} className="card">
                  <div className="flex items-center justify-between"><b>{cat(b.category)} • {money(b.amount)}</b><span className="text-sm text-slate-500">{dg(b.date)}</span></div>
                  <p className="mt-1 text-sm text-slate-500">{t('কিনেছেন', 'Bought by')}: {b.boughtByName}</p>
                  {b.note && <p className="text-sm">{b.note}</p>}
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <button className="btn-outline !border-red-500 !text-red-600" disabled={busyId === b.id} onClick={() => decide(b, false)}>{t('বাতিল করুন', 'Reject')}</button>
                    <button className="btn-primary" disabled={busyId === b.id} onClick={() => decide(b, true)}>{t('অনুমোদন', 'Approve')}</button>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : all.length === 0 ? <p className="py-12 text-center text-slate-500"><Icon name="cart" className="mx-auto mb-2 h-9 w-9 text-slate-400" />{t('এই মাসে কোনো বাজার নেই', 'No bazar this month')}</p> : (
          <div className="card !p-0">
            <div className="border-b border-slate-100 px-4 py-3 text-sm font-bold">{t('অনুমোদিত মোট', 'Approved total')}: {money(approvedTotal)}</div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-sm">
                <tbody>
                  {all.map((b) => (
                    <tr key={b.id} className="border-b border-slate-100 last:border-0">
                      <td className="px-4 py-3"><div className="font-semibold">{cat(b.category)}</div><div className="text-xs text-slate-500">{dg(b.date)} • {b.boughtByName}</div></td>
                      <td className="px-2 text-xs text-slate-500">{b.paidFromFund ? t('মেসের জমা তহবিল থেকে', 'From mess fund') : ''}</td>
                      <td className="px-4 text-right font-bold">{money(b.amount)}</td>
                      <td className="px-4 text-right">{statusChip(b.status)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </Async>
      {adding && m.data && <AddBazar members={m.data.members.filter((x) => x.isActive)} onClose={() => setAdding(false)} onDone={m.refresh} />}
    </div>
  );
}

interface Line { id: number; category: Category; amount: string }

/** One purchase split across categories: each filled row becomes its own entry (the backend keeps one category per entry). */
function AddBazar({ members, onClose, onDone }: { members: { id: string; name: string; userId: string }[]; onClose: () => void; onDone: () => Promise<unknown> }) {
  const { t, money } = useI18n();
  const { messId, user } = useSession();
  const cat = useCat();
  const confirm = useConfirm();
  const toast = useToast();
  const [buyer, setBuyer] = useState(members.find((x) => x.userId === user?.id)?.id ?? members[0]?.id ?? '');
  const [date, setDate] = useState(todayStr());
  const [fromFund, setFromFund] = useState(false);
  const [note, setNote] = useState('');
  const [lines, setLines] = useState<Line[]>([{ id: 1, category: 'rice', amount: '' }]);
  const [busy, setBusy] = useState(false);

  const total = lines.reduce((s, l) => s + (parseFloat(l.amount) || 0), 0);
  const patch = (id: number, p: Partial<Line>) => setLines((ls) => ls.map((l) => (l.id === id ? { ...l, ...p } : l)));

  const submit = async () => {
    const filled = lines.filter((l) => (parseFloat(l.amount) || 0) > 0);
    if (filled.length === 0) return toast(t('কমপক্ষে একটি আইটেমের টাকা দিন', 'Enter an amount for at least one item'), 'err');
    const who = members.find((x) => x.id === buyer)?.name ?? '';
    if (!(await confirm({ title: t('বাজার যোগ করবেন?', 'Add this bazar?'), message: t(`${who} — মোট ${money(total)} (${filled.length}টি আইটেম)`, `${who} — total ${money(total)} (${filled.length} items)`) }))) return;
    setBusy(true);
    let created = 0;
    try {
      for (const l of filled) {
        await http.post(`/messes/${messId}/bazar`, {
          date, amountPaisa: toPaisa(parseFloat(l.amount)), category: l.category, boughtByMemberId: buyer,
          ...(note.trim() ? { note: note.trim() } : {}), ...(fromFund ? { paidFromFund: true } : {}),
        });
        created++;
      }
      toast(t('বাজার যোগ হয়েছে', 'Bazar added'), 'ok');
      onClose();
    } catch {
      // some rows may already be saved: say so, so nothing is added twice
      toast(t(`${created}টি সংরক্ষিত হয়েছে, বাকিগুলো হয়নি। তালিকা দেখে আবার চেষ্টা করুন।`, `${created} saved, the rest failed. Check the list and try again.`), 'err');
    } finally {
      await onDone();
      setBusy(false);
    }
  };

  return (
    <Modal title={t('বাজার যোগ', 'Add bazar')} onClose={onClose}>
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('কে কিনেছেন', 'Bought by')}>
            <select className="input" value={buyer} onChange={(e) => setBuyer(e.target.value)}>{members.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
          </Field>
          <Field label={t('তারিখ', 'Date')}><input type="date" className="input" value={date} max={todayStr()} onChange={(e) => e.target.value && setDate(e.target.value)} /></Field>
        </div>
        <div>
          <span className="label">{t('আইটেম ও টাকা', 'Items and amounts')}</span>
          <div className="space-y-2">
            {lines.map((l) => (
              <div key={l.id} className="flex gap-2">
                <select className="input" value={l.category} onChange={(e) => patch(l.id, { category: e.target.value as Category })}>
                  {CATEGORIES.map((c) => <option key={c} value={c}>{cat(c)}</option>)}
                </select>
                <input className="input" inputMode="decimal" placeholder="৳" value={l.amount} onChange={(e) => patch(l.id, { amount: e.target.value })} />
                <button className="btn-outline !px-3" disabled={lines.length === 1} aria-label="remove" onClick={() => setLines((ls) => ls.filter((x) => x.id !== l.id))}><Icon name="minus" className="h-4 w-4" /></button>
              </div>
            ))}
          </div>
          <button className="btn-outline mt-2" onClick={() => setLines((ls) => [...ls, { id: Math.max(...ls.map((x) => x.id)) + 1, category: 'fish', amount: '' }])}><Icon name="plus" className="h-4 w-4" />{t('আরেকটি আইটেম', 'Add item')}</button>
        </div>
        <Field label={t('নোট (ঐচ্ছিক)', 'Note (optional)')}><input className="input" value={note} onChange={(e) => setNote(e.target.value)} /></Field>
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" className="mt-1" checked={fromFund} onChange={(e) => setFromFund(e.target.checked)} />
          <span><b>{t('মেসের জমা তহবিল থেকে', 'Paid from the mess fund')}</b><br /><span className="text-xs text-slate-500">{t('কারও জমায় যোগ হবে না, শুধু মিল রেটে ধরা হবে', 'Nobody is credited; it only counts toward the meal rate')}</span></span>
        </label>
        <div className="flex items-center justify-between pt-1">
          <b className="text-lg">{t('মোট', 'Total')}: {money(total)}</b>
          <button className="btn-primary" disabled={busy} onClick={submit}>{busy ? '…' : t('সংরক্ষণ করুন', 'Save')}</button>
        </div>
      </div>
    </Modal>
  );
}
