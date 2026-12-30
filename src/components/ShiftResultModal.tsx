import React from 'react';
import type { ActiveShiftResult } from '../game/types';
import { formatTaka, toBn } from '../game/bn';
import { Star, Swords } from 'lucide-react';

interface ShiftResultModalProps {
  result: ActiveShiftResult;
  canChallenge?: boolean;
  onSendChallenge?: (result: ActiveShiftResult) => void;
  onClose: () => void;
}

export const ShiftResultModal: React.FC<ShiftResultModalProps> = ({
  result,
  canChallenge,
  onSendChallenge,
  onClose,
}) => {
  const starMsg = result.skipped
    ? 'কাজ সম্পন্ন হয়েছে!'
    : result.stars === 3
      ? 'অসাধারণ পারফরম্যান্স!'
      : result.stars === 2
        ? 'বেশ ভালো কাজ করেছেন!'
        : result.stars === 1
          ? 'ভালো চেষ্টা, পরেরবার আরও ভালো!'
          : 'কষ্ট করে শিফট শেষ করেছেন!';

  return (
    <div className="fixed inset-0 z-50 bg-[#15122B]/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-[360px] game-card bg-[#FAF6EC] overflow-hidden animate-pop-in">
        <div className="bg-[#1E1B3A] px-4 py-4 text-center text-white">
          <div className="flex items-center justify-center gap-1.5 mb-2">
            {[1, 2, 3].map((s) => (
              <Star
                key={s}
                className={`w-8 h-8 transition-transform ${
                  result.stars >= s
                    ? 'fill-[#FFD43B] text-[#FFD43B] scale-110'
                    : 'text-slate-600'
                }`}
              />
            ))}
          </div>
          <h3 className="font-display font-extrabold text-2xl leading-tight">{starMsg}</h3>
          <p className="text-xs text-indigo-200 mt-1">
            {result.job.icon} {result.job.title}
            {!result.skipped && ` · স্কোর ${toBn(result.score)}`}
          </p>
        </div>

        <div className="p-4 space-y-3">
          {result.leveledUpTo && (
            <div className="bg-[#FFD43B] border-2 border-[#1E1B3A] rounded-xl p-2.5 text-center font-display font-extrabold text-[#1E1B3A]">
              🎉 লেভেল আপ! এখন লেভেল {toBn(result.leveledUpTo)}!
            </div>
          )}

          <div className="bg-white border-2 border-[#1E1B3A] rounded-xl p-3 space-y-1.5 text-sm tabular-nums">
            <div className="flex justify-between">
              <span className="text-slate-600">মূল মজুরি</span>
              <span className="font-bold text-[#1E1B3A]">{formatTaka(result.basePay)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">তারকা ও দক্ষতা বোনাস</span>
              <span className="font-bold text-emerald-700">+{formatTaka(result.bonusPay)}</span>
            </div>
            <div className="h-px bg-slate-200 my-1" />
            <div className="flex justify-between text-base font-extrabold">
              <span className="text-[#1E1B3A]">মোট আয়</span>
              <span className="text-[#15803D]">{formatTaka(result.totalPay)}</span>
            </div>
          </div>

          <div className="flex items-center justify-around text-xs font-bold text-[#1E1B3A] bg-indigo-50 border border-indigo-200 rounded-xl py-2 tabular-nums">
            <span>✨ +{toBn(result.xpGained)} অভিজ্ঞতা</span>
            <span>🎓 +{toBn(result.skillGained)} দক্ষতা</span>
            <span>🕒 {toBn(result.job.hours)} ঘণ্টা</span>
          </div>

          {result.coldCaught && (
            <div className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2 text-center">
              🌧️ বৃষ্টিতে ভিজে সর্দি লেগে গেছে! বাজার থেকে ছাতা কিনুন অথবা চিকিৎসা নিন।
            </div>
          )}

          {canChallenge && !result.skipped && onSendChallenge && (
            <button
              type="button"
              onClick={() => onSendChallenge(result)}
              className="game-btn-press w-full py-2.5 rounded-xl bg-[#EC1D7B] hover:bg-pink-600 border-2 border-[#1E1B3A] font-display font-extrabold text-sm text-white inline-flex items-center justify-center gap-1.5 shadow-[0_2px_0_#1E1B3A] cursor-pointer"
            >
              <Swords className="w-4 h-4" />
              ⚔️ আড্ডাখানায় চ্যালেঞ্জ পাঠান
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="game-btn-press w-full py-3 rounded-xl bg-[#FFD43B] hover:bg-amber-300 border-[2.5px] border-[#1E1B3A] font-display font-extrabold text-lg text-[#1E1B3A] shadow-[0_3px_0_#1E1B3A] cursor-pointer"
          >
            টাকা সংগ্রহ করুন
          </button>
        </div>
      </div>
    </div>
  );
};
