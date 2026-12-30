import React from 'react';
import { X, FileText, Lock, Play, Trophy } from 'lucide-react';
import type { GameState, TenderContract } from '../game/types';
import { DISTRICT_MAP, TENDER_CONTRACTS } from '../game/data';
import { formatTaka, toBn } from '../game/bn';

interface TenderModalProps {
  state: GameState;
  onStartTender: (contract: TenderContract) => void;
  onClose: () => void;
}

export const TenderModal: React.FC<TenderModalProps> = ({
  state,
  onStartTender,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-50 bg-[#15122B]/80 backdrop-blur-sm flex items-center justify-center p-3">
      <div className="w-full max-w-[390px] max-h-[84dvh] rounded-[24px] border-[3px] border-[#1E1B3A] bg-[#FAF6EC] shadow-[0_12px_36px_rgba(0,0,0,0.45)] flex flex-col overflow-hidden animate-pop-in">
        <div className="bg-[#1E1B3A] text-white px-4 py-3 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-[#FFD43B]" />
            <div>
              <h2 className="font-display font-extrabold text-lg leading-tight">সরকারি টেন্ডার</h2>
              <p className="text-[10.5px] text-indigo-200 tabular-nums">
                জিতেছেন {toBn(state.tendersWon)}টি · সেরা স্কোর {toBn(state.bestTenderScore)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3 space-y-2.5 overflow-y-auto kamla-scroll flex-1">
          <div className="rounded-xl bg-amber-50 border border-amber-300 px-3 py-2 text-xs text-amber-950 leading-snug">
            <Trophy className="w-3.5 h-3.5 inline mr-1 text-amber-600" />
            জামানত দিয়ে টেন্ডার চ্যালেঞ্জ খেলুন! ২★ বা ৩★ পেলে মোটা লাভের সরকারি বিল পাবেন, ০★ পেলে জামানত কাটা যাবে।
          </div>

          {TENDER_CONTRACTS.map((c) => {
            const locked = state.level < c.minLevel;
            const cantAfford = state.money < c.entryFee;
            const disabled = locked || cantAfford;

            return (
              <div
                key={c.id}
                className="game-card bg-white p-3 flex items-center gap-2.5"
              >
                <div className="w-11 h-11 rounded-2xl bg-[#FAF6EC] border-2 border-[#1E1B3A] flex items-center justify-center text-2xl shrink-0">
                  {c.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-display font-extrabold text-[14.5px] text-[#1E1B3A] leading-tight">
                    {c.title}
                  </h3>
                  <p className="text-[10.5px] text-slate-600 leading-snug">{c.description}</p>
                  <div className="mt-1 flex flex-wrap gap-1 text-[10px] font-extrabold tabular-nums">
                    <span className="px-1.5 py-0.5 rounded bg-rose-50 border border-rose-300 text-rose-800">
                      জামানত {formatTaka(c.entryFee)}
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-emerald-100 border border-emerald-500 text-emerald-900">
                      পুরস্কার {formatTaka(c.maxReward)}
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-sky-50 border border-sky-300 text-sky-900">
                      📍 {DISTRICT_MAP[c.districtId].name}
                    </span>
                  </div>
                  {locked && (
                    <p className="mt-1 text-[10px] font-bold text-rose-700 flex items-center gap-1">
                      <Lock className="w-3 h-3" /> লেভেল {toBn(c.minLevel)} লাগবে
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onStartTender(c)}
                  className={`game-btn-press px-3 py-2 rounded-xl border-2 border-[#1E1B3A] text-xs font-extrabold inline-flex items-center gap-1 shrink-0 shadow-[0_2px_0_#1E1B3A] ${
                    disabled
                      ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                      : 'bg-[#EC1D7B] hover:bg-pink-600 text-white cursor-pointer'
                  }`}
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  খেলুন
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
