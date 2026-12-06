import { Link } from 'react-router-dom';
import { Icon, type IconName } from '../components/Icon';
import { useI18n } from '../lib/i18n';

const features: { icon: IconName; bn: string; en: string; desc_bn: string; desc_en: string }[] = [
  { icon: 'utensils', bn: 'মিল ট্র্যাকিং', en: 'Meal Tracking', desc_bn: 'প্রতিদিনের সকাল, দুপুর ও রাতের মিল রেকর্ড করুন। ক্যালেন্ডার ভিউতে পুরো মাস এক নজরে দেখুন।', desc_en: 'Record breakfast, lunch & dinner daily. View the full month at a glance with the calendar.' },
  { icon: 'cart', bn: 'বাজার ব্যবস্থাপনা', en: 'Bazar Management', desc_bn: 'বাজারের খরচ যোগ করুন, অনুমোদন করুন এবং কে কত দিল তা ট্র্যাক করুন।', desc_en: 'Add bazar entries, approve them and track who paid what.' },
  { icon: 'wallet', bn: 'জমা ও লেনদেন', en: 'Deposits & Money', desc_bn: 'সদস্যদের জমা নিশ্চিত করুন, টাকা কর্তন করুন এবং ফান্ডের ব্যালেন্স দেখুন।', desc_en: 'Confirm deposits, deduct amounts and view the fund balance live.' },
  { icon: 'bar-chart', bn: 'রিপোর্ট ও চার্ট', en: 'Reports & Charts', desc_bn: 'মাসিক মিল ট্রেন্ড, সদস্যদের খরচ ও বাজার বিশ্লেষণ চার্টে দেখুন।', desc_en: 'View monthly meal trends, member costs and bazar analysis in charts.' },
  { icon: 'file', bn: 'স্টেটমেন্ট', en: 'Statements', desc_bn: 'প্রতি মাসে সদস্যদের পাবেন/দেবেন হিসাব করুন। PNG ও CSV ডাউনলোড করুন।', desc_en: 'Calculate each member\'s monthly balance. Export as PNG or CSV.' },
  { icon: 'users', bn: 'সদস্য ও রুম', en: 'Members & Rooms', desc_bn: 'সদস্য যোগ করুন, রুম নির্ধারণ করুন এবং ভূমিকা পরিচালনা করুন।', desc_en: 'Add members, assign rooms and manage roles easily.' },
];

const stats = [
  { bn: 'রিয়েলটাইম', en: 'Real-time', sub_bn: 'ব্যালেন্স আপডেট', sub_en: 'balance updates' },
  { bn: '৬ টি', en: '6', sub_bn: 'ম্যানেজমেন্ট বিভাগ', sub_en: 'management sections' },
  { bn: 'বাং / EN', en: 'বাং / EN', sub_bn: 'দ্বিভাষিক সাপোর্ট', sub_en: 'bilingual support' },
  { bn: 'যেকোনো', en: 'Any', sub_bn: 'ডিভাইস থেকে ব্যবহার', sub_en: 'device, browser-based' },
];

