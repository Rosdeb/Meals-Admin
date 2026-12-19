import { useState, useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useI18n } from '../lib/i18n';
import { useSession } from '../state/session';
import { http } from '../lib/api';
import { useToast } from '../components/ui';
import { Icon, type IconName } from '../components/Icon';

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

function SectionHeading({ icon, title, description }: { icon: IconName; title: string; description: string }) {
  return (
    <div className="mb-5 flex items-start gap-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand">
        <Icon name={icon} className="h-5 w-5" />
      </span>
      <div className="min-w-0">
        <h2 className="font-bold text-slate-800">{title}</h2>
        <p className="mt-1 text-xs leading-relaxed text-slate-500">{description}</p>
      </div>
    </div>
  );
}

function SettingToggle({ label, description, checked, onChange }: {
  label: string;
  description: string;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 border-t border-slate-100 py-4 first:border-t-0 first:pt-0 last:pb-0">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-slate-700">{label}</p>
        <p className="mt-1 text-xs leading-relaxed text-slate-500">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={onChange}
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 ${checked ? 'bg-brand' : 'bg-slate-200'}`}
      >
        <span className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-5' : ''}`} />
      </button>
    </div>
  );
}

export default function Settings() {
  const { t, lang, setLang } = useI18n();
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
    <div className="mx-auto w-full max-w-6xl space-y-6 py-2">
      <div className="animate-pulse space-y-3">
        <div className="h-8 w-48 rounded-lg bg-slate-100" />
        <div className="grid gap-5 lg:grid-cols-2">
          {[...Array(4)].map((_, i) => <div key={i} className="h-52 rounded-2xl bg-slate-100" />)}
        </div>
      </div>
    </div>
  );

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 py-2">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-1 text-xs font-bold uppercase tracking-[0.16em] text-brand">{t('মেস ম্যানেজমেন্ট', 'Mess management')}</p>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">{t('সেটিংস', 'Settings')}</h1>
          <p className="mt-1 text-sm text-slate-500">{t('আপনার মেসের নিয়ম ও দৈনিক মিল পছন্দ ঠিক করুন।', 'Configure your mess rules and daily meal preferences.')}</p>
        </div>
        {mess?.name && (
          <span className="inline-flex max-w-full items-center gap-2 self-start rounded-full border border-slate-200 bg-white px-3 py-1.5 text-sm font-semibold text-slate-600 sm:self-auto">
            <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
            <span className="truncate">{mess.name}</span>
          </span>
        )}
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[220px_minmax(0,1fr)] xl:gap-8">
        <nav aria-label={t('সেটিংস বিভাগ', 'Settings categories')} className="flex gap-2 overflow-x-auto pb-1 lg:sticky lg:top-20 lg:block lg:space-y-1 lg:overflow-visible lg:pb-0">
          <a href="#meal-rate" className="flex shrink-0 items-center gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-brand/30 hover:bg-brand/5 hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand lg:border-transparent lg:bg-transparent">
            <Icon name="chart" className="h-4 w-4" />
            {t('মিল রেট', 'Meal rate')}
          </a>
          <a href="#guest-weight" className="flex shrink-0 items-center gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-brand/30 hover:bg-brand/5 hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand lg:border-transparent lg:bg-transparent">
            <Icon name="bowl" className="h-4 w-4" />
            {t('গেস্ট মিল', 'Guest meals')}
          </a>
          <a href="#bazar-settings" className="flex shrink-0 items-center gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-brand/30 hover:bg-brand/5 hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand lg:border-transparent lg:bg-transparent">
            <Icon name="cart" className="h-4 w-4" />
            {t('বাজার', 'Bazar')}
          </a>
          <a href="#meal-defaults" className="flex shrink-0 items-center gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-brand/30 hover:bg-brand/5 hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand lg:border-transparent lg:bg-transparent">
            <Icon name="utensils" className="h-4 w-4" />
            {t('দৈনিক মিল', 'Daily meals')}
          </a>
          <a href="#language-settings" className="flex shrink-0 items-center gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-brand/30 hover:bg-brand/5 hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand lg:border-transparent lg:bg-transparent">
            <Icon name="settings" className="h-4 w-4" />
            {t('ভাষা', 'Language')}
          </a>
        </nav>

        <div className="min-w-0 space-y-5 xl:space-y-6">
          <section id="meal-rate" className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <SectionHeading
              icon="chart"
              title={t('মিল রেট পদ্ধতি', 'Meal rate mode')}
              description={t('মিল রেট কীভাবে হিসাব হবে তা বেছে নিন।', 'Choose how the meal rate is calculated.')}
            />
            <div className="grid grid-cols-2 gap-3">
              {(['calculated', 'fixed'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={form.rateMode === mode}
                  onClick={() => setForm((f) => ({ ...f, rateMode: mode }))}
                  className={`min-h-11 rounded-xl border px-3 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 ${
                    form.rateMode === mode
                      ? 'border-brand bg-brand text-white shadow-sm'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {mode === 'calculated'
                    ? t('স্বয়ংক্রিয়', 'Calculated')
                    : t('নির্দিষ্ট রেট', 'Fixed rate')}
                </button>
              ))}
            </div>

            {form.rateMode === 'fixed' && (
              <label className="mt-5 block">
                <span className="mb-1.5 block text-xs font-semibold text-slate-600">
                  {t('প্রতি মিল রেট (টাকা)', 'Rate per meal (taka)')}
                </span>
                <span className="relative block">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 font-semibold text-slate-400">৳</span>
                  <input
                    type="number"
                    min={0}
                    step={0.5}
                    value={form.fixedRate}
                    onChange={(e) => setForm((f) => ({ ...f, fixedRate: Number(e.target.value) }))}
                    className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-8 pr-4 text-sm outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20"
                  />
                </span>
              </label>
            )}
          </section>

          <section id="guest-weight" className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <SectionHeading
              icon="bowl"
              title={t('গেস্ট মিলের ওজন', 'Guest meal weight')}
              description={t('১টি গেস্ট মিলকে মোট মিলের কত অংশ হিসেবে গণনা হবে।', 'How much one guest meal counts toward the total.')}
            />
            <div className="grid grid-cols-4 gap-2">
              {[0.5, 1, 1.5, 2].map((weight) => (
                <button
                  key={weight}
                  type="button"
                  aria-pressed={form.guestMealWeight === weight}
                  onClick={() => setForm((f) => ({ ...f, guestMealWeight: weight }))}
                  className={`min-h-11 rounded-xl border text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 ${
                    form.guestMealWeight === weight
                      ? 'border-brand bg-brand text-white shadow-sm'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  ×{weight}
                </button>
              ))}
            </div>
          </section>

          <section id="bazar-settings" className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <SectionHeading
              icon="cart"
              title={t('বাজার সেটিংস', 'Bazar settings')}
              description={t('সদস্যদের বাজার এন্ট্রি ও ফান্ড ব্যবহারের নিয়ম ঠিক করুন।', 'Control member bazar entries and fund usage.')}
            />
            <div>
              <SettingToggle
                label={t('বাজার অনুমোদন প্রয়োজন', 'Require bazar approval')}
                description={t('সদস্যের বাজার ম্যানেজার অনুমোদন করবেন', 'Managers must approve member bazar entries.')}
                checked={form.requireBazarApproval}
                onChange={() => setForm((f) => ({ ...f, requireBazarApproval: !f.requireBazarApproval }))}
              />
              <SettingToggle
                label={t('সদস্য বাজার যোগ করতে পারবে', 'Members can add bazar')}
                description={t('বন্ধ থাকলে শুধু ম্যানেজার বাজার যোগ করতে পারবেন', 'When off, only managers can add bazar entries.')}
                checked={form.memberCanAddBazar}
                onChange={() => setForm((f) => ({ ...f, memberCanAddBazar: !f.memberCanAddBazar }))}
              />
              <SettingToggle
                label={t('সদস্য মেস ফান্ড থেকে বাজার করতে পারবে', 'Members can use mess funds')}
                description={t('সদস্যরা বাজারের খরচ মেস ফান্ড থেকে হয়েছে বলে চিহ্নিত করতে পারবেন', 'Members can mark bazar expenses as paid from the mess fund.')}
                checked={form.memberCanUseFund}
                onChange={() => setForm((f) => ({ ...f, memberCanUseFund: !f.memberCanUseFund }))}
              />
            </div>
          </section>

          <section id="meal-defaults" className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <SectionHeading
              icon="utensils"
              title={t('স্বয়ংক্রিয় দৈনিক মিল', 'Daily meal defaults')}
              description={t('নতুন দিনের মিল সেট করার সময় এই মানগুলো ব্যবহার করুন।', 'Use these values when applying defaults to a day’s meals.')}
            />
            <div className="divide-y divide-slate-100">
              {([
                { key: 'defaultBreakfast', label: t('সকালের নাস্তা', 'Breakfast'), emoji: '🌅' },
                { key: 'defaultLunch', label: t('দুপুরের খাবার', 'Lunch'), emoji: '☀️' },
                { key: 'defaultDinner', label: t('রাতের খাবার', 'Dinner'), emoji: '🌙' },
              ] as const).map(({ key, label, emoji }) => (
                <div key={key} className="grid grid-cols-1 items-center gap-3 py-3.5 sm:grid-cols-[minmax(0,1fr)_auto]">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-50 text-lg">{emoji}</span>
                    <p className="text-sm font-semibold text-slate-700">{label}</p>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-50 p-1">
                    {[
                      { value: 0, label: t('অফ', 'Off') },
                      { value: 0.5, label: '½' },
                      { value: 1, label: t('অন', 'On') },
                    ].map(({ value, label: optionLabel }) => (
                      <button
                        key={value}
                        type="button"
                        aria-pressed={form[key] === value}
                        onClick={() => setForm((f) => ({ ...f, [key]: value }))}
                        className={`min-h-9 min-w-12 rounded-lg px-2 text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
                          form[key] === value
                            ? 'bg-white text-brand shadow-sm ring-1 ring-slate-200'
                            : 'text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        {optionLabel}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
          <section id="language-settings" className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <SectionHeading
              icon="settings"
              title={t('ভাষা', 'Language')}
              description={t('অ্যাপের ভাষা নির্বাচন করুন। পরিবর্তন সঙ্গে সঙ্গে কার্যকর হবে।', 'Choose your app language. The change takes effect immediately.')}
            />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {([
                { value: 'bn', name: 'বাংলা', label: 'Bangla' },
                { value: 'en', name: 'English', label: 'English' },
              ] as const).map(({ value, name, label }) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={lang === value}
                  onClick={() => setLang(value)}
                  className={`flex min-h-14 items-center justify-between rounded-xl border px-4 py-3 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 ${
                    lang === value
                      ? 'border-brand bg-brand/5 text-brand'
                      : 'border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <span>
                    <span className="block text-sm font-bold">{name}</span>
                    <span className="mt-0.5 block text-xs text-slate-500">{label}</span>
                  </span>
                  {lang === value && <Icon name="check" className="h-5 w-5 shrink-0" />}
                </button>
              ))}
            </div>
          </section>

          <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div className="flex items-center gap-3">
              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${dirty ? 'bg-amber-50 text-amber-600' : 'bg-emerald-50 text-emerald-600'}`}>
                <Icon name={dirty ? 'alert' : 'check'} className="h-4 w-4" />
              </span>
              <p className="text-sm font-medium text-slate-600">
                {dirty
                  ? t('আপনার পরিবর্তনগুলো এখনো সংরক্ষণ করা হয়নি।', 'You have unsaved changes.')
                  : t('সব সেটিংস আপডেট আছে।', 'Your settings are up to date.')}
              </p>
            </div>
            <button
              type="button"
              onClick={save}
              disabled={!dirty || mutation.isPending}
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand px-5 text-sm font-bold text-white transition hover:bg-brand-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-45 sm:w-auto"
            >
              {!mutation.isPending && <Icon name="check" className="h-4 w-4" />}
              {mutation.isPending
                ? t('সংরক্ষণ হচ্ছে…', 'Saving…')
                : t('পরিবর্তন সংরক্ষণ করুন', 'Save changes')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
