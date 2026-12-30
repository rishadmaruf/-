import React, { useEffect, useState } from 'react';
import { X, Trophy, Crown, Calendar } from 'lucide-react';
import { fetchLeaderboard, type PublicProfileDoc } from '../firebase';
import type { GameState } from '../game/types';
import { getBadgeTierForLevel, getPlayerPoints, getRankForLevel, BADGE_META } from '../game/data';
import { toBn } from '../game/bn';

export type LeaderboardTab = 'points' | 'boss' | 'level' | 'weekly';

interface LeaderboardModalProps {
  state: GameState;
  currentUid: string | null;
  initialTab?: LeaderboardTab;
  onClose: () => void;
}

export const LeaderboardModal: React.FC<LeaderboardModalProps> = ({
  state,
  currentUid,
  initialTab = 'points',
  onClose,
}) => {
  const [tab, setTab] = useState<LeaderboardTab>(initialTab);
  const [rows, setRows] = useState<PublicProfileDoc[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const field = tab === 'weekly' ? 'weeklyPoints' : tab === 'level' ? 'level' : 'points';
    fetchLeaderboard(field, 20)
      .then((list) => {
        if (!active) return;
        setRows(list);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setRows([]);
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [tab]);

  const selfPoints = getPlayerPoints(state);
  const selfProfile: PublicProfileDoc = {
    uid: currentUid || '__local__',
    displayName: state.playerName,
    level: state.level,
    rankTitle: getRankForLevel(state.level).title,
    points: selfPoints,
    weeklyPoints: state.weeklyPoints || Math.round(selfPoints * 0.3),
    bestScore: state.bestScore,
    gamesPlayed: state.totalJobsDone,
    district: state.district,
    badgeTier: getBadgeTierForLevel(state.level),
    totalDonated: state.totalDonated,
    businessesCount: Object.values(state.businesses).filter((l) => l > 0).length,
    bossReachedDay: state.bossReachedDay,
  };

  let displayRows = [...rows];
  if (!displayRows.some((r) => r.uid === selfProfile.uid)) {
    displayRows.push(selfProfile);
  }
  if (tab === 'boss') {
    displayRows = displayRows
      .filter((r) => r.level >= 30 || (r.bossReachedDay && r.bossReachedDay >= 1))
      .sort((a, b) => (a.bossReachedDay || 9999) - (b.bossReachedDay || 9999));
  } else if (tab === 'weekly') {
    displayRows.sort((a, b) => b.weeklyPoints - a.weeklyPoints);
  } else if (tab === 'level') {
    displayRows.sort((a, b) => b.level - a.level);
  } else {
    displayRows.sort((a, b) => b.points - a.points);
  }
  displayRows = displayRows.slice(0, 10);

  return (
    <div className="fixed inset-0 z-50 bg-[#15122B]/85 backdrop-blur-sm flex items-center justify-center p-3">
      <div className="w-full max-w-[400px] max-h-[86dvh] rounded-[24px] border-[3px] border-[#1E1B3A] bg-[#FAF6EC] shadow-[0_14px_40px_rgba(0,0,0,0.5)] flex flex-col overflow-hidden animate-pop-in">
        <div className="bg-[#1E1B3A] text-white px-4 py-3 flex items-center justify-between shrink-0 border-b-2 border-[#FFD43B]">
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-[#FFD43B]" />
            <h2 className="font-display font-extrabold text-xl">
              {tab === 'boss' ? 'হল অফ ফেম' : tab === 'weekly' ? 'সাপ্তাহিক লিগ' : 'সেরা ১০ কামলা'}
            </h2>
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
          {/* 4 Tabs */}
          <div className="grid grid-cols-4 bg-[#1E1B3A] p-1 rounded-xl gap-0.5">
            {(
              [
                ['points', 'পয়েন্ট'],
                ['boss', 'ঢাকার বস'],
                ['level', 'লেভেল'],
                ['weekly', 'সাপ্তাহিক'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`py-1.5 rounded-lg text-[11px] font-bold cursor-pointer whitespace-nowrap ${
                  tab === id ? 'bg-[#FFD43B] text-[#1E1B3A]' : 'text-indigo-100'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Score Formula Strip */}
          <div className="rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-[10.5px] font-bold text-indigo-950 text-center">
            {tab === 'boss'
              ? '👑 সবচেয়ে কম দিনে “ঢাকার বস” (লেভেল ৩০) হওয়া কিংবদন্তিরা'
              : tab === 'weekly'
                ? '🔥 এই সপ্তাহের সবচেয়ে পরিশ্রমী ও সক্রিয় কামলারা'
                : 'পয়েন্ট = মোট আয় + ক্যারিয়ারের ধাপ + দক্ষতা + তারা + ব্যবসা + দান'}
          </div>

          {loading ? (
            <p className="text-center text-xs font-bold text-slate-500 py-8">তালিকা লোড হচ্ছে...</p>
          ) : displayRows.length === 0 ? (
            <div className="rounded-2xl border-2 border-dashed border-slate-300 bg-white p-6 text-center space-y-1">
              <Crown className="w-8 h-8 mx-auto text-amber-400" />
              <p className="text-sm font-display font-extrabold text-[#1E1B3A]">
                এখনো কেউ “ঢাকার বস” হয়নি!
              </p>
              <p className="text-xs text-slate-500">লেভেল ৩০ ছুঁয়ে প্রথম কিংবদন্তি হন আপনিই।</p>
            </div>
          ) : (
            <div className="space-y-2">
              {displayRows.map((p, idx) => {
                const isYou = p.uid === selfProfile.uid;
                const badge = BADGE_META[p.badgeTier || getBadgeTierForLevel(p.level)];
                const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : toBn(idx + 1);

                return (
                  <div
                    key={p.uid}
                    className={`rounded-2xl border-2 p-2.5 flex items-center gap-2.5 ${
                      isYou
                        ? 'bg-[#FEF3C7] border-[#1E1B3A] shadow-[0_2px_0_#1E1B3A]'
                        : 'bg-white border-[#1E1B3A]/20'
                    }`}
                  >
                    <div className="w-9 h-9 rounded-full bg-[#1E1B3A] text-[#FFD43B] font-display font-extrabold text-base flex items-center justify-center shrink-0 tabular-nums">
                      {medal}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <h3 className="font-display font-extrabold text-sm text-[#1E1B3A] truncate">
                          {p.displayName} {isYou && '(আপনি)'}
                        </h3>
                        <span className="text-xs">{badge.icon}</span>
                      </div>
                      <p className="text-[10.5px] text-slate-600 tabular-nums">
                        {p.rankTitle} · লেভেল {toBn(p.level)}
                      </p>
                    </div>
                    <div className="text-right shrink-0 tabular-nums">
                      {tab === 'boss' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-100 border border-amber-400 text-xs font-extrabold text-amber-900">
                          <Calendar className="w-3 h-3" />
                          দিন {toBn(p.bossReachedDay || '—')}
                        </span>
                      ) : tab === 'level' ? (
                        <span className="font-display font-extrabold text-base text-[#1E1B3A]">
                          লে. {toBn(p.level)}
                        </span>
                      ) : (
                        <span className="font-display font-extrabold text-sm text-emerald-700">
                          {toBn(tab === 'weekly' ? p.weeklyPoints : p.points)}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
