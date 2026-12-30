import React from 'react';
import { X, Check, Share2, Gift } from 'lucide-react';
import type { AchievementDef, GameState } from '../game/types';
import { ACHIEVEMENTS } from '../game/data';
import { formatTaka, toBn } from '../game/bn';

interface AchievementsModalProps {
  state: GameState;
  onClaimReward: (ach: AchievementDef) => void;
  onShareAchievement: (ach: AchievementDef) => void;
  onClose: () => void;
}

export const AchievementsModal: React.FC<AchievementsModalProps> = ({
  state,
  onClaimReward,
  onShareAchievement,
  onClose,
}) => {
  const unlockedCount = ACHIEVEMENTS.filter((a) => a.check(state)).length;

  return (
    <div className="fixed inset-0 z-50 bg-[#15122B]/80 backdrop-blur-sm flex items-center justify-center p-3">
      <div className="w-full max-w-[400px] max-h-[86dvh] rounded-[24px] border-[3px] border-[#1E1B3A] bg-[#FAF6EC] shadow-[0_12px_36px_rgba(0,0,0,0.45)] flex flex-col overflow-hidden animate-pop-in">
        <div className="relative px-4 pt-4 pb-3 text-center bg-[#FAF6EC] border-b border-[#1E1B3A]/10 shrink-0">
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white border-2 border-[#1E1B3A]/20 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4 text-[#1E1B3A]" />
          </button>

          <div
            className="mx-auto w-20 h-20 bg-[#FFD43B] border-[2.5px] border-[#1E1B3A] flex items-center justify-center shadow-[0_3px_0_#1E1B3A]"
            style={{
              clipPath:
                'polygon(50% 0%,63% 14%,82% 8%,81% 27%,99% 36%,88% 52%,96% 70%,78% 76%,76% 95%,58% 87%,44% 100%,35% 83%,16% 88%,18% 69%,2% 58%,13% 43%,6% 24%,25% 21%,31% 3%,45% 12%)',
            }}
          >
            <span className="text-3xl leading-none">🏆</span>
          </div>
          <h2 className="font-display font-extrabold text-2xl text-[#1E1B3A] mt-1">অর্জনসমূহ</h2>
          <p className="text-xs font-extrabold text-slate-700 tabular-nums">
            {toBn(unlockedCount)}/{toBn(ACHIEVEMENTS.length)} আনলক হয়েছে
          </p>
        </div>

        <div className="p-3 overflow-y-auto kamla-scroll flex-1">
          <div className="grid grid-cols-2 gap-2.5">
            {ACHIEVEMENTS.map((ach) => {
              const unlocked = ach.check(state);
              const claimed = state.claimedAchievements.includes(ach.id);
              const canClaim = unlocked && !claimed;

              return (
                <div
                  key={ach.id}
                  className={`rounded-2xl border-[2.5px] p-2.5 flex flex-col items-center text-center transition-colors ${
                    unlocked
                      ? 'bg-white border-[#1E1B3A] shadow-[0_3px_0_#1E1B3A]'
                      : 'bg-slate-100/90 border-slate-300 opacity-75'
                  }`}
                >
                  <span className={`text-3xl leading-none ${unlocked ? '' : 'grayscale opacity-70'}`}>
                    {ach.icon}
                  </span>
                  <h3 className="font-display font-extrabold text-[14px] text-[#1E1B3A] leading-tight mt-1.5">
                    {ach.title}
                  </h3>
                  <p className="text-[10.5px] text-slate-600 leading-snug mt-0.5 flex-1">
                    {ach.description}
                  </p>

                  {/* Status / Claim Pill */}
                  <div className="mt-2 w-full space-y-1.5">
                    {canClaim ? (
                      <button
                        type="button"
                        onClick={() => onClaimReward(ach)}
                        className="game-btn-press w-full py-1.5 rounded-full bg-[#FFD43B] hover:bg-amber-300 border-2 border-[#1E1B3A] text-[10.5px] font-extrabold text-[#1E1B3A] inline-flex items-center justify-center gap-1 cursor-pointer tabular-nums"
                      >
                        <Gift className="w-3 h-3 text-[#EC1D7B]" />
                        নিন {formatTaka(ach.rewardTaka)}
                      </button>
                    ) : unlocked && claimed ? (
                      <div className="inline-flex items-center justify-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 border border-emerald-600 text-[10px] font-extrabold text-emerald-800">
                        <Check className="w-3 h-3" /> পেয়েছেন
                      </div>
                    ) : (
                      <div className="inline-flex items-center justify-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-200 text-[10px] font-bold text-slate-600">
                        বাকি আছে
                      </div>
                    )}

                    <p className="text-[10.5px] font-bold text-slate-700 tabular-nums">
                      🎁 {formatTaka(ach.rewardTaka)}
                    </p>

                    {unlocked && (
                      <button
                        type="button"
                        onClick={() => onShareAchievement(ach)}
                        className="game-btn-press w-full py-1 rounded-xl border-2 border-dashed border-[#1E1B3A] bg-amber-50 hover:bg-amber-100 text-[10.5px] font-extrabold text-[#1E1B3A] inline-flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Share2 className="w-3 h-3 text-[#EC1D7B]" />
                        শেয়ার
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
