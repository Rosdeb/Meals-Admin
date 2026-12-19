import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { http } from '../lib/api';
import { loadPendingRequests } from '../lib/data';
import { shiftDay, todayStr } from '../lib/dates';
import { useI18n } from '../lib/i18n';
import type { MealEntry, MealRequest, Member } from '../lib/types';
import { useMonthData } from '../state/month';
import { useSession } from '../state/session';
import { Async, Chip, useAction, useConfirm, useToast } from '../components/ui';
// useConfirm still used in Requests component
import { Tabs, useTab } from '../components/Tabs';
import { Icon } from '../components/Icon';
import MealCalendar from './MealCalendar';

const half = (v: number) => Math.min(4, Math.max(0, Math.round(v * 2)));
const step = (v: number, dir: 1 | -1) => Math.min(2, Math.max(0, Math.round((v + dir * 0.5) * 2) / 2));

export default function Meals() {
  const { t, num } = useI18n();
  const { messId } = useSession();
  const [tab, setTab] = useTab(['edit', 'calendar', 'requests'], 'edit');
  const reqs = useQuery({ queryKey: ['requests', messId], queryFn: () => loadPendingRequests(messId!), enabled: !!messId });
  const n = reqs.data?.length ?? 0;
  const [calendarDate, setCalendarDate] = useState(todayStr());

  const goToEdit = (date: string) => { setCalendarDate(date); setTab('edit'); };

  return (
    <div>
      <h1 className="mb-4 text-2xl font-extrabold">{t('মিল', 'Meals')}</h1>
      <Tabs active={tab} onChange={setTab} tabs={[
        { id: 'edit', label: t('মিল এডিট', 'Edit meals') },
        { id: 'calendar', label: t('ক্যালেন্ডার', 'Calendar') },
        { id: 'requests', label: <>{t('অনুরোধ', 'Requests')}{n > 0 && <span className="ml-1.5"><Chip color="amber">{num(n)}</Chip></span>}</> },
      ]} />
      {tab === 'edit' ? <EditMeals initialDate={calendarDate} /> : tab === 'calendar' ? <MealCalendar onDayClick={goToEdit} /> : <Requests />}
    </div>
  );
}

