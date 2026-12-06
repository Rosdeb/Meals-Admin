import { Link } from 'react-router-dom';
import { useI18n } from '../lib/i18n';

export default function Terms() {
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
            {isBn ? 'ব্যবহারের শর্তাবলী' : 'Terms of Service'}
          </span>
          <h1 className="mt-3 text-3xl font-extrabold">{isBn ? 'ব্যবহারের শর্তাবলী' : 'Terms of Service'}</h1>
          <p className="mt-2 text-sm text-slate-500">{isBn ? 'সর্বশেষ আপডেট: ডিসেম্বর ২০২৬' : 'Last updated: December 2026'}</p>
        </div>

        <div className="space-y-8 text-sm leading-relaxed text-slate-700">

          {isBn ? (
            <>
              <section>
                <h2 className="mb-2 text-base font-extrabold text-slate-900">১. সম্মতি</h2>
                <p>মিলস অ্যাডমিন ব্যবহার করে আপনি এই শর্তাবলীতে সম্মত হচ্ছেন। আপনি যদি এই শর্তাবলীতে সম্মত না হন, তাহলে অ্যাপটি ব্যবহার করবেন না।</p>
              </section>

              <section>
                <h2 className="mb-2 text-base font-extrabold text-slate-900">২. সেবার বিবরণ</h2>
                <p>মিলস অ্যাডমিন একটি ওয়েব-ভিত্তিক মেস ম্যানেজমেন্ট অ্যাপ্লিকেশন যা মেস মালিক ও ম্যানেজারদের জন্য তৈরি। এটি মিল ট্র্যাকিং, বাজার ব্যবস্থাপনা, জমা ব্যবস্থাপনা, রিপোর্ট এবং মাসিক স্টেটমেন্ট তৈরির সুবিধা প্রদান করে।</p>
              </section>

              <section>
                <h2 className="mb-2 text-base font-extrabold text-slate-900">৩. অ্যাকাউন্ট ও নিবন্ধন</h2>
                <ul className="list-disc space-y-1 pl-5">
                  <li>অ্যাপ ব্যবহারের জন্য একটি বৈধ অ্যাকাউন্ট তৈরি করতে হবে।</li>
                  <li>আপনার অ্যাকাউন্টের নিরাপত্তা নিশ্চিত করা আপনার দায়িত্ব।</li>
                  <li>আপনার পাসওয়ার্ড গোপন রাখুন এবং কাউকে শেয়ার করবেন না।</li>
                  <li>অ্যাকাউন্ট সংক্রান্ত যেকোনো অননুমোদিত কার্যক্রম আমাদের জানান।</li>
                  <li>একটি ব্যক্তি একাধিক অ্যাকাউন্ট তৈরি করতে পারবেন না।</li>
                </ul>
              </section>

              <section>
                <h2 className="mb-2 text-base font-extrabold text-slate-900">৪. অনুমোদিত ব্যবহার</h2>
                <p>আপনি শুধুমাত্র নিম্নলিখিত উদ্দেশ্যে অ্যাপ ব্যবহার করতে পারবেন:</p>
                <ul className="list-disc space-y-1 pl-5 mt-2">
                  <li>আপনার নিজের মেসের হিসাব পরিচালনার জন্য।</li>
                  <li>সদস্যদের মিল ও আর্থিক তথ্য সঠিকভাবে রেকর্ড করতে।</li>
                  <li>মাসিক হিসাব তৈরি ও বিতরণ করতে।</li>
                </ul>
              </section>

              <section>
                <h2 className="mb-2 text-base font-extrabold text-slate-900">৫. নিষিদ্ধ কার্যক্রম</h2>
                <ul className="list-disc space-y-1 pl-5">
                  <li>মিথ্যা বা বিভ্রান্তিকর তথ্য প্রদান করা।</li>
                  <li>অন্যের অ্যাকাউন্ট ব্যবহার করা বা হ্যাক করার চেষ্টা করা।</li>
                  <li>অ্যাপের সার্ভার বা নেটওয়ার্কে অননুমোদিত প্রবেশের চেষ্টা।</li>
                  <li>অ্যাপের কোড রিভার্স ইঞ্জিনিয়ার করা বা কপি করা।</li>
                  <li>অন্য সদস্যদের ক্ষতির উদ্দেশ্যে তথ্য ম্যানিপুলেট করা।</li>
                </ul>
              </section>

              <section>
                <h2 className="mb-2 text-base font-extrabold text-slate-900">৬. তথ্যের দায়িত্ব</h2>
                <p>অ্যাপে যে তথ্য প্রবেশ করানো হয় তার সঠিকতার দায়িত্ব সম্পূর্ণ ব্যবহারকারীর। মিলস অ্যাডমিন ভুল তথ্যের কারণে সৃষ্ট কোনো আর্থিক বিরোধের জন্য দায়ী নয়।</p>
              </section>

              <section>
                <h2 className="mb-2 text-base font-extrabold text-slate-900">৭. সেবার প্রাপ্যতা</h2>
                <p>আমরা সর্বোচ্চ আপটাইম নিশ্চিত করার চেষ্টা করি, তবে রক্ষণাবেক্ষণ বা প্রযুক্তিগত কারণে সেবা সাময়িকভাবে বন্ধ থাকতে পারে। এ কারণে আমরা দায়বদ্ধ নই।</p>
              </section>

              <section>
                <h2 className="mb-2 text-base font-extrabold text-slate-900">৮. মেধাস্বত্ব</h2>
                <p>অ্যাপের সমস্ত কোড, ডিজাইন, লোগো এবং কন্টেন্ট মিলস অ্যাডমিনের মেধাস্বত্ব। অনুমতি ছাড়া কোনো অংশ কপি বা ব্যবহার করা যাবে না।</p>
              </section>

              <section>
                <h2 className="mb-2 text-base font-extrabold text-slate-900">৯. অ্যাকাউন্ট বাতিল</h2>
                <p>আমরা যেকোনো সময় শর্ত লঙ্ঘনকারী অ্যাকাউন্ট বাতিল করার অধিকার রাখি। আপনিও যেকোনো সময় আপনার অ্যাকাউন্ট মুছে ফেলতে পারবেন।</p>
              </section>

              <section>
                <h2 className="mb-2 text-base font-extrabold text-slate-900">১০. শর্তের পরিবর্তন</h2>
                <p>আমরা যেকোনো সময় এই শর্তাবলী পরিবর্তন করতে পারি। পরিবর্তনের পরও অ্যাপ ব্যবহার অব্যাহত রাখলে আপনি নতুন শর্তে সম্মত বলে গণ্য হবেন।</p>
              </section>

              <section>
                <h2 className="mb-2 text-base font-extrabold text-slate-900">১১. যোগাযোগ</h2>
                <p>শর্তাবলী সংক্রান্ত যেকোনো প্রশ্নের জন্য আমাদের সাথে যোগাযোগ করুন:</p>
                <div className="mt-3 rounded-xl bg-slate-50 p-4 space-y-1">
                  <p><strong>ইমেইল:</strong> <a href="mailto:rosdevkoch@gmail.com" className="text-brand hover:underline">rosdevkoch@gmail.com</a></p>
                  <p><strong>ফোন:</strong> <a href="tel:+8801635292588" className="text-brand hover:underline">+880 1635-292588</a></p>
                </div>
              </section>
            </>
          ) : (
            <>
              <section>
                <h2 className="mb-2 text-base font-extrabold text-slate-900">1. Acceptance</h2>
                <p>By using Meals Admin, you agree to these Terms of Service. If you do not agree, please do not use the app.</p>
              </section>

              <section>
                <h2 className="mb-2 text-base font-extrabold text-slate-900">2. Description of Service</h2>
                <p>Meals Admin is a web-based mess management application built for mess owners and managers. It provides meal tracking, bazar management, deposit management, reports, and monthly statement generation.</p>
              </section>

              <section>
                <h2 className="mb-2 text-base font-extrabold text-slate-900">3. Account & Registration</h2>
                <ul className="list-disc space-y-1 pl-5">
                  <li>You must create a valid account to use the app.</li>
                  <li>You are responsible for maintaining the security of your account.</li>
                  <li>Keep your password confidential and do not share it with anyone.</li>
                  <li>Report any unauthorized activity on your account to us immediately.</li>
                  <li>One person may not create multiple accounts.</li>
                </ul>
              </section>

              <section>
                <h2 className="mb-2 text-base font-extrabold text-slate-900">4. Permitted Use</h2>
                <p>You may use the app only for the following purposes:</p>
                <ul className="list-disc space-y-1 pl-5 mt-2">
                  <li>Managing accounts for your own mess.</li>
                  <li>Accurately recording meals and financial data for members.</li>
                  <li>Generating and distributing monthly statements.</li>
                </ul>
              </section>

              <section>
                <h2 className="mb-2 text-base font-extrabold text-slate-900">5. Prohibited Activities</h2>
                <ul className="list-disc space-y-1 pl-5">
                  <li>Providing false or misleading information.</li>
                  <li>Accessing or attempting to hack another person's account.</li>
                  <li>Attempting unauthorized access to our servers or network.</li>
                  <li>Reverse engineering or copying any part of the app's code.</li>
                  <li>Manipulating data to harm other members.</li>
                </ul>
              </section>

              <section>
                <h2 className="mb-2 text-base font-extrabold text-slate-900">6. Data Accuracy</h2>
                <p>The accuracy of all data entered into the app is entirely the user's responsibility. Meals Admin is not liable for any financial disputes arising from incorrect data entry.</p>
              </section>

              <section>
                <h2 className="mb-2 text-base font-extrabold text-slate-900">7. Service Availability</h2>
                <p>We strive to maintain maximum uptime, but the service may be temporarily unavailable due to maintenance or technical issues. We are not liable for any disruption in service.</p>
              </section>

              <section>
                <h2 className="mb-2 text-base font-extrabold text-slate-900">8. Intellectual Property</h2>
                <p>All code, design, logo, and content in the app are the intellectual property of Meals Admin. No part may be copied or used without permission.</p>
              </section>

              <section>
                <h2 className="mb-2 text-base font-extrabold text-slate-900">9. Account Termination</h2>
                <p>We reserve the right to terminate accounts that violate these terms at any time. You may also delete your account at any time.</p>
              </section>

              <section>
                <h2 className="mb-2 text-base font-extrabold text-slate-900">10. Changes to Terms</h2>
                <p>We may update these terms at any time. Continued use of the app after changes constitutes your acceptance of the updated terms.</p>
              </section>

              <section>
                <h2 className="mb-2 text-base font-extrabold text-slate-900">11. Contact Us</h2>
                <p>For any questions about these terms, please contact us:</p>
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
          <Link to="/privacy" className="hover:text-brand hover:underline">{isBn ? 'গোপনীয়তা নীতি' : 'Privacy Policy'}</Link>
          <Link to="/login" className="hover:text-brand hover:underline">{isBn ? 'লগইন' : 'Sign in'}</Link>
        </div>
      </main>
    </div>
  );
}
