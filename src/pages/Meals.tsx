import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { http } from '../lib/api';
import { loadPendingRequests } from '../lib/data';
import { shiftDay, todayStr } from '../lib/dates';
import { useI18n } from '../lib/i18n';
import { currentMonth, shiftMonth } from '../lib/dates';
import { monthLabel } from '../lib/i18n';
import type { MealEntry, MealRequest, Member } from '../lib/types';
import { useMonthData } from '../state/month';
import { useSession } from '../state/session';
import { Async, Chip, useAction, useConfirm, useToast } from '../components/ui';
// useConfirm still used in Requests component
import { Tabs, useTab } from '../components/Tabs';
import { Icon } from '../components/Icon';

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
  const { messId } = useSession();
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

function MealCalendar({ onDayClick }: { onDayClick: (date: string) => void }) {
  const { t, lang, num } = useI18n();
  useSession();
  const today = todayStr();
  const [month, setMonth] = useState(today.slice(0, 7));
  const m = useMonthData(month);

  const year = parseInt(month.slice(0, 4));
  const mo = parseInt(month.slice(5, 7));
  const daysInMonth = new Date(year, mo, 0).getDate();
  const firstDayOfWeek = new Date(year, mo - 1, 1).getDay();

  const dayLabels = lang === 'bn'
    ? ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহ', 'শুক্র', 'শনি']
    : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const mealsForDay = (dateStr: string) => {
    const entries = m.data?.meals.filter((e) => e.date === dateStr) ?? [];
    const b = entries.reduce((s, e) => s + e.breakfast, 0);
    const l = entries.reduce((s, e) => s + e.lunch, 0);
    const d = entries.reduce((s, e) => s + e.dinner, 0);
    return { b, l, d, total: b + l + d };
  };

  const cells: (number | null)[] = [
    ...Array(firstDayOfWeek).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  const activeCount = m.data?.members.filter((x) => x.isActive).length ?? 0;
  const isClosed = !!m.data?.closings.some((c) => c.month === month);

  // intensity: 0=none, 1=low, 2=mid, 3=full
  const intensity = (total: number) => {
    if (total === 0 || activeCount === 0) return 0;
    const ratio = total / (activeCount * 3);
    if (ratio >= 0.85) return 3;
    if (ratio >= 0.5) return 2;
    return 1;
  };
  const cellStyle = (lvl: number, isToday: boolean, isFuture: boolean) => {
    if (isFuture) return 'bg-slate-50 border-slate-100 opacity-50 cursor-default';
    if (isToday && lvl === 0) return 'bg-white border-brand ring-2 ring-brand/30 hover:bg-brand/5';
    if (isToday) return 'border-brand ring-2 ring-brand/30';
    if (lvl === 3) return 'bg-emerald-50 border-emerald-200 hover:bg-emerald-100';
    if (lvl === 2) return 'bg-sky-50 border-sky-200 hover:bg-sky-100';
    if (lvl === 1) return 'bg-amber-50 border-amber-200 hover:bg-amber-100';
    return 'bg-white border-slate-200 hover:bg-slate-50 hover:border-slate-300';
  };

  return (
    <div className="card !p-0 overflow-hidden">
      {/* header */}
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
        <div className="flex items-center gap-1">
          <button className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 transition" onClick={() => setMonth(shiftMonth(month, -1))}>
            <Icon name="chevron-left" className="h-4 w-4" />
          </button>
          <span className="min-w-[8rem] text-center text-sm font-extrabold text-slate-800">{monthLabel(month, lang)}</span>
          <button className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 transition disabled:opacity-30" disabled={month >= currentMonth()} onClick={() => setMonth(shiftMonth(month, 1))}>
            <Icon name="chevron-right" className="h-4 w-4" />
          </button>
        </div>
        <div className="flex items-center gap-3 text-[11px] text-slate-400">
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-emerald-400"></span>{t('পূর্ণ', 'Full')}</span>
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-sky-400"></span>{t('আংশিক', 'Half')}</span>
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-amber-400"></span>{t('কম', 'Low')}</span>
          {isClosed && <span className="flex items-center gap-1 text-amber-600"><Icon name="lock" className="h-3 w-3" />{t('ক্লোজড', 'Closed')}</span>}
        </div>
      </div>

      <Async loading={m.isLoading} error={m.error} onRetry={() => m.refetch()}>
        <div className="p-4">
          {/* day-of-week header */}
          <div className="mb-1 grid grid-cols-7 gap-[3px]">
            {dayLabels.map((d) => (
              <div key={d} className="py-1.5 text-center text-[11px] font-bold uppercase tracking-wide text-slate-400">{d}</div>
            ))}
          </div>

          {/* calendar grid */}
          <div className="grid grid-cols-7 gap-[3px]">
            {cells.map((day, i) => {
              if (!day) return <div key={`e${i}`} style={{ height: 60 }} />;
              const dateStr = `${month}-${String(day).padStart(2, '0')}`;
              const isFuture = dateStr > today;
              const isToday = dateStr === today;
              const { b, l, d, total } = mealsForDay(dateStr);
              const lvl = intensity(total);

              return (
                <button
                  key={day}
                  disabled={isFuture}
                  onClick={() => onDayClick(dateStr)}
                  className={`group flex flex-col rounded-lg border p-1 transition ${cellStyle(lvl, isToday, isFuture)}`}
                  style={{ height: 60 }}
                >
                  {/* day number */}
                  <span className={`mb-0.5 flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-bold leading-none
                    ${isToday ? 'bg-brand text-white' : 'text-slate-600'}`}>
                    {day}
                  </span>

                  {/* meal bars */}
                  {total > 0 ? (
                    <div className="mt-auto w-full space-y-0.5">
                      {/* B row */}
                      <div className="flex items-center gap-1">
                        <span className="w-3 text-[9px] font-bold text-orange-400 leading-none">B</span>
                        <div className="h-1 flex-1 overflow-hidden rounded-full bg-black/8">
                          <div className="h-full rounded-full bg-orange-400" style={{ width: `${Math.min(100, (b / (activeCount || 1)) * 100)}%` }} />
                        </div>
                        <span className="w-4 text-right text-[9px] font-bold text-slate-500 tabular-nums">{num(b)}</span>
                      </div>
                      {/* L row */}
                      <div className="flex items-center gap-1">
                        <span className="w-3 text-[9px] font-bold text-sky-500 leading-none">L</span>
                        <div className="h-1 flex-1 overflow-hidden rounded-full bg-black/8">
                          <div className="h-full rounded-full bg-sky-400" style={{ width: `${Math.min(100, (l / (activeCount || 1)) * 100)}%` }} />
                        </div>
                        <span className="w-4 text-right text-[9px] font-bold text-slate-500 tabular-nums">{num(l)}</span>
                      </div>
                      {/* D row */}
                      <div className="flex items-center gap-1">
                        <span className="w-3 text-[9px] font-bold text-purple-500 leading-none">D</span>
                        <div className="h-1 flex-1 overflow-hidden rounded-full bg-black/8">
                          <div className="h-full rounded-full bg-purple-400" style={{ width: `${Math.min(100, (d / (activeCount || 1)) * 100)}%` }} />
                        </div>
                        <span className="w-4 text-right text-[9px] font-bold text-slate-500 tabular-nums">{num(d)}</span>
                      </div>
                    </div>
                  ) : !isFuture ? (
                    <span className="mt-auto text-center text-[10px] text-slate-300">—</span>
                  ) : null}
                </button>
              );
            })}
          </div>

          {/* footer legend */}
          <p className="mt-3 text-center text-[11px] text-slate-400">
            {t('দিনে ক্লিক করলে সেই দিনের মিল এডিট করা যাবে', 'Click any day to edit its meals')}
            {' · '}B = {t('সকাল', 'Breakfast')} · L = {t('দুপুর', 'Lunch')} · D = {t('রাত', 'Dinner')}
          </p>
        </div>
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
