import { NavLink, Outlet } from 'react-router-dom';
import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useI18n, monthLabel } from '../lib/i18n';
import { currentMonth, shiftMonth } from '../lib/dates';
import { useMonth } from '../state/month';
import { useSession } from '../state/session';
import { useConfirm } from './ui';
import { Icon, type IconName } from './Icon';

export function MonthSwitcher() {
  const { lang, t } = useI18n();
  const { month, setMonth } = useMonth();
  return (
    <div className="no-print inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-1 py-1">
      <button aria-label={t('আগের মাস', 'Previous month')} className="rounded-lg px-2 py-1 hover:bg-slate-100" onClick={() => setMonth(shiftMonth(month, -1))}><Icon name="chevron-left" className="h-4 w-4" /></button>
      <span className="min-w-[8.5rem] text-center text-sm font-bold">{monthLabel(month, lang)}</span>
      <button aria-label={t('পরের মাস', 'Next month')} disabled={month >= currentMonth()} className="rounded-lg px-2 py-1 hover:bg-slate-100 disabled:opacity-30" onClick={() => setMonth(shiftMonth(month, 1))}><Icon name="chevron-right" className="h-4 w-4" /></button>
    </div>
  );
}

export default function Layout() {
  const { t, lang, setLang } = useI18n();
  const s = useSession();
  const confirm = useConfirm();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);

  const nav: { to: string; label: string; icon: IconName; end?: boolean }[] = [
    { to: '/', label: t('ড্যাশবোর্ড', 'Dashboard'), icon: 'chart', end: true },
    { to: '/meals', label: t('মিল', 'Meals'), icon: 'utensils' },
    { to: '/bazar', label: t('বাজার', 'Bazar'), icon: 'cart' },
    { to: '/money', label: t('টাকা', 'Money'), icon: 'wallet' },
    { to: '/members', label: t('সদস্য ও রুম', 'Members & rooms'), icon: 'users' },
    { to: '/reports', label: t('রিপোর্ট', 'Reports'), icon: 'bar-chart' },
    { to: '/statements', label: t('স্টেটমেন্ট', 'Statements'), icon: 'file' },
  ];

  const signOut = async () => {
    if (await confirm({ title: t('লগআউট করবেন?', 'Sign out?'), message: t('আপনাকে আবার লগইন করতে হবে।', 'You will need to sign in again.') })) { qc.clear(); s.logout(); }
  };

  const link = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${isActive ? 'bg-brand text-white' : 'text-slate-600 hover:bg-slate-100'}`;

  return (
    <div className="min-h-screen lg:flex lg:items-start">
      <aside className={`no-print fixed inset-y-0 left-0 z-40 flex w-64 flex-col transform border-r border-slate-200 bg-white p-4 pb-24 transition-transform lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 lg:overflow-y-auto ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="mb-6 flex items-center gap-2 px-1">
          <img src="/app_logo.png" alt="Meals Admin" className="h-9 w-9 rounded-xl object-cover" />
          <div className="leading-tight">
            <div className="font-extrabold">{t('মিলস অ্যাডমিন', 'Meals Admin')}</div>
            <div className="max-w-[10rem] truncate text-xs text-slate-500">{s.mess?.name}</div>
          </div>
        </div>
        <nav className="space-y-1" onClick={() => setOpen(false)}>
          {nav.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} className={link}><Icon name={n.icon} className="h-5 w-5 shrink-0" />{n.label}</NavLink>
          ))}
        </nav>

        {/* ── Version footer ── */}
        <div className="absolute bottom-0 left-0 right-0 border-t border-slate-100 p-4">
          <div className="flex items-center gap-2.5 rounded-xl bg-slate-50 px-3 py-2.5">
            <img src="/app_logo.png" alt="" className="h-7 w-7 rounded-lg object-cover" />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-slate-700">{t('মিলস অ্যাডমিন', 'Meals Admin')}</p>
              <p className="text-[10px] text-slate-400">v1.0.0 · Mess Manager</p>
            </div>
          </div>
        </div>
      </aside>
      {open && <div className="no-print fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={() => setOpen(false)} />}

      <div className="min-w-0 flex-1">
        <header className="no-print sticky top-0 z-20 flex flex-wrap items-center gap-3 border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur">
          <button aria-label="menu" className="rounded-lg border border-slate-300 p-1.5 text-slate-600 lg:hidden" onClick={() => setOpen(true)}><Icon name="menu" className="h-5 w-5" /></button>
          <MonthSwitcher />
          <div className="ml-auto flex items-center gap-2">
            {s.messes.length > 1 && (
              <select aria-label={t('মেস বদলান', 'Switch mess')} className="input !w-auto" value={s.messId ?? ''} onChange={(e) => s.selectMess(e.target.value)}>
                {s.messes.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            )}
            <button className="btn-outline" onClick={() => setLang(lang === 'bn' ? 'en' : 'bn')}>{lang === 'bn' ? 'EN' : 'বাং'}</button>
            <button className="btn-outline" onClick={signOut}>{t('লগআউট', 'Sign out')}</button>
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl p-4 sm:p-6"><Outlet /></main>
      </div>
    </div>
  );
}