export default function Landing() {
  const { t, lang, setLang } = useI18n();

  return (
    <div className="min-h-screen bg-white text-slate-900">

      {/* ── Navbar ── */}
      <header className="sticky top-0 z-30 border-b border-slate-100 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-3">
          <div className="flex items-center gap-2.5">
            <img src="/app_logo.png" alt="Meals Admin" className="h-9 w-9 rounded-xl object-cover shadow-sm" />
            <span className="text-base font-extrabold tracking-tight">{t('মিলস অ্যাডমিন', 'Meals Admin')}</span>
          </div>
          <div className="flex items-center gap-2">
            <button className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition"
              onClick={() => setLang(lang === 'bn' ? 'en' : 'bn')}>
              {lang === 'bn' ? 'English' : 'বাংলা'}
            </button>
            <Link to="/login" className="rounded-xl bg-brand px-4 py-1.5 text-sm font-bold text-white hover:bg-brand-dark transition shadow-sm">
              {t('লগইন', 'Sign in')}
            </Link>
          </div>
        </div>
      </header>

      {/* ── Hero ── */}
      <section className="relative overflow-hidden py-20">

        <div className="relative mx-auto max-w-5xl px-5 text-center">
          <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-brand/20 bg-brand/8 px-4 py-1.5 text-sm font-semibold text-brand">
            <img src="/app_logo.png" alt="" className="h-5 w-5 rounded-md object-cover" />
            {t('মেস ম্যানেজমেন্ট সিস্টেম', 'Mess Management System')}
          </span>

          <h1 className="mt-4 text-4xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-5xl">
            {t('মেসের সব হিসাব', 'Full mess management')}
            <br />
            <span className="text-brand">{t('এক জায়গায়', 'in one place')}</span>
          </h1>

          <p className="mx-auto mt-5 max-w-xl text-base text-slate-500 leading-relaxed">
            {t(
              'মিল, বাজার, জমা, স্টেটমেন্ট — সব কিছু রিয়েলটাইমে ম্যানেজ করুন। শুধু ম্যানেজার ও মালিকের জন্য।',
              'Meals, bazar, deposits, statements — manage everything in real-time. For managers and owners only.',
            )}
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link to="/login"
              className="inline-flex items-center gap-2 rounded-xl bg-brand px-6 py-3 text-sm font-bold text-white shadow-lg shadow-brand/30 hover:bg-brand-dark transition">
              {t('এখনই শুরু করুন', 'Get started')}
              <Icon name="chevron-right" className="h-4 w-4" />
            </Link>
            <a href="#features"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-6 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50 transition">
              {t('বিস্তারিত দেখুন', 'Learn more')}
            </a>
          </div>
        </div>
      </section>

      {/* ── Stats strip ── */}
      <section className="border-y border-slate-100 bg-slate-50/60 py-8">
        <div className="mx-auto grid max-w-5xl grid-cols-2 gap-6 px-5 sm:grid-cols-4">
          {stats.map((s) => (
            <div key={s.en} className="text-center">
              <p className="text-2xl font-extrabold text-brand">{lang === 'bn' ? s.bn : s.en}</p>
              <p className="mt-0.5 text-xs text-slate-500">{lang === 'bn' ? s.sub_bn : s.sub_en}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Features ── */}
      <section id="features" className="py-20">
        <div className="mx-auto max-w-5xl px-5">
          <div className="mb-12 text-center">
            <h2 className="text-2xl font-extrabold text-slate-900">
              {t('কী কী করতে পারবেন?', 'What can you do?')}
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              {t('সব ফিচার এক ড্যাশবোর্ডে', 'All features in one dashboard')}
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f) => (
              <div key={f.en} className="group rounded-2xl bg-white p-5 transition hover:-translate-y-0.5"
                style={{ boxShadow: '0 2px 12px 0 rgba(0,0,0,0.08), 0 1px 3px 0 rgba(0,0,0,0.06)' }}>
                <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-brand/10 text-brand transition group-hover:bg-brand group-hover:text-white">
                  <Icon name={f.icon} className="h-5 w-5" />
                </div>
                <h3 className="font-extrabold text-slate-800">{lang === 'bn' ? f.bn : f.en}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-500">{lang === 'bn' ? f.desc_bn : f.desc_en}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA banner ── */}
      <section className="py-16">
        <div className="mx-auto max-w-5xl px-5">
          <div className="overflow-hidden rounded-2xl bg-brand px-8 py-10 text-center text-white">
            <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10" />
            <img src="/app_logo.png" alt="" className="mx-auto mb-3 h-14 w-14 rounded-2xl object-cover" />
            <h2 className="text-2xl font-extrabold">
              {t('আজই শুরু করুন', 'Start today')}
            </h2>
            <p className="mt-2 text-sm text-white/70">
              {t('আপনার মেসের ম্যানেজার বা মালিক অ্যাকাউন্ট দিয়ে লগইন করুন', 'Sign in with your manager or owner account')}
            </p>
            <Link to="/login"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-7 py-3 text-sm font-extrabold text-brand shadow-lg transition hover:bg-slate-50">
              {t('লগইন করুন', 'Sign in now')}
              <Icon name="chevron-right" className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="border-t border-slate-100 py-6">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-5">
          <div className="flex items-center gap-2">
            <img src="/app_logo.png" alt="" className="h-7 w-7 rounded-lg object-cover" />
            <span className="text-sm font-extrabold text-slate-700">{t('মিলস অ্যাডমিন', 'Meals Admin')}</span>
          </div>
          <div className="flex flex-wrap gap-4 text-xs text-slate-400">
            <Link to="/privacy" className="hover:text-brand hover:underline">{t('গোপনীয়তা নীতি', 'Privacy Policy')}</Link>
            <Link to="/terms" className="hover:text-brand hover:underline">{t('ব্যবহারের শর্ত', 'Terms of Service')}</Link>
          </div>
          <Link to="/login" className="text-xs font-semibold text-brand hover:underline">
            {t('লগইন →', 'Sign in →')}
          </Link>
        </div>
      </footer>
    </div>
  );
}
