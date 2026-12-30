import React, { useEffect, useState } from 'react';
import { X, Crown, HeartHandshake } from 'lucide-react';
import type { DistrictId, GameState } from '../game/types';
import { BUSINESSES, DISTRICTS } from '../game/data';
import { fetchDistrictHonors, type DistrictHonorEntryDoc } from '../firebase';
import { formatTaka, toBn } from '../game/bn';

interface DistrictKingModalProps {
  state: GameState;
  currentUid: string | null;
  onDonateDistrict: (districtId: DistrictId) => void;
  onClose: () => void;
}

export const DistrictKingModal: React.FC<DistrictKingModalProps> = ({
  state,
  currentUid,
  onDonateDistrict,
  onClose,
}) => {
  const [honors, setHonors] = useState<Partial<Record<DistrictId, DistrictHonorEntryDoc | null>>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      const results: Partial<Record<DistrictId, DistrictHonorEntryDoc | null>> = {};
      await Promise.all(
        DISTRICTS.map(async (d) => {
          try {
            const rows = await fetchDistrictHonors(d.id, 1);
            results[d.id] = rows[0] || null;
          } catch {
            results[d.id] = null;
          }
        })
      );
      if (active) {
        setHonors(results);
        setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="fixed inset-0 z-50 bg-[#15122B]/80 backdrop-blur-sm flex items-center justify-center p-3">
      <div className="w-full max-w-[390px] max-h-[84dvh] rounded-[24px] border-[3px] border-[#1E1B3A] bg-[#FAF6EC] shadow-[0_12px_36px_rgba(0,0,0,0.45)] flex flex-col overflow-hidden animate-pop-in">
        <div className="bg-[#1E1B3A] text-white px-4 py-3 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <Crown className="w-5 h-5 text-[#FFD43B]" />
            <div>
              <h2 className="font-display font-extrabold text-lg leading-tight">এলাকার রাজা</h2>
              <p className="text-[10.5px] text-indigo-200">
                ব্যবসা ও দানে প্রতিটি এলাকার মুকুট জিতুন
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

        <div className="p-3 space-y-2 overflow-y-auto kamla-scroll flex-1">
          {loading && (
            <p className="text-center text-xs font-bold text-slate-500 py-2">
              এলাকার তথ্য লোড হচ্ছে...
            </p>
          )}

          {DISTRICTS.map((d) => {
            const localBizCount = BUSINESSES.filter(
              (b) => b.districtHint === d.id && (state.businesses[b.id] || 0) > 0
            ).length;
            const localDonated = state.donationsByDistrict[d.id] || 0;
            const localScore = localDonated + localBizCount * 15000;
            const remoteKing = honors[d.id];
            const isLocalLeading = localScore > 0 && (!remoteKing || localScore >= remoteKing.score);
            const kingName = isLocalLeading
              ? state.playerName
              : remoteKing
                ? remoteKing.displayName
                : null;
            const kingScore = isLocalLeading ? localScore : remoteKing?.score || 0;
            const isYou = isLocalLeading || (remoteKing && currentUid && remoteKing.uid === currentUid);

            return (
              <div
                key={d.id}
                className={`rounded-2xl border-2 p-2.5 flex items-center gap-2.5 ${
                  isYou
                    ? 'bg-amber-50 border-[#1E1B3A] shadow-[0_2px_0_#1E1B3A]'
                    : 'bg-white border-[#1E1B3A]/20'
                }`}
              >
                <div className="w-10 h-10 rounded-xl bg-[#FAF6EC] border-2 border-[#1E1B3A] flex items-center justify-center text-xl shrink-0">
                  {d.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <h3 className="font-display font-extrabold text-sm text-[#1E1B3A] leading-tight">
                      {d.name}
                    </h3>
                    {isYou && (
                      <span className="px-1.5 py-0.5 rounded bg-[#FFD43B] border border-[#1E1B3A] text-[9px] font-extrabold text-[#1E1B3A]">
                        👑 আপনি রাজা
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] font-semibold text-slate-700 truncate tabular-nums">
                    {kingName
                      ? `👑 ${kingName} · পয়েন্ট ${toBn(kingScore)}`
                      : 'এখনো কোনো রাজা নেই — প্রথম হন!'}
                  </p>
                  <p className="text-[10px] text-slate-500 tabular-nums">
                    আপনার: ব্যবসা {toBn(localBizCount)} · দান {formatTaka(localDonated)}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onDonateDistrict(d.id)}
                  className="game-btn-press px-2.5 py-1.5 rounded-xl border-2 border-[#1E1B3A] bg-amber-100 hover:bg-amber-200 text-[#1E1B3A] text-[10.5px] font-extrabold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  <HeartHandshake className="w-3.5 h-3.5 text-[#EC1D7B]" />
                  দান
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
