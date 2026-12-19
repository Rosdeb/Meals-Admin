import { NavLink, Outlet } from 'react-router-dom';
import { useState, useRef, useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useI18n, monthLabel } from '../lib/i18n';
import { currentMonth, shiftMonth } from '../lib/dates';
import { useMonth } from '../state/month';
import { useSession } from '../state/session';
import { useConfirm, useToast } from './ui';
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
  const toast = useToast();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) setProfileOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const nav: { to: string; label: string; icon: IconName; end?: boolean }[] = [
    { to: '/', label: t('ড্যাশবোর্ড', 'Dashboard'), icon: 'chart', end: true },
    { to: '/meals', label: t('মিল', 'Meals'), icon: 'utensils' },
    { to: '/bazar', label: t('বাজার', 'Bazar'), icon: 'cart' },
    { to: '/money', label: t('টাকা', 'Money'), icon: 'wallet' },
    { to: '/members', label: t('সদস্য ও রুম', 'Members & rooms'), icon: 'users' },
    { to: '/shared', label: t('শেয়ার্ড খরচ', 'Shared expenses'), icon: 'split' },
    { to: '/reports', label: t('রিপোর্ট', 'Reports'), icon: 'bar-chart' },
    { to: '/statements', label: t('স্টেটমেন্ট', 'Statements'), icon: 'file' },
    { to: '/settings', label: t('সেটিংস', 'Settings'), icon: 'settings' },
  ];

  const signOut = async () => {
    setProfileOpen(false);
    if (await confirm({ title: t('লগআউট করবেন?', 'Sign out?'), message: t('আপনাকে আবার লগইন করতে হবে।', 'You will need to sign in again.') })) { qc.clear(); s.logout(); }
  };

  const deleteAccount = async () => {
    setProfileOpen(false);
    const ok = await confirm({
      title: t('অ্যাকাউন্ট মুছে ফেলবেন?', 'Delete account?'),
      message: t('এই কাজটি স্থায়ী। আপনার সমস্ত তথ্য চিরতরে মুছে যাবে এবং পূর্বাবস্থায় ফেরানো সম্ভব নয়।', 'This is permanent. All your data will be erased and cannot be undone.'),
      confirmLabel: t('হ্যাঁ, মুছে দিন', 'Yes, delete'),
      danger: true,
    });
    if (!ok) return;
    try {
      qc.clear();
      await s.deleteAccount();
    } catch {
      toast(t('অ্যাকাউন্ট মুছতে ব্যর্থ হয়েছে', 'Failed to delete account'), 'err');
    }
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

            {/* Profile dropdown */}
            <div className="relative" ref={profileRef}>
              <button onClick={() => setProfileOpen((p) => !p)}
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold hover:bg-slate-50 transition">
                <div className="flex h-6 w-6 items-center justify-center rounded-full bg-brand text-[10px] font-extrabold text-white">
                  {(s.user?.name ?? 'U')[0].toUpperCase()}
                </div>
                <Icon name="chevron-right" className={`h-3.5 w-3.5 text-slate-400 transition-transform ${profileOpen ? 'rotate-90' : ''}`} />
              </button>

              {profileOpen && (
                <div className="absolute right-0 top-full z-50 mt-2 w-52 overflow-hidden rounded-2xl bg-white shadow-xl ring-1 ring-slate-100">
                  {/* User info */}
                  <div className="border-b border-slate-100 px-4 py-3">
                    <p className="text-xs font-extrabold text-slate-800 truncate">{s.user?.name}</p>
                    <p className="text-[11px] text-slate-400 truncate">{s.user?.email}</p>
                  </div>
                  {/* Actions */}
                  <div className="p-1.5">
                    <button onClick={signOut}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition">
                      <Icon name="lock" className="h-4 w-4 text-slate-400" />
                      {t('লগআউট', 'Sign out')}
                    </button>
                    <button onClick={deleteAccount}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50 transition">
                      <Icon name="close" className="h-4 w-4 text-red-400" />
                      {t('অ্যাকাউন্ট মুছুন', 'Delete account')}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>
        <main className="mx-auto w-full max-w-screen-2xl p-4 sm:p-6 lg:px-8"><Outlet /></main>
      </div>
    </div>
  );
}
