import React, { useState } from 'react';
import { X, ChevronDown, ChevronUp, ShieldCheck } from 'lucide-react';

interface HowToPlayModalProps {
  onClose: () => void;
}

const GUIDE_STEPS = [
  {
    n: '১',
    title: 'কাজ করে শুরু করুন',
    body: '“কাজ” ট্যাবে গিয়ে এলাকার কাজগুলো মিনি-গেম খেলে করুন। যত ভালো খেলবেন (৩★), তত বেশি টাকা ও অভিজ্ঞতা পাবেন।',
  },
  {
    n: '২',
    title: 'পেট, এনার্জি ও স্বাস্থ্য ঠিক রাখুন',
    body: '“বাজার” থেকে খাবার খান, “বাসা”য় বিশ্রাম নিন আর বৃষ্টিতে ভিজলে ছাতা কিনুন বা “চিকিৎসা” নিন।',
  },
  {
    n: '৩',
    title: 'ঢাকার ১২ এলাকায় ঘুরুন',
    body: '“যাতায়াত” মানচিত্রে ট্যাপ করে মেট্রো, রিকশা, বাইক বা বাসে অন্য এলাকায় যান—নতুন কাজ ও বড় ব্যবসা সেখানেই!',
  },
  {
    n: '৪',
    title: 'ব্যবসা ও সরকারি টেন্ডার',
    body: '“ব্যবসা” ট্যাবে দোকান খুলুন, মাল তুলুন, +৫০% সেল বুস্ট খেলুন আর “সরকারি টেন্ডার” ও “এলাকার রাজা”য় নাম লেখান।',
  },
  {
    n: '৫',
    title: 'দান ও সামাজিক আড্ডা',
    body: '“দান করুন” দিয়ে মানচিত্রে দানবীর খেতাব ও বড় লোন সীমা নিন। “আড্ডাখানা” চ্যাটে বন্ধুদের চ্যালেঞ্জ পাঠান!',
  },
];

export const HowToPlayModal: React.FC<HowToPlayModalProps> = ({ onClose }) => {
  const [openGuide, setOpenGuide] = useState(true);

  return (
    <div className="fixed inset-0 z-50 bg-[#15122B]/80 backdrop-blur-sm flex items-center justify-center p-3">
      <div className="w-full max-w-[390px] max-h-[84dvh] rounded-[24px] border-[3px] border-[#1E1B3A] bg-[#FAF6EC] shadow-[0_12px_36px_rgba(0,0,0,0.45)] flex flex-col overflow-hidden animate-pop-in">
        <div className="bg-[#1E1B3A] text-white px-4 py-3 flex items-center justify-between shrink-0">
          <h2 className="font-display font-extrabold text-xl">❓ কীভাবে খেলবেন</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3 overflow-y-auto kamla-scroll flex-1">
          {/* Free-to-play green banner */}
          <div className="rounded-2xl border-2 border-emerald-600 bg-emerald-50 p-3 flex items-start gap-2.5">
            <ShieldCheck className="w-6 h-6 text-emerald-700 shrink-0 mt-0.5" />
            <div>
              <h3 className="font-display font-extrabold text-sm text-emerald-950">
                সম্পূর্ণ ফ্রি গেম!
              </h3>
              <p className="text-xs text-emerald-900 leading-snug mt-0.5">
                কামলার প্রতিটি কাজ, ব্যবসা, পোশাক, গাড়ি ও আপগ্রেড ১০০% খেলার টাকায় আনলক করা যায়—কোনো আসল টাকা লাগে না।
              </p>
            </div>
          </div>

          {/* Collapsible first-day starter guide */}
          <div className="rounded-2xl border-[2.5px] border-[#1E1B3A] bg-white overflow-hidden shadow-[0_3px_0_#1E1B3A]">
            <button
              type="button"
              onClick={() => setOpenGuide((v) => !v)}
              className="w-full px-3.5 py-2.5 bg-[#FFD43B] flex items-center justify-between text-left cursor-pointer border-b-2 border-[#1E1B3A]"
            >
              <span className="font-display font-extrabold text-sm text-[#1E1B3A]">
                🌟 প্রথম দিনে কী করবেন
              </span>
              {openGuide ? (
                <ChevronUp className="w-4 h-4 text-[#1E1B3A]" />
              ) : (
                <ChevronDown className="w-4 h-4 text-[#1E1B3A]" />
              )}
            </button>

            {openGuide && (
              <div className="p-3 space-y-2.5">
                {GUIDE_STEPS.map((st) => (
                  <div key={st.n} className="flex items-start gap-2.5">
                    <span className="w-6 h-6 rounded-full bg-[#1E1B3A] text-[#FFD43B] text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                      {st.n}
                    </span>
                    <div>
                      <h4 className="font-display font-extrabold text-[13.5px] text-[#1E1B3A] leading-tight">
                        {st.title}
                      </h4>
                      <p className="text-xs text-slate-600 leading-snug mt-0.5">{st.body}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="game-btn-press w-full py-2.5 rounded-xl bg-[#EC1D7B] text-white border-2 border-[#1E1B3A] font-display font-extrabold text-base shadow-[0_3px_0_#1E1B3A] cursor-pointer"
          >
            বুঝেছি, খেলা শুরু!
          </button>
        </div>
      </div>
    </div>
  );
};