function EditMeals({ initialDate }: { initialDate: string }) {
  const { t, num } = useI18n();
  const { messId, mess } = useSession();
  const run = useAction();
  const toast = useToast();
  const [date, setDate] = useState(initialDate);
  const isFuture = date > todayStr();
  const isToday = date === todayStr();
  const m = useMonthData(date.slice(0, 7));
  const [busy, setBusy] = useState(false);

  // local edits: memberId → pending MealEntry (not yet saved)
  const [edits, setEdits] = useState<Record<string, MealEntry>>({});
  const hasEdits = Object.keys(edits).length > 0;

  // reset edits when date changes
  const changeDate = (d: string) => { setDate(d); setEdits({}); };

  const savedEntry = (mem: Member): MealEntry => {
    const e = m.data?.meals.find((x) => x.memberId === mem.id && x.date === date);
    return e ?? { memberId: mem.id, date, breakfast: 0, lunch: 0, dinner: 0, guest: 0, locked: false };
  };
  const entryFor = (mem: Member): MealEntry => edits[mem.id] ?? savedEntry(mem);

  const closed = !!m.data?.closings.some((c) => c.month === date.slice(0, 7));
  const active = m.data?.members.filter((x) => x.isActive) ?? [];
  const canEdit = !busy && !isFuture && !closed;

  const adjust = (mem: Member, slot: 'breakfast' | 'lunch' | 'dinner', dir: 1 | -1) => {
    if (!canEdit) return;
    const cur = entryFor(mem);
    if (cur.locked) return;
    const nv = step(cur[slot], dir);
    setEdits((prev) => ({ ...prev, [mem.id]: { ...cur, [slot]: nv } }));
  };

  const setAll = (val: number) => {
    if (!canEdit) return;
    const next: Record<string, MealEntry> = {};
    active.forEach((mem) => { next[mem.id] = { ...savedEntry(mem), breakfast: val, lunch: val, dinner: val }; });
    setEdits(next);
  };

  const applyDefaults = () => {
    if (!canEdit) return;
    const s = mess?.settings;
    const db = s?.defaultBreakfast ?? 0;
    const dl = s?.defaultLunch ?? 1;
    const dd = s?.defaultDinner ?? 1;
    const next: Record<string, MealEntry> = {};
    active.forEach((mem) => { next[mem.id] = { ...savedEntry(mem), breakfast: db, lunch: dl, dinner: dd }; });
    setEdits(next);
  };

  const save = async () => {
    if (!hasEdits || busy) return;
    const entries = Object.values(edits);
    setBusy(true);
    await run(async () => {
      await http.put(`/messes/${messId}/meals/${date}/bulk`, {
        entries: entries.map((e) => ({
          memberId: e.memberId, breakfastHalf: half(e.breakfast), lunchHalf: half(e.lunch),
          dinnerHalf: half(e.dinner), guestHalf: Math.min(20, Math.max(0, Math.round(e.guest * 2))),
        })),
        reason: 'Admin panel edit',
      });
    }, t('মিল সেভ হয়েছে', 'Meals saved'));
    setEdits({});
    await m.refresh();
    setBusy(false);
  };

  const discard = () => { setEdits({}); toast(t('পরিবর্তন বাতিল', 'Changes discarded'), 'ok'); };

  const slotKeys: ('breakfast' | 'lunch' | 'dinner')[] = ['breakfast', 'lunch', 'dinner'];
  const slotLabels = [t('সকাল', 'B'), t('দুপুর', 'L'), t('রাত', 'D')];
  const slotColors = ['text-orange-500', 'text-blue-500', 'text-purple-500'];
  const valColor = (v: number) => v === 0 ? 'text-slate-300' : v === 0.5 ? 'text-amber-500' : v >= 1 ? 'text-emerald-600' : 'text-slate-700';

  return (
    <div className="card">
      {/* date picker row */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <button className="btn-outline px-2.5" onClick={() => changeDate(shiftDay(date, -1))}>‹</button>
        <input type="date" className="input !w-auto" value={date} max={todayStr()} onChange={(e) => e.target.value && changeDate(e.target.value)} />
        <button className="btn-outline px-2.5" disabled={date >= todayStr()} onClick={() => changeDate(shiftDay(date, 1))}>›</button>
        {isToday && <Chip color="green">{t('আজ', 'Today')}</Chip>}
        <div className="ml-auto flex gap-1.5">
          <button className="btn-outline text-xs !border-brand/40 !text-brand" disabled={!canEdit || active.length === 0} onClick={applyDefaults} title={t('সেটিংস-এর ডিফল্ট মিল সব সদস্যে লাগাও', 'Apply mess default meals to all members')}>
            <Icon name="bolt" className="h-3.5 w-3.5" />{t('ডিফল্ট', 'Defaults')}
          </button>
          <button className="btn-outline text-xs" disabled={!canEdit || active.length === 0} onClick={() => setAll(1)}>
            <Icon name="bolt" className="h-3.5 w-3.5" />{t('সব → ১', 'All 1')}
          </button>
          <button className="btn-outline text-xs !border-slate-300 !text-slate-500" disabled={!canEdit || active.length === 0} onClick={() => setAll(0)}>
            <Icon name="close" className="h-3.5 w-3.5" />{t('সব → ০', 'All 0')}
          </button>
        </div>
      </div>

      {isFuture && <p className="mb-3 flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800"><Icon name="lock" className="h-4 w-4 shrink-0" />{t('আগামী দিনের মিল পরিবর্তন করা যায় না', 'Future meals are locked')}</p>}
      {closed && <p className="mb-3 flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800"><Icon name="lock" className="h-4 w-4 shrink-0" />{t('এই মাস ক্লোজ করা হয়েছে', 'This month is closed')}</p>}

      <Async loading={m.isLoading} error={m.error} onRetry={() => m.refetch()} empty={active.length === 0} emptyText={t('কোনো সক্রিয় সদস্য নেই', 'No active members')}>
        {/* column headers */}
        <div className="mb-2 grid items-center gap-2 text-xs font-bold text-slate-400" style={{ gridTemplateColumns: '1fr repeat(3, 120px) 48px' }}>
          <span>{t('সদস্য', 'Member')}</span>
          {slotLabels.map((s, si) => <span key={si} className={`text-center ${slotColors[si]}`}>{s}</span>)}
          <span className="text-center">{t('মোট', 'Tot')}</span>
        </div>

        <div className="space-y-1">
          {active.map((mem) => {
            const e = entryFor(mem);
            const isDirty = !!edits[mem.id];
            const can = canEdit && !e.locked;
            const total = e.breakfast + e.lunch + e.dinner;
            return (
              <div key={mem.id} className={`grid items-center gap-2 rounded-xl px-3 py-2 transition ${isDirty ? 'bg-brand/5 ring-1 ring-brand/30' : 'hover:bg-slate-50'}`}
                style={{ gridTemplateColumns: '1fr repeat(3, 120px) 48px' }}>

                {/* name */}
                <span className="truncate text-sm font-semibold">{mem.name}</span>

                {/* stepper per slot */}
                {slotKeys.map((slot) => {
                  const v = e[slot] as number;
                  return (
                    <div key={slot} className="flex items-center justify-center gap-1">
                      <button
                        disabled={!can || v <= 0}
                        onClick={() => adjust(mem, slot, -1)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:border-red-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-25"
                      >−</button>
                      <span className={`w-8 text-center text-base font-extrabold tabular-nums ${valColor(v)}`}>{num(v)}</span>
                      <button
                        disabled={!can || v >= 2}
                        onClick={() => adjust(mem, slot, 1)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:border-emerald-400 hover:bg-emerald-50 hover:text-emerald-700 disabled:opacity-25"
                      >+</button>
                    </div>
                  );
                })}

                {/* row total */}
                <span className={`text-center text-sm font-extrabold tabular-nums ${total > 0 ? 'text-brand-dark' : 'text-slate-300'}`}>{num(total)}</span>
              </div>
            );
          })}
        </div>

        {/* save / discard bar */}
        {hasEdits && (
          <div className="mt-4 flex items-center gap-3 rounded-xl bg-brand/5 px-4 py-3 ring-1 ring-brand/20">
            <span className="flex-1 text-sm font-semibold text-brand-dark">
              {Object.keys(edits).length} {t('জনের মিল পরিবর্তন হয়েছে — সেভ করুন', 'member(s) changed — save?')}
            </span>
            <button className="btn-outline text-sm" onClick={discard}>{t('বাতিল', 'Discard')}</button>
            <button className="btn-primary text-sm" disabled={busy} onClick={save}>
              {busy ? '…' : t('সেভ করুন', 'Save')}
            </button>
          </div>
        )}
        {!hasEdits && <p className="mt-3 text-xs text-slate-400">{t('+ বা − চাপুন, তারপর "সেভ করুন"।', 'Press + or − to change, then "Save".')}</p>}
      </Async>
    </div>
  );
}

function Requests() {
  const { t, d, num } = useI18n();
  const { messId } = useSession();
  const qc = useQueryClient();
  const confirm = useConfirm();
  const run = useAction();
  const toast = useToast();
  const q = useQuery({ queryKey: ['requests', messId], queryFn: () => loadPendingRequests(messId!), enabled: !!messId });
  const [busyId, setBusyId] = useState<string | null>(null);

  const decide = async (r: MealRequest, approve: boolean) => {
    if (approve && r.date > todayStr()) return toast(t('আগামী দিনের মিল যোগ বা পরিবর্তন করা যাবে না।', 'Future meals cannot be added or changed.'), 'err');
    const ok = await confirm({
      title: approve ? t('অনুরোধ অনুমোদন করবেন?', 'Approve this request?') : t('অনুরোধ বাতিল করবেন?', 'Reject this request?'),
      message: `${r.memberName} — ${d(r.date)}: ${t('সকাল', 'B')} ${num(r.breakfast)}, ${t('দুপুর', 'L')} ${num(r.lunch)}, ${t('রাত', 'D')} ${num(r.dinner)}`,
      danger: !approve,
    });
    if (!ok) return;
    setBusyId(r.id);
    await run(() => http.put(`/messes/${messId}/meal-requests/${r.id}/status`, { status: approve ? 'APPROVED' : 'REJECTED' }),
      approve ? t('অনুমোদন করা হয়েছে', 'Approved') : t('বাতিল করা হয়েছে', 'Rejected'));
    await Promise.all([qc.invalidateQueries({ queryKey: ['requests', messId] }), qc.invalidateQueries({ queryKey: ['month', messId] })]);
    setBusyId(null);
  };

  return (
    <Async loading={q.isLoading} error={q.error} onRetry={() => q.refetch()} empty={(q.data?.length ?? 0) === 0} emptyText={t('কোনো অপেক্ষমাণ অনুরোধ নেই', 'No pending requests')}>
      <div className="grid gap-3 md:grid-cols-2">
        {q.data?.map((r) => (
          <div key={r.id} className="card">
            <div className="flex items-center justify-between"><b>{r.memberName}</b><span className="text-sm text-slate-500">{d(r.date)}</span></div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <Chip color="blue">{t('সকাল', 'Breakfast')} {num(r.breakfast)}</Chip>
              <Chip color="green">{t('দুপুর', 'Lunch')} {num(r.lunch)}</Chip>
              <Chip color="purple">{t('রাত', 'Dinner')} {num(r.dinner)}</Chip>
              {r.guest > 0 && <Chip color="amber">{t('অতিথি', 'Guest')} {num(r.guest)}</Chip>}
            </div>
            {r.note && <p className="mt-2 text-sm text-slate-500">{r.note}</p>}
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button className="btn-outline !border-red-500 !text-red-600" disabled={busyId === r.id} onClick={() => decide(r, false)}>{t('বাতিল করুন', 'Reject')}</button>
              <button className="btn-primary" disabled={busyId === r.id} onClick={() => decide(r, true)}>{t('অনুমোদন', 'Approve')}</button>
            </div>
          </div>
        ))}
      </div>
    </Async>
  );
}
