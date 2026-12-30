import React from 'react';
import { X, ArrowUp, Sparkles, Star, Award } from 'lucide-react';
import type { GameState } from '../game/types';
import {
  BADGE_META,
  getBadgeTierForLevel,
  getLevelUpReward,
  getNextBadgeMilestone,
} from '../game/data';
import { formatTaka, starsNeededForLevel, toBn, xpNeededForLevel } from '../game/bn';

interface ProfileLevelModalProps {
  state: GameState;
  onClose: () => void;
}

export const ProfileLevelModal: React.FC<ProfileLevelModalProps> = ({ state, onClose }) => {
  const tier = getBadgeTierForLevel(state.level);
  const badge = BADGE_META[tier];
  const nextMilestone = getNextBadgeMilestone(state.level);
  const xpNeed = xpNeededForLevel(state.level);
  const starNeed = starsNeededForLevel(state.level);
  const nextReward = getLevelUpReward(state.level + 1);
  const xpPct = Math.min(100, Math.round((state.xp / Math.max(1, xpNeed)) * 100));
  const starPct = Math.min(100, Math.round((state.totalStars / Math.max(1, starNeed)) * 100));

  return (
    <div className="fixed inset-0 z-50 bg-[#15122B]/80 backdrop-blur-sm flex items-center justify-center p-3">
      <div className="w-full max-w-[390px] max-h-[86dvh] rounded-[24px] border-[3px] border-[#1E1B3A] bg-[#FAF6EC] shadow-[0_12px_36px_rgba(0,0,0,0.45)] flex flex-col overflow-hidden animate-pop-in">
        {/* Hot-pink top ribbon accent */}
        <div className="h-2 bg-[#EC1D7B]" />
        <div className="relative flex-1 overflow-y-auto kamla-scroll p-4 space-y-3.5">
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white border-2 border-[#1E1B3A]/20 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4 text-[#1E1B3A]" />
          </button>

          {/* Starburst Header */}
          <div className="text-center pt-1">
            <div className="relative inline-flex items-center justify-center w-20 h-20">
              <div
                className="w-20 h-20 bg-[#DDD6FE] border-[2.5px] border-[#1E1B3A] flex items-center justify-center shadow-[0_3px_0_#1E1B3A]"
                style={{
                  clipPath:
                    'polygon(50% 0%,63% 14%,82% 8%,81% 27%,99% 36%,88% 52%,96% 70%,78% 76%,76% 95%,58% 87%,44% 100%,35% 83%,16% 88%,18% 69%,2% 58%,13% 43%,6% 24%,25% 21%,31% 3%,45% 12%)',
                }}
              >
                <div className="w-9 h-9 rounded-lg bg-[#94A3B8] border-2 border-[#1E1B3A] flex items-center justify-center text-white">
                  <ArrowUp className="w-5 h-5 stroke-[3]" />
                </div>
              </div>
            </div>
            <h2 className="font-display font-extrabold text-2xl text-[#1E1B3A] mt-1">
              আমার লেভেল
            </h2>
            <div className="mt-2 inline-flex items-center px-5 py-1 rounded-full bg-slate-200 border-[2.5px] border-[#1E1B3A] shadow-[0_2px_0_#1E1B3A]">
              <span className="font-display font-extrabold text-lg text-[#1E1B3A] tabular-nums">
                লেভেল {toBn(state.level)}
              </span>
            </div>
            <p className="mt-1.5 text-sm font-extrabold text-[#1E1B3A]">
              {badge.icon} {badge.label}
            </p>
          </div>

          {/* XP Progress */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs font-extrabold tabular-nums">
              <span className="flex items-center gap-1 text-[#1E1B3A]">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" /> অভিজ্ঞতা
              </span>
              <span className="text-[#1E1B3A]">
                {toBn(state.xp)} / {toBn(xpNeed)}
              </span>
            </div>
            <div className="h-3 rounded-full bg-white border-2 border-[#1E1B3A] overflow-hidden p-[1px]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#7C3AED] to-[#A855F7] transition-[width] duration-300"
                style={{ width: `${Math.max(4, xpPct)}%` }}
              />
            </div>
          </div>

          {/* Next Level Star Requirement Card */}
          <div className="rounded-2xl border-[2.5px] border-[#1E1B3A] bg-white p-3 space-y-2 shadow-[0_2px_0_#1E1B3A]">
            <p className="text-sm font-display font-extrabold text-[#1E1B3A] tabular-nums">
              🎯 লেভেল {toBn(state.level + 1)}-এর শর্ত
            </p>
            <div className="flex items-center justify-between text-xs font-bold tabular-nums">
              <span className="flex items-center gap-1 text-slate-700">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                মোট {toBn(starNeed)}টি তারা সংগ্রহ করুন
              </span>
              <span className="text-[#1E1B3A] font-extrabold">
                {toBn(Math.min(state.totalStars, starNeed))} / {toBn(starNeed)}
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-slate-100 border border-[#1E1B3A] overflow-hidden">
              <div
                className="h-full bg-[#FFD43B] transition-[width] duration-300"
                style={{ width: `${starPct}%` }}
              />
            </div>
          </div>

          {/* Level-Up Reward Preview */}
          <div className="space-y-2">
            <div className="rounded-xl border-2 border-[#1E1B3A] bg-white px-3 py-2 text-xs font-bold text-[#1E1B3A] flex items-center gap-2 tabular-nums">
              <span className="w-6 h-6 rounded-md bg-sky-100 border border-sky-400 flex items-center justify-center shrink-0">
                ⬆️
              </span>
              <span>
                লেভেল {toBn(state.level + 1)}-এ পাবেন{' '}
                <strong className="text-emerald-700">{formatTaka(nextReward.taka)}</strong> আর ⚡ +
                {toBn(nextReward.energy)}
              </span>
            </div>

            {nextMilestone && (
              <div className="rounded-xl border-2 border-[#1E1B3A] bg-white px-3 py-2 text-xs font-bold text-[#1E1B3A] flex items-center gap-2 tabular-nums">
                <Award className="w-5 h-5 text-amber-500 shrink-0" />
                <span>
                  লেভেল {toBn(nextMilestone.level)}-এ “{nextMilestone.label}” ব্যাজ,{' '}
                  <strong className="text-emerald-700">{formatTaka(nextMilestone.bonusTaka)}</strong> আর
                  ⚡ +{toBn(nextMilestone.bonusEnergy)}
                </span>
              </div>
            )}
          </div>

          {/* How XP grows */}
          <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-3 space-y-1.5">
            <h3 className="font-display font-extrabold text-sm text-[#1E1B3A]">কীভাবে বাড়ে?</h3>
            <ul className="text-xs text-slate-700 space-y-1 list-disc pl-4 leading-snug">
              <li>
                প্রতিটি কাজ শেষ করলে — <strong>নিজে খেলে ভালো করলে বেশি</strong>
              </li>
              <li>আজকের কাজ, ৩২টি অর্জন আর প্রমোশনে</li>
              <li>বন্ধুর চ্যালেঞ্জে জিতলে ও সরকারি টেন্ডারে</li>
              <li>লেভেল ৩ থেকে প্রতি ধাপে অভিজ্ঞতা ও তারা পূরণ করতে হয়</li>
            </ul>
          </div>

          <p className="text-[11px] text-slate-500 text-center leading-snug">
            অনেক চেষ্টা, শ্রম আর দক্ষতা দিয়েই টাকা ছাড়া সম্পূর্ণ ফ্রি-তে ঢাকার বস হওয়া যায়!
          </p>
        </div>
      </div>
    </div>
  );
};
