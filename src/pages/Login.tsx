import { useState, type FormEvent } from 'react';
import { ApiError } from '../lib/api';
import { useI18n } from '../lib/i18n';
import { useSession } from '../state/session';
import { Field } from '../components/ui';

export default function Login() {
  const { t, lang, setLang } = useI18n();
  const { login } = useSession();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.includes('@') || !password) return setError(t('ইমেইল ও পাসওয়ার্ড দিন', 'Enter your email and password'));
    setBusy(true);
    setError(null);
    try {
      await login(email, password);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) setError(t('ইমেইল বা পাসওয়ার্ড ভুল', 'Wrong email or password'));
      else if (err instanceof ApiError && err.status === 0) setError(t('সংযোগ ব্যর্থ হয়েছে, ইন্টারনেট চেক করে আবার চেষ্টা করুন', 'Connection failed. Check your internet and try again.'));
      else setError(t('লগইন করা যায়নি, আবার চেষ্টা করুন', 'Could not sign in. Try again.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid min-h-screen place-items-center p-4">
      <form onSubmit={submit} className="card w-full max-w-sm space-y-4 !p-7">
        <div className="flex justify-end">
          <button type="button" className="btn-outline !px-3 !py-1" onClick={() => setLang(lang === 'bn' ? 'en' : 'bn')}>{lang === 'bn' ? 'English' : 'বাংলা'}</button>
        </div>
        <div className="text-center">
          <img src="/app_logo.png" alt="Meals Admin" className="mx-auto h-16 w-16 rounded-2xl object-cover shadow-md" />
          <h1 className="mt-3 text-2xl font-extrabold">{t('মিলস অ্যাডমিন', 'Meals Admin')}</h1>
          <p className="text-sm text-slate-500">{t('শুধু ম্যানেজার ও মালিকের জন্য', 'For managers and owners only')}</p>
        </div>
        <Field label={t('ইমেইল', 'Email')}>
          <input className="input" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field label={t('পাসওয়ার্ড', 'Password')}>
          <input className="input" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
        {error && <p role="alert" className="text-sm font-medium text-red-600">{error}</p>}
        <button className="btn-primary w-full !py-2.5" disabled={busy}>{busy ? '…' : t('লগইন', 'Sign in')}</button>
      </form>
    </div>
  );
}
