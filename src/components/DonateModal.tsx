import React, { useState } from 'react';
import { X, HeartHandshake } from 'lucide-react';
import type { DistrictId, DonationTier, GameState } from '../game/types';
import { DISTRICTS, DONATION_TIERS, getMaxLoanLimit } from '../game/data';
import { formatTaka, toBn } from '../game/bn';

interface DonateModalProps {
  state: GameState;
  initialDistrict?: DistrictId;
  onDonate: (districtId: DistrictId, tier: DonationTier) => void;
  onClose: () => void;
}

export const DonateModal: React.FC<DonateModalProps> = ({
  state,
  initialDistrict,
  onDonate,
  onClose,
}) => {
  const [districtId, setDistrictId] = useState<DistrictId>(initialDistrict || state.district);
  const currentDonated = state.donationsByDistrict[districtId] || 0;
  const maxLoan = getMaxLoanLimit(state);

  return (
    <div className="fixed inset-0 z-50 bg-[#15122B]/80 backdrop-blur-sm flex items-center justify-center p-3">
      <div className="w-full max-w-[390px] max-h-[84dvh] rounded-[24px] border-[3px] border-[#1E1B3A] bg-[#FAF6EC] shadow-[0_12px_36px_rgba(0,0,0,0.45)] flex flex-col overflow-hidden animate-pop-in">
        <div className="bg-gradient-to-r from-[#D97706] to-[#F59E0B] text-[#1E1B3A] px-4 py-3 flex items-center justify-between border-b-[2.5px] border-[#1E1B3A] shrink-0">
          <div className="flex items-center gap-2">
            <HeartHandshake className="w-5 h-5" />
            <div>
              <h2 className="font-display font-extrabold text-lg leading-tight">দান করুন</h2>
              <p className="text-[10.5px] font-bold tabular-nums">
                মোট দান: {formatTaka(state.totalDonated)} · লোন সীমা: {formatTaka(maxLoan)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="w-8 h-8 rounded-full bg-white/70 hover:bg-white flex items-center justify-center cursor-pointer border border-[#1E1B3A]/20"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3.5 space-y-3 overflow-y-auto kamla-scroll flex-1">
          {/* District picker */}
          <div className="space-y-1.5">
            <label className="text-xs font-extrabold text-[#1E1B3A]">কোন এলাকায় দান করবেন?</label>
            <div className="flex flex-wrap gap-1.5">
              {DISTRICTS.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setDistrictId(d.id)}
                  className={`px-2 py-1 rounded-lg border text-[11px] font-bold cursor-pointer ${
                    districtId === d.id
                      ? 'bg-[#1E1B3A] text-[#FFD43B] border-[#1E1B3A]'
                      : 'bg-white text-slate-700 border-slate-300'
                  }`}
                >
                  {d.icon} {d.name}
                </button>
              ))}
            </div>
            <p className="text-[11px] font-bold text-amber-900 tabular-nums">
              এই এলাকায় আপনার দান: {formatTaka(currentDonated)}
              {currentDonated >= 1000 && ' · 🫶 দানবীর খেতাব চালু!'}
            </p>
          </div>

          {/* Tiers */}
          <div className="space-y-2">
            {DONATION_TIERS.map((tier) => {
              const cantAfford = state.money < tier.amount;
              return (
                <div key={tier.id} className="game-card bg-white p-3 flex items-center gap-2.5">
                  <div className="w-11 h-11 rounded-2xl bg-amber-50 border-2 border-[#1E1B3A] flex items-center justify-center text-2xl shrink-0">
                    {tier.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-display font-extrabold text-[14.5px] text-[#1E1B3A] leading-tight">
                      {tier.label}
                    </h3>
                    <p className="text-[10.5px] text-slate-600">{tier.note}</p>
                    <p className="text-[10.5px] font-bold text-emerald-700 tabular-nums mt-0.5">
                      মন +{toBn(tier.moodGain)} · অভিজ্ঞতা +{toBn(tier.xpGain)}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={cantAfford}
                    onClick={() => onDonate(districtId, tier)}
                    className={`game-btn-press px-3 py-2 rounded-xl border-2 border-[#1E1B3A] text-xs font-extrabold tabular-nums shrink-0 shadow-[0_2px_0_#1E1B3A] ${
                      cantAfford
                        ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                        : 'bg-[#FFD43B] hover:bg-amber-300 text-[#1E1B3A] cursor-pointer'
                    }`}
                  >
                    {formatTaka(tier.amount)}
                  </button>
                </div>
              );
            })}
          </div>

          <p className="text-[11px] text-slate-600 text-center leading-snug bg-white/75 rounded-xl border border-dashed border-slate-300 p-2">
            💡 দান করলে ঢাকার মানচিত্রে আপনার এলাকার পাশে “🫶 দানবীর” সম্মান দেখাবে এবং মতিঝিল ব্যাংকে বড় লোন খুলে যাবে!
          </p>
        </div>
      </div>
    </div>
  );
};
