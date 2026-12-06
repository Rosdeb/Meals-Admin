import { useState } from 'react';
import { http } from '../lib/api';
import { normalizePhone, toPaisa } from '../lib/data';
import { todayStr } from '../lib/dates';
import { useI18n } from '../lib/i18n';
import type { Member, Room } from '../lib/types';
import { useMonthData } from '../state/month';
import { useSession } from '../state/session';
import { Async, Chip, Field, Modal, useAction, useConfirm, useErrorText } from '../components/ui';
import { Tabs, useTab } from '../components/Tabs';
import { Icon } from '../components/Icon';

export default function Members() {
  const { t, money, num, d: dg } = useI18n();
  const { messId } = useSession();
  const confirm = useConfirm();
  const run = useAction();
  const m = useMonthData();
  const [tab, setTab] = useTab(['members', 'rooms'], 'members');
  const [showLeft, setShowLeft] = useState(false);
  const [editMember, setEditMember] = useState<Member | 'new' | null>(null);
  const [editRoom, setEditRoom] = useState<Room | 'new' | null>(null);

  const members = (m.data?.members ?? []).filter((x) => showLeft || x.isActive)
    .sort((a, b) => (a.isActive === b.isActive ? a.name.localeCompare(b.name) : a.isActive ? -1 : 1));
  const rooms = m.data?.rooms ?? [];
  const roomName = (id: string | null) => rooms.find((r) => r.id === id)?.name;

  const leave = async (x: Member) => {
    if (!(await confirm({
      title: t(`${x.name} কে চলে গেছেন হিসেবে চিহ্নিত করবেন?`, `Mark ${x.name} as left?`),
      message: t('আজ থেকে তিনি সক্রিয় সদস্য তালিকায় থাকবেন না। আগের হিসাব থাকবে।', 'They will no longer be an active member from today. Past records stay.'),
      danger: true,
    }))) return;
    await run(() => http.put(`/messes/${messId}/members/${x.id}/leave`, { leaveDate: todayStr() }), t('চিহ্নিত করা হয়েছে', 'Marked as left'));
    await m.refresh();
  };
  const rejoin = async (x: Member) => {
    await run(() => http.put(`/messes/${messId}/members/${x.id}/rejoin`), t('আবার যুক্ত করা হয়েছে', 'Re-added'));
    await m.refresh();
  };

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">{t('সদস্য ও রুম', 'Members & rooms')}</h1>
        {tab === 'members'
          ? <button className="btn-primary" disabled={!m.data} onClick={() => setEditMember('new')}><Icon name="plus" className="h-4 w-4" />{t('সদস্য যোগ', 'Add member')}</button>
          : <button className="btn-primary" disabled={!m.data} onClick={() => setEditRoom('new')}><Icon name="plus" className="h-4 w-4" />{t('রুম যোগ', 'Add room')}</button>}
      </div>
      <Tabs active={tab} onChange={setTab} tabs={[{ id: 'members', label: t('সদস্য', 'Members') }, { id: 'rooms', label: t('রুম', 'Rooms') }]} />
      <Async loading={m.isLoading} error={m.error} onRetry={() => m.refetch()}>
        {tab === 'members' ? (
          <>
            <label className="mb-3 flex items-center gap-2 text-sm"><input type="checkbox" checked={showLeft} onChange={(e) => setShowLeft(e.target.checked)} />{t('যারা চলে গেছেন তাদেরও দেখান', 'Show members who left')}</label>
            {members.length === 0 ? <p className="py-12 text-center text-slate-500"><Icon name="users" className="mx-auto mb-2 h-9 w-9 text-slate-400" />{t('কোনো সদস্য নেই', 'No members')}</p> : (
              <div className="grid gap-3 md:grid-cols-2">
                {members.map((x) => (
                  <div key={x.id} className="card flex items-start gap-3">
                    <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-light font-bold text-brand-dark">{x.name.charAt(0).toUpperCase() || '?'}</div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5"><b className="truncate">{x.name}</b>
                        {x.role === 'OWNER' && <Chip color="purple">{t('মালিক', 'Owner')}</Chip>}
                        {x.role === 'MANAGER' && <Chip color="blue">{t('ম্যানেজার', 'Manager')}</Chip>}
                        {!x.isActive && <Chip color="gray">{t('চলে গেছেন', 'Left')}</Chip>}
                      </div>
                      <p className="truncate text-xs text-slate-500">{[x.phone && dg(x.phone), roomName(x.roomId)].filter(Boolean).join(' • ')}</p>
                      <p className="truncate text-xs text-slate-500">{x.email}</p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        <button className="btn-outline !px-3 !py-1" onClick={() => setEditMember(x)}>{t('এডিট', 'Edit')}</button>
                        {x.isActive && x.role !== 'OWNER' && <button className="btn-outline !px-3 !py-1 !border-red-400 !text-red-600" onClick={() => leave(x)}>{t('চলে গেছেন', 'Mark left')}</button>}
                        {!x.isActive && <button className="btn-outline !px-3 !py-1" onClick={() => rejoin(x)}>{t('আবার যুক্ত করুন', 'Re-add')}</button>}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        ) : rooms.length === 0 ? <p className="py-12 text-center text-slate-500"><Icon name="bed" className="mx-auto mb-2 h-9 w-9 text-slate-400" />{t('কোনো রুম নেই', 'No rooms')}</p> : (
          <div className="grid gap-3 md:grid-cols-2">
            {rooms.map((r) => {
              const used = (m.data?.members ?? []).filter((x) => x.roomId === r.id && x.isActive).length;
              return (
                <button key={r.id} onClick={() => setEditRoom(r)} className="card text-left transition hover:border-brand">
                  <div className="flex items-center gap-2 font-bold"><Icon name="bed" className="h-4 w-4 text-brand-dark" />{r.name}</div>
                  <div className="mt-1 text-sm text-slate-500">{t('ভাড়া', 'Rent')}: {money(r.rent)} • {t('ধারণক্ষমতা', 'Capacity')}: {num(r.capacity)} ({num(used)} {t('জন আছেন', 'occupied')})</div>
                </button>
              );
            })}
          </div>
        )}
      </Async>
      {editMember && m.data && <MemberForm member={editMember === 'new' ? null : editMember} rooms={rooms} onClose={() => setEditMember(null)} onDone={m.refresh} />}
      {editRoom && <RoomForm room={editRoom === 'new' ? null : editRoom} onClose={() => setEditRoom(null)} onDone={m.refresh} />}
    </div>
  );
}

function MemberForm({ member, rooms, onClose, onDone }: { member: Member | null; rooms: Room[]; onClose: () => void; onDone: () => Promise<unknown> }) {
  const { t } = useI18n();
  const { messId } = useSession();
  const errText = useErrorText();
  const run = useAction();
  const [name, setName] = useState(member?.name ?? '');
  const [email, setEmail] = useState(member?.email ?? '');
  const [phone, setPhone] = useState(member?.phone ?? '');
  const [roomId, setRoomId] = useState(member?.roomId ?? '');
  const [manager, setManager] = useState(member?.role === 'MANAGER');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const isOwner = member?.role === 'OWNER';

  const submit = async () => {
    if (!name.trim()) return setError(t('নাম দিন', 'Enter a name'));
    if (!member && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) return setError(t('সঠিক ইমেইল ঠিকানা দিন', 'Enter a valid email'));
    let p: string | null;
    try { p = normalizePhone(phone); } catch (e) { return setError(errText(e)); }
    setBusy(true);
    setError(null);
    const ok = await run(async () => {
      if (member) {
        await http.put(`/messes/${messId}/members/${member.id}`, {
          name: name.trim(), ...(p ? { phone: p } : {}), ...(roomId ? { roomId } : {}), ...(isOwner ? {} : { role: manager ? 'MANAGER' : 'MEMBER' }),
        });
      } else {
        await http.post(`/messes/${messId}/members`, {
          name: name.trim(), email: email.trim().toLowerCase(), ...(p ? { phone: p } : {}), role: manager ? 'MANAGER' : 'MEMBER',
          ...(roomId ? { roomId } : {}), joinDate: todayStr(),
        });
      }
    }, member ? t('সদস্যের তথ্য আপডেট হয়েছে', 'Member updated') : t('সদস্য যোগ হয়েছে', 'Member added'));
    await onDone();
    setBusy(false);
    if (ok) onClose();
  };

  return (
    <Modal title={member ? t('সদস্য এডিট', 'Edit member') : t('সদস্য যোগ', 'Add member')} onClose={onClose}>
      <div className="space-y-3">
        <Field label={t('নাম *', 'Name *')}><input className="input" value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Field label={member ? t('ইমেইল', 'Email') : t('ইমেইল *', 'Email *')}><input className="input" type="email" disabled={!!member} value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
        <Field label={t('ফোন (ঐচ্ছিক)', 'Phone (optional)')}><input className="input" placeholder="01XXXXXXXXX" value={phone} onChange={(e) => setPhone(e.target.value)} /></Field>
        <Field label={t('রুম', 'Room')}>
          <select className="input" value={roomId} onChange={(e) => setRoomId(e.target.value)}>
            <option value="">{t('কোনো রুম নয়', 'No room')}</option>
            {rooms.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
          </select>
        </Field>
        {!isOwner && (
          <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1" checked={manager} onChange={(e) => setManager(e.target.checked)} />
            <span><b>{t('ম্যানেজার', 'Manager')}</b><br /><span className="text-xs text-slate-500">{t('ম্যানেজার এই প্যানেল ব্যবহার করতে পারবেন', 'A manager can use this panel')}</span></span></label>
        )}
        {error && <p role="alert" className="text-sm font-medium text-red-600">{error}</p>}
        <button className="btn-primary w-full" disabled={busy} onClick={submit}>{busy ? '…' : t('সংরক্ষণ করুন', 'Save')}</button>
      </div>
    </Modal>
  );
}

function RoomForm({ room, onClose, onDone }: { room: Room | null; onClose: () => void; onDone: () => Promise<unknown> }) {
  const { t } = useI18n();
  const { messId } = useSession();
  const run = useAction();
  const [name, setName] = useState(room?.name ?? '');
  const [rent, setRent] = useState(room ? String(Math.round(room.rent)) : '');
  const [cap, setCap] = useState(String(room?.capacity ?? 1));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const r = parseFloat(rent);
    const c = parseInt(cap, 10);
    if (!name.trim()) return setError(t('রুমের নাম দিন', 'Enter a room name'));
    if (!(r >= 0)) return setError(t('সঠিক ভাড়া লিখুন', 'Enter a valid rent'));
    if (!(c >= 1)) return setError(t('ধারণক্ষমতা কমপক্ষে ১', 'Capacity must be at least 1'));
    setBusy(true);
    setError(null);
    const body = { name: name.trim(), rentPaisa: toPaisa(r), capacity: c };
    const ok = await run(() => room ? http.put(`/messes/${messId}/rooms/${room.id}`, body) : http.post(`/messes/${messId}/rooms`, body), t('রুম সংরক্ষিত হয়েছে', 'Room saved'));
    await onDone();
    setBusy(false);
    if (ok) onClose();
  };

  return (
    <Modal title={room ? t('রুম এডিট', 'Edit room') : t('রুম যোগ', 'Add room')} onClose={onClose} size="sm">
      <div className="space-y-3">
        <Field label={t('রুমের নাম', 'Room name')}><input className="input" value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Field label={t('মাসিক ভাড়া (৳)', 'Monthly rent (৳)')}><input className="input" inputMode="decimal" value={rent} onChange={(e) => setRent(e.target.value)} /></Field>
        <Field label={t('ধারণক্ষমতা (জন)', 'Capacity (people)')}><input className="input" inputMode="numeric" value={cap} onChange={(e) => setCap(e.target.value)} /></Field>
        {error && <p role="alert" className="text-sm font-medium text-red-600">{error}</p>}
        <button className="btn-primary w-full" disabled={busy} onClick={submit}>{busy ? '…' : t('সংরক্ষণ করুন', 'Save')}</button>
      </div>
    </Modal>
  );
}
