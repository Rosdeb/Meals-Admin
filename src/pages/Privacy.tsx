import { Link } from 'react-router-dom';
import { useI18n } from '../lib/i18n';

export default function Privacy() {
  const { lang, setLang } = useI18n();
  const isBn = lang === 'bn';

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-100 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-5 py-3">
          <Link to="/welcome" className="flex items-center gap-2.5">
            <img src="/app_logo.png" alt="Meals Admin" className="h-8 w-8 rounded-xl object-cover" />
            <span className="font-extrabold tracking-tight">{isBn ? 'মিলস অ্যাডমিন' : 'Meals Admin'}</span>
          </Link>
          <button className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition"
            onClick={() => setLang(lang === 'bn' ? 'en' : 'bn')}>
            {lang === 'bn' ? 'English' : 'বাংলা'}
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-5 py-12">
        <div className="mb-8">
          <span className="inline-block rounded-full bg-brand/10 px-3 py-1 text-xs font-bold text-brand">
            {isBn ? 'গোপনীয়তা নীতি' : 'Privacy Policy'}
          </span>
          <h1 className="mt-3 text-3xl font-extrabold">{isBn ? 'গোপনীয়তা নীতি' : 'Privacy Policy'}</h1>
          <p className="mt-2 text-sm text-slate-500">{isBn ? 'সর্বশেষ আপডেট: ডিসেম্বর ২০২৬' : 'Last updated: December 2026'}</p>
        </div>

        <div className="space-y-8 text-sm leading-relaxed text-slate-700">

          {isBn ? (
            <>
              <section>
                <h2 className="mb-2 text-base font-extrabold text-slate-900">১. ভূমিকা</h2>
                <p>মিলস অ্যাডমিন ("আমরা", "আমাদের") আপনার গোপনীয়তাকে সর্বোচ্চ গুরুত্ব দেয়। এই গোপনীয়তা নীতি ব্যাখ্যা করে যে আমরা কীভাবে আপনার তথ্য সংগ্রহ, ব্যবহার এবং সুরক্ষিত রাখি।</p>
              </section>

              <section>
                <h2 className="mb-2 text-base font-extrabold text-slate-900">২. আমরা যে তথ্য সংগ্রহ করি</h2>
                <ul className="list-disc space-y-1 pl-5">
                  <li><strong>অ্যাকাউন্ট তথ্য:</strong> নাম, ইমেইল এবং পাসওয়ার্ড যা আপনি নিবন্ধনের সময় প্রদান করেন।</li>
                  <li><strong>মেস তথ্য:</strong> মেসের নাম, সদস্য তালিকা, রুম তথ্য যা আপনি অ্যাপে যোগ করেন।</li>
                  <li><strong>আর্থিক তথ্য:</strong> মিল রেকর্ড, বাজারের খরচ, জমার তথ্য এবং মাসিক হিসাব।</li>
                  <li><strong>ব্যবহারের তথ্য:</strong> কীভাবে এবং কখন আপনি অ্যাপ ব্যবহার করছেন তার লগ।</li>
                </ul>
              </section>

              <section>
                <h2 className="mb-2 text-base font-extrabold text-slate-900">৩. তথ্য ব্যবহারের উদ্দেশ্য</h2>
                <ul className="list-disc space-y-1 pl-5">
                  <li>অ্যাপের সেবা প্রদান ও পরিচালনা করতে।</li>
                  <li>মাসিক হিসাব ও স্টেটমেন্ট তৈরি করতে।</li>
                  <li>নিরাপত্তা নিশ্চিত করতে এবং জালিয়াতি প্রতিরোধ করতে।</li>
                  <li>অ্যাপের মান উন্নয়ন করতে।</li>
                </ul>
              </section>

              <section>
                <h2 className="mb-2 text-base font-extrabold text-slate-900">৪. তথ্য ভাগাভাগি</h2>
                <p>আমরা আপনার ব্যক্তিগত তথ্য কোনো তৃতীয় পক্ষের কাছে বিক্রি, ভাড়া বা শেয়ার করি না। শুধুমাত্র নিম্নলিখিত ক্ষেত্রে তথ্য প্রকাশ হতে পারে:</p>
                <ul className="list-disc space-y-1 pl-5 mt-2">
                  <li>আইনি বাধ্যবাধকতা পূরণে।</li>
                  <li>আমাদের সেবা প্রদানকারী প্রযুক্তি অংশীদারদের সাথে (যেমন সার্ভার হোস্টিং)।</li>
                </ul>
              </section>

              <section>
                <h2 className="mb-2 text-base font-extrabold text-slate-900">৫. তথ্য সুরক্ষা</h2>
                <p>আপনার তথ্য সুরক্ষিত রাখতে আমরা শিল্পমানের এনক্রিপশন ও নিরাপত্তা ব্যবস্থা ব্যবহার করি। পাসওয়ার্ড সর্বদা এনক্রিপ্টেড আকারে সংরক্ষিত হয়।</p>
              </section>

              <section>
                <h2 className="mb-2 text-base font-extrabold text-slate-900">৬. আপনার অধিকার</h2>
                <ul className="list-disc space-y-1 pl-5">
                  <li>আপনার তথ্য দেখার ও সংশোধন করার অধিকার।</li>
                  <li>আপনার অ্যাকাউন্ট ও তথ্য মুছে ফেলার অধিকার।</li>
                  <li>তথ্য প্রক্রিয়াকরণে আপত্তি জানানোর অধিকার।</li>
                </ul>
              </section>

              <section>
                <h2 className="mb-2 text-base font-extrabold text-slate-900">৭. কুকিজ</h2>
                <p>আমরা সেশন ব্যবস্থাপনা ও অ্যাপের কার্যকারিতার জন্য প্রয়োজনীয় কুকিজ ব্যবহার করি। বিজ্ঞাপন বা ট্র্যাকিং কুকিজ ব্যবহার করা হয় না।</p>
              </section>

              <section>
                <h2 className="mb-2 text-base font-extrabold text-slate-900">৮. নাবালকদের গোপনীয়তা</h2>
                <p>এই অ্যাপ ১৩ বছরের কম বয়সী শিশুদের জন্য নয়। আমরা জেনেশুনে নাবালকদের তথ্য সংগ্রহ করি না।</p>
              </section>

              <section>
                <h2 className="mb-2 text-base font-extrabold text-slate-900">৯. নীতির পরিবর্তন</h2>
                <p>এই নীতি যেকোনো সময় পরিবর্তন হতে পারে। পরিবর্তনের পর অ্যাপ ব্যবহার অব্যাহত রাখলে আপনি নতুন নীতিতে সম্মত বলে গণ্য হবেন।</p>
              </section>

              <section>
                <h2 className="mb-2 text-base font-extrabold text-slate-900">১০. যোগাযোগ</h2>
                <p>গোপনীয়তা সংক্রান্ত যেকোনো প্রশ্নের জন্য আমাদের সাথে যোগাযোগ করুন:</p>
                <div className="mt-3 rounded-xl bg-slate-50 p-4 space-y-1">
                  <p><strong>ইমেইল:</strong> <a href="mailto:rosdevkoch@gmail.com" className="text-brand hover:underline">rosdevkoch@gmail.com</a></p>
                  <p><strong>ফোন:</strong> <a href="tel:+8801635292588" className="text-brand hover:underline">+880 1635-292588</a></p>
                </div>
              </section>
            </>
          ) : (
            <>
              <section>
                <h2 className="mb-2 text-base font-extrabold text-slate-900">1. Introduction</h2>
                <p>Meals Admin ("we", "our") takes your privacy seriously. This Privacy Policy explains how we collect, use, and protect your information when you use our app.</p>
              </section>

              <section>
                <h2 className="mb-2 text-base font-extrabold text-slate-900">2. Information We Collect</h2>
                <ul className="list-disc space-y-1 pl-5">
                  <li><strong>Account information:</strong> Name, email, and password you provide at registration.</li>
                  <li><strong>Mess information:</strong> Mess name, member list, and room details you add to the app.</li>
                  <li><strong>Financial information:</strong> Meal records, bazar expenses, deposit entries, and monthly statements.</li>
                  <li><strong>Usage information:</strong> Logs of how and when you use the app.</li>
                </ul>
              </section>

              <section>
                <h2 className="mb-2 text-base font-extrabold text-slate-900">3. How We Use Your Information</h2>
                <ul className="list-disc space-y-1 pl-5">
                  <li>To provide and operate the app's services.</li>
                  <li>To generate monthly statements and financial summaries.</li>
                  <li>To ensure security and prevent fraud.</li>
                  <li>To improve the app's features and performance.</li>
                </ul>
              </section>

              <section>
                <h2 className="mb-2 text-base font-extrabold text-slate-900">4. Information Sharing</h2>
                <p>We do not sell, rent, or share your personal information with any third party. Information may only be disclosed in the following cases:</p>
                <ul className="list-disc space-y-1 pl-5 mt-2">
                  <li>To comply with legal obligations.</li>
                  <li>With technology partners who help us deliver the service (e.g. server hosting).</li>
                </ul>
              </section>

              <section>
                <h2 className="mb-2 text-base font-extrabold text-slate-900">5. Data Security</h2>
                <p>We use industry-standard encryption and security practices to keep your data safe. Passwords are always stored in encrypted form and are never readable by anyone.</p>
              </section>

              <section>
                <h2 className="mb-2 text-base font-extrabold text-slate-900">6. Your Rights</h2>
                <ul className="list-disc space-y-1 pl-5">
                  <li>Right to access and correct your information.</li>
                  <li>Right to delete your account and all associated data.</li>
                  <li>Right to object to data processing.</li>
                </ul>
              </section>

              <section>
                <h2 className="mb-2 text-base font-extrabold text-slate-900">7. Cookies</h2>
                <p>We use only essential cookies required for session management and app functionality. No advertising or tracking cookies are used.</p>
              </section>

              <section>
                <h2 className="mb-2 text-base font-extrabold text-slate-900">8. Children's Privacy</h2>
                <p>This app is not intended for children under the age of 13. We do not knowingly collect personal information from minors.</p>
              </section>

              <section>
                <h2 className="mb-2 text-base font-extrabold text-slate-900">9. Changes to This Policy</h2>
                <p>This policy may be updated at any time. Continued use of the app after changes constitutes your acceptance of the updated policy.</p>
              </section>

              <section>
                <h2 className="mb-2 text-base font-extrabold text-slate-900">10. Contact Us</h2>
                <p>For any privacy-related questions, please reach out to us:</p>
                <div className="mt-3 rounded-xl bg-slate-50 p-4 space-y-1">
                  <p><strong>Email:</strong> <a href="mailto:rosdevkoch@gmail.com" className="text-brand hover:underline">rosdevkoch@gmail.com</a></p>
                  <p><strong>Phone:</strong> <a href="tel:+8801635292588" className="text-brand hover:underline">+880 1635-292588</a></p>
                </div>
              </section>
            </>
          )}
        </div>

        <div className="mt-12 flex flex-wrap gap-3 border-t border-slate-100 pt-6 text-xs text-slate-400">
          <Link to="/welcome" className="hover:text-brand hover:underline">{isBn ? 'হোম' : 'Home'}</Link>
          <Link to="/terms" className="hover:text-brand hover:underline">{isBn ? 'ব্যবহারের শর্ত' : 'Terms of Service'}</Link>
          <Link to="/login" className="hover:text-brand hover:underline">{isBn ? 'লগইন' : 'Sign in'}</Link>
        </div>
      </main>
    </div>
  );
}
