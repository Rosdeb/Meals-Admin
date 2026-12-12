import { useState, useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useI18n } from '../lib/i18n';
import { useSession } from '../state/session';
import { http } from '../lib/api';
import { useToast } from '../components/ui';

interface MessSettings {
  rateMode: 'calculated' | 'fixed';
  fixedRate: number;
  guestMealWeight: number;
  requireBazarApproval: boolean;
  memberCanAddBazar: boolean;
  memberCanUseFund: boolean;
  defaultBreakfast: number;
  defaultLunch: number;
  defaultDinner: number;
}

export default function Settings() {
  const { t } = useI18n();
  const { messId } = useSession();
  const toast = useToast();
  const qc = useQueryClient();

  const { data: mess, isLoading } = useQuery({
    queryKey: ['mess', messId],
    queryFn: () => http.get<any>(`/messes/${messId}`),
    enabled: !!messId,
  });

  const raw: MessSettings = {
    rateMode: mess?.settings?.rateMode === 'fixed' ? 'fixed' : 'calculated',
    fixedRate: Number(mess?.settings?.fixedRate ?? 50),
    guestMealWeight: Number(mess?.settings?.guestMealWeight ?? 1),
    requireBazarApproval: mess?.settings?.requireBazarApproval ?? true,
    memberCanAddBazar: mess?.settings?.memberCanAddBazar ?? true,
    memberCanUseFund: mess?.settings?.memberCanUseFund ?? true,
    defaultBreakfast: Number(mess?.settings?.defaultBreakfast ?? 0),
    defaultLunch: Number(mess?.settings?.defaultLunch ?? 1),
    defaultDinner: Number(mess?.settings?.defaultDinner ?? 1),
  };

  const [form, setForm] = useState<MessSettings>(raw);

  useEffect(() => {
    if (mess) setForm(raw);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mess]);

  const mutation = useMutation({
    mutationFn: (settings: MessSettings) =>
      http.put(`/messes/${messId}`, { settings: { ...mess?.settings, ...settings } }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['mess', messId] });
      qc.invalidateQueries({ queryKey: ['month'] });
      toast(t('সেটিংস সংরক্ষিত হয়েছে', 'Settings saved'));
    },
    onError: (e: any) => toast(e?.message ?? t('সমস্যা হয়েছে', 'Something went wrong'), 'err'),
  });

  const save = () => mutation.mutate(form);
  const dirty = JSON.stringify(form) !== JSON.stringify(raw);

  if (isLoading) return (
    <div className="p-6 lg:p-10 w-full max-w-2xl mx-auto">
      <div className="animate-pulse space-y-4">
        {[...Array(4)].map((_, i) => <div key={i} className="h-16 bg-slate-100 rounded-2xl" />)}
      </div>
    </div>
  );

  return (
    <div className="p-6 lg:p-10 w-full max-w-2xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">{t('সেটিংস', 'Settings')}</h1>
        <p className="text-sm text-slate-500 mt-1">{mess?.name}</p>
      </div>

      <div className="space-y-5">

        {/* Meal Rate Mode */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <h2 className="font-semibold text-slate-800 mb-1">{t('মিল রেট পদ্ধতি', 'Meal Rate Mode')}</h2>
          <p className="text-xs text-slate-400 mb-4">
            {t('স্বয়ংক্রিয়: মোট বাজার ÷ মোট মিল। নির্দিষ্ট: আপনার দেওয়া রেট।',
              'Calculated: total bazar ÷ total meals. Fixed: a rate you set manually.')}
          </p>
          <div className="flex gap-3">
            {(['calculated', 'fixed'] as const).map((mode) => (
              <button
                key={mode}
                onClick={() => setForm((f) => ({ ...f, rateMode: mode }))}
                className={`flex-1 py-3 rounded-xl border text-sm font-semibold transition-colors ${
                  form.rateMode === mode
                    ? 'bg-brand text-white border-brand shadow-sm'
                    : 'border-slate-200 text-slate-500 hover:bg-slate-50'
                }`}
              >
                {mode === 'calculated'
                  ? t('স্বয়ংক্রিয়', 'Calculated')
                  : t('নির্দিষ্ট রেট', 'Fixed Rate')}
              </button>
            ))}
          </div>

          {form.rateMode === 'fixed' && (
            <div className="mt-4">
              <label className="block text-xs font-semibold text-slate-500 mb-1.5">
                {t('প্রতি মিল রেট (টাকা)', 'Rate per meal (taka)')}
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-semibold">৳</span>
                <input
                  type="number"
                  min={0}
                  step={0.5}
                  value={form.fixedRate}
                  onChange={(e) => setForm((f) => ({ ...f, fixedRate: Number(e.target.value) }))}
                  className="w-full pl-8 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand/40 focus:border-brand"
                />
              </div>
            </div>
          )}
        </div>

        {/* Guest meal weight */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <h2 className="font-semibold text-slate-800 mb-1">{t('গেস্ট মিলের ওজন', 'Guest Meal Weight')}</h2>
          <p className="text-xs text-slate-400 mb-4">
            {t('১ গেস্ট মিল = কত মিল হিসেবে গণনা হবে। সাধারণত ১।',
              'How many meals 1 guest meal counts as. Usually 1.')}
          </p>
          <div className="flex gap-2">
            {[0.5, 1, 1.5, 2].map((w) => (
              <button
                key={w}
                onClick={() => setForm((f) => ({ ...f, guestMealWeight: w }))}
                className={`flex-1 py-2.5 rounded-xl border text-sm font-semibold transition-colors ${
                  form.guestMealWeight === w
                    ? 'bg-brand text-white border-brand shadow-sm'
                    : 'border-slate-200 text-slate-500 hover:bg-slate-50'
                }`}
              >
                ×{w}
              </button>
            ))}
          </div>
        </div>

        {/* Bazar settings */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h2 className="font-semibold text-slate-800">{t('বাজার সেটিংস', 'Bazar Settings')}</h2>

          <label className="flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <p className="text-sm font-medium text-slate-700">{t('বাজার অনুমোদন প্রয়োজন', 'Require bazar approval')}</p>
              <p className="text-xs text-slate-400">{t('সদস্যের বাজার ম্যানেজার অনুমোদ করবেন', 'Member bazar entries need manager approval')}</p>
            </div>
            <div
              onClick={() => setForm((f) => ({ ...f, requireBazarApproval: !f.requireBazarApproval }))}
              className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ${form.requireBazarApproval ? 'bg-brand' : 'bg-slate-200'}`}
            >
              <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${form.requireBazarApproval ? 'translate-x-5' : ''}`} />
            </div>
          </label>

          <label className="flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <p className="text-sm font-medium text-slate-700">{t('সদস্য বাজার যোগ করতে পারবে', 'Members can add bazar')}</p>
              <p className="text-xs text-slate-400">{t('বন্ধ থাকলে শুধু ম্যানেজার বাজার যোগ করতে পারবে', 'If off, only managers can add bazar entries')}</p>
            </div>
            <div
              onClick={() => setForm((f) => ({ ...f, memberCanAddBazar: !f.memberCanAddBazar }))}
              className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ${form.memberCanAddBazar ? 'bg-brand' : 'bg-slate-200'}`}
            >
              <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${form.memberCanAddBazar ? 'translate-x-5' : ''}`} />
            </div>
          </label>

          <label className="flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <p className="text-sm font-medium text-slate-700">{t('সদস্য মেস ফান্ড থেকে বাজার করতে পারবে', 'Members can mark bazar as paid from mess fund')}</p>
              <p className="text-xs text-slate-400">{t('চালু থাকলে সদস্যরাও "মেসের জমা থেকে কেনা" টগল দেখতে পাবে', 'When on, members also see the "paid from mess fund" toggle when adding bazar')}</p>
            </div>
            <div
              onClick={() => setForm((f) => ({ ...f, memberCanUseFund: !f.memberCanUseFund }))}
              className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ${form.memberCanUseFund ? 'bg-brand' : 'bg-slate-200'}`}
            >
              <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${form.memberCanUseFund ? 'translate-x-5' : ''}`} />
            </div>
          </label>
        </div>

        {/* Default Daily Meals */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <h2 className="font-semibold text-slate-800 mb-1">{t('স্বয়ংক্রিয় দৈনিক মিল', 'Auto Daily Meal Defaults')}</h2>
          <p className="text-xs text-slate-400 mb-5">
            {t('প্রতিদিন সদস্যের মিল এন্ট্রি না থাকলে এই ডিফল্ট ব্যবহার হবে।', 'Used as the default meal value when no entry exists for the day.')}
          </p>
          <div className="space-y-4">
            {([
              { key: 'defaultBreakfast', label: t('সকালের নাস্তা', 'Breakfast'), emoji: '🌅' },
              { key: 'defaultLunch',     label: t('দুপুরের খাবার', 'Lunch'),     emoji: '☀️' },
              { key: 'defaultDinner',    label: t('রাতের খাবার',  'Dinner'),     emoji: '🌙' },
            ] as const).map(({ key, label, emoji }) => (
              <div key={key} className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <span className="text-lg">{emoji}</span>
                  <p className="text-sm font-medium text-slate-700">{label}</p>
                </div>
                <div className="flex gap-2">
                  {[
                    { val: 0,   display: t('অফ', 'Off') },
                    { val: 0.5, display: '½' },
                    { val: 1,   display: t('অন', 'On') },
                  ].map(({ val, display }) => (
                    <button
                      key={val}
                      onClick={() => setForm((f) => ({ ...f, [key]: val }))}
                      className={`min-w-[52px] py-2 rounded-xl border text-sm font-semibold transition-colors ${
                        form[key] === val
                          ? 'bg-brand text-white border-brand shadow-sm'
                          : 'border-slate-200 text-slate-500 hover:bg-slate-50'
                      }`}
                    >
                      {display}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Save */}
        <button
          onClick={save}
          disabled={!dirty || mutation.isPending}
          className="w-full py-3 rounded-2xl bg-brand text-white font-semibold text-sm transition-opacity disabled:opacity-40"
        >
          {mutation.isPending
            ? t('সংরক্ষণ হচ্ছে…', 'Saving…')
            : t('পরিবর্তন সংরক্ষণ করুন', 'Save changes')}
        </button>
      </div>
    </div>
  );
}
