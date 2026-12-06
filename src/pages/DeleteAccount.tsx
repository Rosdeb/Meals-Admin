import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useI18n } from '../lib/i18n';

export default function DeleteAccount() {
  const { lang, setLang } = useI18n();
  const isBn = lang === 'bn';
  const [email, setEmail] = useState('');
  const [reason, setReason] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!email.includes('@')) return;
    const subject = encodeURIComponent('Account Deletion Request — Meals Admin');
    const body = encodeURIComponent(
      `Account Deletion Request\n\nEmail: ${email}\nReason: ${reason || 'Not specified'}\n\nPlease delete my account and all associated data from Meals Admin.`
    );
    window.location.href = `mailto:rosdevkoch@gmail.com?subject=${subject}&body=${body}`;
    setSubmitted(true);
  };

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Navbar */}
      <header className="border-b border-slate-100 bg-white">
        <div className="mx-auto flex max-w-2xl items-center justify-between px-5 py-3">
          <Link to="/welcome" className="flex items-center gap-2">
            <img src="/app_logo.png" alt="Meals Admin" className="h-8 w-8 rounded-xl object-cover" />
            <span className="font-extrabold">{isBn ? 'মিলস অ্যাডমিন' : 'Meals Admin'}</span>
          </Link>
          <button className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition"
            onClick={() => setLang(lang === 'bn' ? 'en' : 'bn')}>
            {lang === 'bn' ? 'English' : 'বাংলা'}
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-5 py-12">

        {submitted ? (
          <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-8 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-7 w-7 text-emerald-600">
                <circle cx="12" cy="12" r="9" /><path d="m8 12 3 3 5-6" />
              </svg>
            </div>
            <h2 className="text-xl font-extrabold text-emerald-800">
              {isBn ? 'অনুরোধ পাঠানো হয়েছে' : 'Request Sent'}
            </h2>
            <p className="mt-2 text-sm text-emerald-700">
              {isBn
                ? 'আমরা ৭ কার্যদিবসের মধ্যে আপনার অ্যাকাউন্ট ও সব তথ্য মুছে ফেলব এবং ইমেইলে নিশ্চিত করব।'
                : 'We will delete your account and all associated data within 7 business days and confirm via email.'}
            </p>
            <p className="mt-4 text-xs text-emerald-600">
              {isBn ? 'যোগাযোগ:' : 'Contact:'} <a href="mailto:rosdevkoch@gmail.com" className="font-bold underline">rosdevkoch@gmail.com</a>
            </p>
          </div>
        ) : (
          <>
            {/* Header */}
            <div className="mb-8">
              <div className="mb-3 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-red-100">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6 text-red-600">
                  <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" /><path d="M10 11v6M14 11v6" />
                </svg>
              </div>
              <h1 className="text-2xl font-extrabold text-slate-900">
                {isBn ? 'অ্যাকাউন্ট মুছে ফেলার অনুরোধ' : 'Account Deletion Request'}
              </h1>
              <p className="mt-2 text-sm text-slate-500">
                {isBn
                  ? 'আপনার অ্যাকাউন্ট এবং সমস্ত সম্পর্কিত তথ্য স্থায়ীভাবে মুছে ফেলতে নিচের ফর্মটি পূরণ করুন।'
                  : 'Fill out the form below to permanently delete your account and all associated data.'}
              </p>
            </div>

            {/* Warning box */}
            <div className="mb-6 rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700">
              <p className="font-bold">{isBn ? '⚠️ সতর্কতা' : '⚠️ Warning'}</p>
              <ul className="mt-1.5 list-disc space-y-1 pl-4 text-red-600">
                <li>{isBn ? 'আপনার সমস্ত মিল রেকর্ড, বাজার ও জমার তথ্য মুছে যাবে।' : 'All your meal records, bazar and deposit data will be erased.'}</li>
                <li>{isBn ? 'মেসের সব সদস্যের তথ্য মুছে যাবে।' : 'All mess member data will be deleted.'}</li>
                <li>{isBn ? 'এই কাজ পূর্বাবস্থায় ফেরানো সম্ভব নয়।' : 'This action cannot be undone.'}</li>
              </ul>
            </div>

            {/* Form */}
            <form onSubmit={submit} className="card space-y-4 !p-6">
              <div>
                <label className="label">{isBn ? 'নিবন্ধিত ইমেইল *' : 'Registered Email *'}</label>
                <input
                  type="email"
                  required
                  className="input"
                  placeholder={isBn ? 'আপনার অ্যাকাউন্টের ইমেইল' : 'Your account email'}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div>
                <label className="label">{isBn ? 'মুছে ফেলার কারণ (ঐচ্ছিক)' : 'Reason for deletion (optional)'}</label>
                <textarea
                  className="input min-h-[90px] resize-none"
                  placeholder={isBn ? 'কেন অ্যাকাউন্ট মুছতে চাইছেন?' : 'Why do you want to delete your account?'}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                />
              </div>
              <button type="submit" className="btn w-full !bg-red-600 !text-white hover:!bg-red-700 !py-2.5">
                {isBn ? 'অ্যাকাউন্ট মুছে ফেলার অনুরোধ পাঠান' : 'Send Account Deletion Request'}
              </button>
            </form>

            {/* Manual contact */}
            <p className="mt-5 text-center text-xs text-slate-400">
              {isBn ? 'সরাসরি যোগাযোগ করতে পারেন:' : 'You can also contact us directly:'}{' '}
              <a href="mailto:rosdevkoch@gmail.com" className="text-brand hover:underline font-semibold">rosdevkoch@gmail.com</a>
              {' · '}
              <a href="tel:+8801635292588" className="text-brand hover:underline font-semibold">+880 1635-292588</a>
            </p>
          </>
        )}
      </main>
    </div>
  );
}
