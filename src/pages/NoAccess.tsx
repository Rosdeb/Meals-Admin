import { useI18n } from '../lib/i18n';
import { useSession } from '../state/session';
import { Empty } from '../components/ui';

/** Signed-in users who are not a manager/owner (or have no mess) land here. */
export default function NoAccess() {
  const { t } = useI18n();
  const s = useSession();
  return (
    <div className="grid min-h-screen place-items-center p-4">
      <div className="card max-w-md text-center">
        <Empty icon="lock" text={s.messes.length === 0
          ? t('আপনার কোনো মেস নেই। মেস অ্যাপে মেস তৈরি করুন বা যুক্ত হন।', 'You have no mess. Create or join one in the mess app.')
          : t('এই প্যানেল শুধু ম্যানেজার ও মালিকের জন্য। আপনার অনুমতি নেই।', 'This panel is for managers and owners only. You do not have access.')} />
        <button className="btn-outline" onClick={() => s.logout()}>{t('লগআউট', 'Sign out')}</button>
      </div>
    </div>
  );
}
