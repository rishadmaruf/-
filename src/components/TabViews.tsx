import React, { useEffect, useState } from 'react';
import {
  ACHIEVEMENTS,
  BUSINESSES,
  DISTRICTS,
  DISTRICT_MAP,
  HOMES,
  JOBS,
  MARKET_ITEMS,
  MEDICAL_ITEMS,
  OFFICES,
  OUTFITS,
  RANK_STEPS,
  VEHICLES,
  BADGE_META,
  getBadgeTierForLevel,
  getMaxLoanLimit,
  getPlayerPoints,
  getRankForLevel,
} from '../game/data';
import type {
  AudioSettings,
  BusinessDef,
  DistrictId,
  GameState,
  HomeDef,
  JobDef,
  MarketItem,
  MedicalItem,
  OfficeDef,
  OutfitDef,
  VehicleDef,
  WeatherType,
} from '../game/types';
import { formatTaka, isJobOpenNow, starsNeededForLevel, toBn, xpNeededForLevel } from '../game/bn';
import {
  Check,
  Clock,
  Gamepad2,
  Lock,
  Play,
  Star,
  Volume2,
  VolumeX,
  Zap,
  RotateCcw,
  MapPin,
  Package,
  Briefcase,
  ArrowUpCircle,
  Crown,
  FileText,
  Pencil,
  LogOut,
  LogIn,
  Smartphone,
  MessageCircle,
  HeartHandshake,
  Trophy,
  BookOpen,
  HelpCircle,
  Landmark,
  Flame,
  Award,
  Sparkles,
  Check as CheckIcon,
} from 'lucide-react';

export type MarketSubTab = 'food' | 'fun' | 'gear' | 'home_rides' | 'course';
export type BusinessSubTab = 'owned' | 'new' | 'bank';

/* =========================================================
 * JOBS TAB ("কাজ") — License Locks, Outdoor/Injury Tags & Other Areas
 * ========================================================= */
export const JobsTab: React.FC<{
  state: GameState;
  onPlayJob: (job: JobDef) => void;
  onSkipJob: (job: JobDef) => void;
  onWaitUntilOpen: (targetHour: number) => void;
  onClaimDaily: () => void;
  onOpenMarketGear: () => void;
  onGoToTravel: () => void;
}> = ({
  state,
  onPlayJob,
  onSkipJob,
  onWaitUntilOpen,
  onClaimDaily,
  onOpenMarketGear,
  onGoToTravel,
}) => {
  const district = DISTRICT_MAP[state.district];
  const jobsHere = JOBS.filter((j) => j.districtId === state.district);
  const allDailyDone = state.daily.worked && state.daily.threeStar && state.daily.rested;

  const equippedOutfit = OUTFITS.find((o) => o.id === state.equippedOutfit) || OUTFITS[0];
  const bonusMult =
    1 +
    (state.ownedGear.includes('powerbank') ? 0.1 : 0) +
    (state.ownedGear.includes('laptop') ? 0.2 : 0) +
    equippedOutfit.payBonusPct / 100 +
    Math.min(0.35, state.skill * 0.005);

  const otherDistricts = DISTRICTS.filter((d) => d.id !== state.district).map((d) => ({
    ...d,
    count: JOBS.filter((j) => j.districtId === d.id).length,
  }));

  return (
    <div className="p-3 space-y-3 pb-6">
      {/* Daily Quest Card ("আজকের কাজ") */}
      <div className="game-card bg-[#EEF7F2] p-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="text-xl">📋</span>
          <div className="min-w-0">
            <p className="font-display font-extrabold text-[15px] text-[#1E1B3A] leading-tight">
              আজকের কাজ
            </p>
            <div className="flex items-center gap-1.5 mt-1">
              <span
                title="একটি কাজ করুন"
                className={`w-7 h-7 rounded-lg border-2 flex items-center justify-center text-sm ${
                  state.daily.worked
                    ? 'bg-emerald-100 border-emerald-600'
                    : 'bg-white border-slate-300 opacity-60'
                }`}
              >
                💼
              </span>
              <span
                title="একটি ৩★ স্কোর করুন"
                className={`w-7 h-7 rounded-lg border-2 flex items-center justify-center text-sm ${
                  state.daily.threeStar
                    ? 'bg-amber-100 border-amber-500'
                    : 'bg-white border-slate-300 opacity-60'
                }`}
              >
                ⭐
              </span>
              <span
                title="বাসায় ঘুমান"
                className={`w-7 h-7 rounded-lg border-2 flex items-center justify-center text-sm ${
                  state.daily.rested
                    ? 'bg-sky-100 border-sky-500'
                    : 'bg-white border-slate-300 opacity-60'
                }`}
              >
                😴
              </span>
            </div>
          </div>
        </div>

        <div className="text-right shrink-0">
          {allDailyDone && !state.daily.claimedBonus ? (
            <button
              type="button"
              onClick={onClaimDaily}
              className="game-btn-press px-3 py-1.5 rounded-xl bg-[#FFD43B] border-2 border-[#1E1B3A] text-xs font-extrabold text-[#1E1B3A] shadow-[0_2px_0_#1E1B3A] cursor-pointer"
            >
              🎁 +৳২৫০ নিন
            </button>
          ) : (
            <>
              <p className="text-xs font-bold text-[#1E1B3A] flex items-center justify-end gap-1">
                {allDailyDone ? (
                  <span className="text-emerald-700">✅ সব শেষ</span>
                ) : (
                  <span className="text-slate-600">চলমান</span>
                )}
              </p>
              <p className="text-[11px] font-bold text-orange-600 tabular-nums mt-0.5">
                🔥 টানা {toBn(state.streak)} দিন
              </p>
            </>
          )}
        </div>
      </div>

      {/* Section Header */}
      <div>
        <div className="flex items-center gap-2">
          <span className="text-lg">💼</span>
          <h2 className="font-display font-extrabold text-xl text-[#1E1B3A] whitespace-nowrap">
            {district.name}-এর কাজ
          </h2>
          <div className="rainbow-divider flex-1 ml-1" />
        </div>
        <p className="text-[12px] text-slate-600 mt-0.5">
          🎮 প্রতিটা কাজ একটা ছোট খেলা — যত ভালো খেলবেন, তত বেশি আয়!
        </p>
      </div>

      {/* Job Cards */}
      <div className="space-y-3">
        {jobsHere.map((job) => {
          const open = isJobOpenNow(job.startHour, job.endHour, state.minuteOfDay);
          const missingGear = Boolean(job.requiresGear && !state.ownedGear.includes(job.requiresGear));
          const gearItem = missingGear
            ? MARKET_ITEMS.find((i) => i.id === job.requiresGear)
            : undefined;
          const lowEnergy = state.energy < job.energyCost;
          const lowHunger = state.hunger < 8;
          const bestStars = state.jobStars[job.id] || 0;
          const minShow = Math.round(job.payMin * bonusMult);
          const maxShow = Math.round(job.payMax * bonusMult);
          const playable = open && !missingGear && !lowEnergy && !lowHunger;

          return (
            <div
              key={job.id}
              className={`game-card p-3 transition-opacity ${
                open && !missingGear ? 'bg-[#FAF6EC]' : 'bg-[#F2EFE7]'
              }`}
            >
              <div className="flex items-start gap-2.5">
                {/* Icon Box */}
                <div className="w-12 h-12 rounded-2xl bg-white border-2 border-[#1E1B3A] flex flex-col items-center justify-center shrink-0 shadow-[0_2px_0_#1E1B3A]">
                  <span className="text-2xl leading-none">{job.icon}</span>
                  {bestStars > 0 && (
                    <span className="text-[9px] font-bold text-amber-600 leading-none mt-0.5">
                      {'★'.repeat(bestStars)}
                    </span>
                  )}
                </div>

                {/* Middle Info */}
                <div className="flex-1 min-w-0">
                  <h3 className="font-display font-extrabold text-[17px] text-[#1E1B3A] leading-tight">
                    {job.title}
                  </h3>

                  {/* Stat Pills Row */}
                  <div className="mt-1.5 flex flex-wrap items-center gap-1 text-[10.5px] font-extrabold tabular-nums">
                    <span className="px-1.5 py-0.5 rounded-full bg-purple-100 border border-purple-400 text-purple-900">
                      🎮 {job.miniGameLabel}
                    </span>
                    <span className="px-1.5 py-0.5 rounded-full bg-emerald-100 border border-emerald-500 text-emerald-900">
                      {formatTaka(minShow)}–{formatTaka(maxShow)}
                    </span>
                    <span className="px-1.5 py-0.5 rounded-full bg-sky-100 border border-sky-400 text-sky-900">
                      🕒 {toBn(job.hours)} ঘণ্টা
                    </span>
                    <span className="px-1.5 py-0.5 rounded-full bg-amber-100 border border-amber-400 text-amber-900">
                      ⚡ -{toBn(job.energyCost)}
                    </span>
                    <span className="px-1.5 py-0.5 rounded-full bg-orange-100 border border-orange-400 text-orange-900">
                      🍚 -{toBn(job.hungerCost)}
                    </span>
                    <span className="px-1.5 py-0.5 rounded-full bg-teal-100 border border-teal-400 text-teal-900">
                      🎓 +{toBn(job.skillGain)}
                    </span>
                    {job.isOutdoor && (
                      <span className="px-1.5 py-0.5 rounded-full bg-yellow-100 border border-yellow-500 text-yellow-900">
                        ☀️ বাইরে
                      </span>
                    )}
                    {job.injuryRisk && (
                      <span className="px-1.5 py-0.5 rounded-full bg-rose-100 border border-rose-400 text-rose-800">
                        🩹 চোটের ঝুঁকি
                      </span>
                    )}
                  </div>

                  <p className="mt-1 text-[11px] text-slate-600 leading-snug">
                    🕒 {job.timeLabel} · {job.description}
                  </p>

                  {missingGear && (
                    <p className="mt-1 text-[11px] font-bold text-rose-700 flex items-center gap-1">
                      <Lock className="w-3 h-3 shrink-0" />
                      এই কাজে {gearItem?.icon || '🪪'} {job.requiresGearLabel} লাগবে।
                    </p>
                  )}

                  {!missingGear && !open && (
                    <div className="mt-1.5 flex items-center justify-between gap-2 bg-rose-50 border border-rose-200 rounded-lg px-2 py-1">
                      <span className="text-[11px] font-bold text-rose-700 flex items-center gap-1">
                        <Lock className="w-3 h-3 shrink-0" />
                        এখন কাজের সময় না ({job.timeLabel})
                      </span>
                      <button
                        type="button"
                        onClick={() => onWaitUntilOpen(job.startHour)}
                        className="text-[10.5px] font-bold text-indigo-700 underline cursor-pointer whitespace-nowrap shrink-0"
                      >
                        সময় এগান
                      </button>
                    </div>
                  )}

                  {!missingGear && open && (lowEnergy || lowHunger) && (
                    <p className="mt-1 text-[11px] font-bold text-amber-700">
                      {lowEnergy ? '⚡ এনার্জি কম — বাসায় বিশ্রাম নিন' : '🍚 খুব খিদে লেগেছে — বাজারে খান'}
                    </p>
                  )}
                </div>

                {/* Right Action Column */}
                <div className="flex flex-col gap-1.5 shrink-0 w-[86px]">
                  {missingGear ? (
                    <button
                      type="button"
                      onClick={onOpenMarketGear}
                      className="game-btn-press py-2 px-2 rounded-xl border-2 border-[#1E1B3A] bg-[#FFD43B] hover:bg-amber-300 text-[#1E1B3A] text-xs font-extrabold shadow-[0_2px_0_#1E1B3A] cursor-pointer text-center"
                    >
                      <span className="block leading-none">🔓 খুলুন</span>
                      <span className="block text-[9.5px] font-bold mt-0.5 tabular-nums">
                        {formatTaka(gearItem?.price || 500)}
                      </span>
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={!playable}
                        onClick={() => onPlayJob(job)}
                        className={`game-btn-press py-2 px-2 rounded-xl border-2 border-[#1E1B3A] text-xs font-extrabold flex items-center justify-center gap-1 shadow-[0_2px_0_#1E1B3A] whitespace-nowrap ${
                          !playable
                            ? 'bg-slate-300 text-slate-600 cursor-not-allowed opacity-75'
                            : 'bg-[#EC1D7B] hover:bg-pink-600 text-white cursor-pointer'
                        }`}
                      >
                        <Gamepad2 className="w-3.5 h-3.5" />
                        খেলুন
                      </button>
                      <button
                        type="button"
                        disabled={!playable}
                        onClick={() => onSkipJob(job)}
                        className={`game-btn-press py-1.5 px-2 rounded-xl border-2 border-[#1E1B3A] text-[10.5px] font-bold flex items-center justify-center gap-1 shadow-[0_2px_0_#1E1B3A] whitespace-nowrap ${
                          !playable
                            ? 'bg-slate-200 text-slate-500 cursor-not-allowed opacity-75'
                            : 'bg-white hover:bg-amber-50 text-[#1E1B3A] cursor-pointer'
                        }`}
                      >
                        <Play className="w-3 h-3" />
                        খেলা ছাড়া
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom Dashed Card: "অন্য এলাকায় আরও কাজ আছে" */}
      <div className="rounded-2xl border-2 border-dashed border-[#1E1B3A]/55 bg-white/80 p-3 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-sky-100 border-2 border-[#1E1B3A] flex items-center justify-center text-xl shrink-0">
          🗺️
        </div>
        <div className="flex-1 min-w-0">
          <h4 className="font-display font-extrabold text-[13.5px] text-[#1E1B3A] leading-tight">
            অন্য এলাকায় আরও কাজ আছে
          </h4>
          <p className="text-[10.5px] text-slate-600 mt-0.5 leading-snug tabular-nums">
            {otherDistricts
              .slice(0, 7)
              .map((d) => `${d.icon} ${d.name} (${toBn(d.count)})`)
              .join(' · ')}
            {otherDistricts.length > 7 ? ' ...' : ''}
          </p>
        </div>
        <button
          type="button"
          onClick={onGoToTravel}
          className="game-btn-press px-3 py-2 rounded-xl border-2 border-[#1E1B3A] bg-[#0EA5E9] hover:bg-sky-600 text-white text-xs font-extrabold shadow-[0_2px_0_#1E1B3A] shrink-0 cursor-pointer whitespace-nowrap"
        >
          চলুন
        </button>
      </div>
    </div>
  );
};

/* =========================================================
 * MARKET TAB ("বাজার") — 5 Sub-Tabs: খাবার, বিনোদন, জিনিস, ঘর, শেখা
 * ========================================================= */
export const MarketTab: React.FC<{
  state: GameState;
  initialSubTab?: MarketSubTab;
  onBuyItem: (item: MarketItem) => void;
  onBuyOrEquipOutfit: (outfit: OutfitDef) => void;
  onBuyOrEquipVehicle: (vehicle: VehicleDef) => void;
  onGoToHome: () => void;
}> = ({
  state,
  initialSubTab = 'food',
  onBuyItem,
  onBuyOrEquipOutfit,
  onBuyOrEquipVehicle,
  onGoToHome,
}) => {
  const [cat, setCat] = useState<MarketSubTab>(initialSubTab);

  useEffect(() => {
    setCat(initialSubTab);
  }, [initialSubTab]);

  const foodItems = MARKET_ITEMS.filter((i) => i.category === 'food');
  const funItems = MARKET_ITEMS.filter((i) => i.category === 'fun');
  const gearItems = MARKET_ITEMS.filter((i) => i.category === 'gear');
  const courseItems = MARKET_ITEMS.filter((i) => i.category === 'course');
  const currentHome = HOMES.find((h) => h.id === state.homeId) || HOMES[0];

  return (
    <div className="p-3 space-y-3 pb-6">
      <div className="flex items-center gap-2">
        <span className="text-lg">🛍️</span>
        <h2 className="font-display font-extrabold text-xl text-[#1E1B3A] whitespace-nowrap">
          বাজার ও শপিং
        </h2>
        <div className="rainbow-divider flex-1" />
      </div>

      {/* 5-Way Sub-tab Bar */}
      <div className="grid grid-cols-5 bg-[#1E1B3A] p-1 rounded-xl gap-0.5">
        {(
          [
            ['food', 'খাবার'],
            ['fun', 'বিনোদন'],
            ['gear', 'জিনিস'],
            ['home_rides', 'ঘর'],
            ['course', 'শেখা'],
          ] as const
        ).map(([val, label]) => (
          <button
            key={val}
            type="button"
            onClick={() => setCat(val)}
            className={`py-1.5 rounded-lg text-[11px] font-bold cursor-pointer transition-colors whitespace-nowrap ${
              cat === val ? 'bg-[#FFD43B] text-[#1E1B3A]' : 'text-indigo-100'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* খাবার (14 Dhaka foods with orange খান button) */}
      {cat === 'food' && (
        <div className="space-y-2">
          {foodItems.map((item) => {
            const cantAfford = state.money < item.price;
            return (
              <div key={item.id} className="game-card bg-[#FAF6EC] p-2.5 flex items-center gap-2.5">
                <div className="w-11 h-11 rounded-2xl bg-white border-2 border-[#1E1B3A] flex items-center justify-center text-2xl shrink-0">
                  {item.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-display font-bold text-[15px] text-[#1E1B3A] leading-tight">
                    {item.name}
                  </h3>
                  <p className="text-[10.5px] text-slate-600 leading-snug">{item.description}</p>
                  <div className="mt-1 flex flex-wrap gap-x-2 gap-y-0.5 text-[10.5px] font-bold tabular-nums">
                    {item.hunger && <span className="text-orange-700">পেট +{toBn(item.hunger)}</span>}
                    {item.energy && <span className="text-amber-700">এনার্জি +{toBn(item.energy)}</span>}
                    {item.health && <span className="text-rose-700">স্বাস্থ্য +{toBn(item.health)}</span>}
                    {item.mood && <span className="text-sky-700">মন +{toBn(item.mood)}</span>}
                    {item.minutes && <span className="text-slate-500">🕒 {toBn(item.minutes)} মি.</span>}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={cantAfford}
                  onClick={() => onBuyItem(item)}
                  className={`game-btn-press px-3 py-1.5 rounded-xl border-2 border-[#1E1B3A] text-xs font-extrabold tabular-nums shrink-0 shadow-[0_2px_0_#1E1B3A] ${
                    cantAfford
                      ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                      : 'bg-orange-500 hover:bg-orange-600 text-white cursor-pointer'
                  }`}
                >
                  <span className="block text-[10px] leading-none mb-0.5">খান</span>
                  {formatTaka(item.price)}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* বিনোদন */}
      {cat === 'fun' && (
        <div className="space-y-2">
          {funItems.map((item) => {
            const cantAfford = state.money < item.price;
            return (
              <div key={item.id} className="game-card bg-[#FAF6EC] p-2.5 flex items-center gap-2.5">
                <div className="w-11 h-11 rounded-2xl bg-white border-2 border-[#1E1B3A] flex items-center justify-center text-2xl shrink-0">
                  {item.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-display font-bold text-[15px] text-[#1E1B3A] leading-tight">
                    {item.name}
                  </h3>
                  <p className="text-[10.5px] text-slate-600 leading-snug">{item.description}</p>
                  <div className="mt-1 flex flex-wrap gap-x-2 text-[10.5px] font-bold tabular-nums">
                    {item.mood && <span className="text-sky-700">মন +{toBn(item.mood)}</span>}
                    {item.energy !== undefined && (
                      <span className={item.energy >= 0 ? 'text-amber-700' : 'text-rose-700'}>
                        এনার্জি {item.energy >= 0 ? `+${toBn(item.energy)}` : toBn(item.energy)}
                      </span>
                    )}
                    {item.health && <span className="text-emerald-700">স্বাস্থ্য +{toBn(item.health)}</span>}
                    {item.minutes && <span className="text-slate-500">🕒 {toBn(item.minutes)} মি.</span>}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={cantAfford}
                  onClick={() => onBuyItem(item)}
                  className={`game-btn-press px-3 py-1.5 rounded-xl border-2 border-[#1E1B3A] text-xs font-extrabold tabular-nums shrink-0 shadow-[0_2px_0_#1E1B3A] ${
                    cantAfford
                      ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                      : 'bg-[#EC1D7B] hover:bg-pink-600 text-white cursor-pointer'
                  }`}
                >
                  <span className="block text-[10px] leading-none mb-0.5">চলুন</span>
                  {formatTaka(item.price)}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* জিনিস (Permanent Gear incl. Driving License + Outfits) */}
      {cat === 'gear' && (
        <div className="space-y-3">
          <div className="space-y-2">
            {gearItems.map((item) => {
              const owned = state.ownedGear.includes(item.id);
              const cantAfford = state.money < item.price;

              return (
                <div key={item.id} className="game-card bg-[#FAF6EC] p-2.5 flex items-center gap-2.5">
                  <div className="w-11 h-11 rounded-2xl bg-white border-2 border-[#1E1B3A] flex items-center justify-center text-2xl shrink-0">
                    {item.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-display font-bold text-[15px] text-[#1E1B3A] leading-tight">
                      {item.name}
                    </h3>
                    <p className="text-[10.5px] text-slate-600 leading-snug">{item.description}</p>
                    {item.gearBonusText && (
                      <p className="mt-1 text-[10.5px] font-bold text-emerald-700">
                        ✨ {item.gearBonusText}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={owned || cantAfford}
                    onClick={() => onBuyItem(item)}
                    className={`game-btn-press px-3 py-2 rounded-xl border-2 border-[#1E1B3A] text-xs font-extrabold tabular-nums shrink-0 shadow-[0_2px_0_#1E1B3A] ${
                      owned
                        ? 'bg-emerald-100 text-emerald-800 border-emerald-700 cursor-default'
                        : cantAfford
                          ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                          : 'bg-[#FFD43B] hover:bg-amber-300 text-[#1E1B3A] cursor-pointer'
                    }`}
                  >
                    {owned ? (
                      <span className="inline-flex items-center gap-1">
                        <Check className="w-3.5 h-3.5" /> কেনা
                      </span>
                    ) : (
                      formatTaka(item.price)
                    )}
                  </button>
                </div>
              );
            })}
          </div>

          {/* Outfits inside জিনিস */}
          <div className="flex items-center gap-2 pt-1">
            <span className="text-base">👕</span>
            <h3 className="font-display font-extrabold text-base text-[#1E1B3A] whitespace-nowrap">
              পোশাক ও স্টাইল
            </h3>
            <div className="rainbow-divider flex-1" />
          </div>

          <div className="space-y-2">
            {OUTFITS.map((outfit) => {
              const owned = state.ownedOutfits.includes(outfit.id);
              const equipped = state.equippedOutfit === outfit.id;
              const cantAfford = !owned && state.money < outfit.price;

              return (
                <div key={outfit.id} className="game-card bg-white p-2.5 flex items-center gap-2.5">
                  <div
                    style={{ backgroundColor: outfit.shirtColor }}
                    className="w-11 h-11 rounded-2xl border-2 border-[#1E1B3A] flex items-center justify-center text-2xl shrink-0"
                  >
                    {outfit.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-display font-bold text-[15px] text-[#1E1B3A] leading-tight">
                      {outfit.name}
                    </h4>
                    <p className="text-[10.5px] text-slate-600 leading-snug">{outfit.description}</p>
                    {outfit.payBonusPct > 0 && (
                      <p className="mt-1 text-[10.5px] font-bold text-emerald-700 tabular-nums">
                        ✨ কাজে +{toBn(outfit.payBonusPct)}% বোনাস · মন +{toBn(outfit.moodBonus)}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={equipped || cantAfford}
                    onClick={() => onBuyOrEquipOutfit(outfit)}
                    className={`game-btn-press px-3 py-2 rounded-xl border-2 border-[#1E1B3A] text-xs font-extrabold tabular-nums shrink-0 shadow-[0_2px_0_#1E1B3A] ${
                      equipped
                        ? 'bg-emerald-100 text-emerald-800 border-emerald-700'
                        : owned
                          ? 'bg-sky-100 hover:bg-sky-200 text-[#1E1B3A] cursor-pointer'
                          : cantAfford
                            ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                            : 'bg-[#FFD43B] hover:bg-amber-300 text-[#1E1B3A] cursor-pointer'
                    }`}
                  >
                    {equipped ? 'পরা আছে' : owned ? 'পরুন' : formatTaka(outfit.price)}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ঘর (Vehicles + Current Home Shortcut) */}
      {cat === 'home_rides' && (
        <div className="space-y-3">
          <div className="game-card bg-[#EEF4FF] p-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="text-3xl">{currentHome.icon}</span>
              <div className="min-w-0">
                <p className="text-[10.5px] font-bold text-indigo-700">বর্তমান বাসা</p>
                <p className="font-display font-extrabold text-base text-[#1E1B3A] truncate">
                  {currentHome.name}
                </p>
                <p className="text-[10.5px] text-slate-600 tabular-nums">
                  ভাড়া {formatTaka(currentHome.rentPerWeek)}/সপ্তাহ
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onGoToHome}
              className="game-btn-press px-3 py-2 rounded-xl border-2 border-[#1E1B3A] bg-[#0EA5E9] text-white text-xs font-extrabold shadow-[0_2px_0_#1E1B3A] cursor-pointer shrink-0"
            >
              বাসা দেখুন
            </button>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-base">🚗</span>
            <h3 className="font-display font-extrabold text-base text-[#1E1B3A] whitespace-nowrap">
              নিজের যানবাহন
            </h3>
            <div className="rainbow-divider flex-1" />
          </div>

          <div className="space-y-2">
            {VEHICLES.map((v) => {
              const owned = state.ownedVehicles.includes(v.id);
              const equipped = state.equippedVehicle === v.id;
              const cantAfford = !owned && state.money < v.price;

              return (
                <div key={v.id} className="game-card bg-[#FAF6EC] p-2.5 flex items-center gap-2.5">
                  <div className="w-11 h-11 rounded-2xl bg-white border-2 border-[#1E1B3A] flex items-center justify-center text-2xl shrink-0">
                    {v.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-display font-bold text-[15px] text-[#1E1B3A] leading-tight">
                      {v.name}
                    </h4>
                    <p className="text-[10.5px] text-slate-600 leading-snug">{v.description}</p>
                    {v.travelSpeedBonus > 0 && (
                      <p className="mt-1 text-[10.5px] font-bold text-indigo-700 tabular-nums">
                        ⚡ সময় {toBn(v.travelSpeedBonus)}% কম · এনার্জি সাশ্রয় +{toBn(v.energySave)}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={equipped || cantAfford}
                    onClick={() => onBuyOrEquipVehicle(v)}
                    className={`game-btn-press px-3 py-2 rounded-xl border-2 border-[#1E1B3A] text-xs font-extrabold tabular-nums shrink-0 shadow-[0_2px_0_#1E1B3A] ${
                      equipped
                        ? 'bg-emerald-100 text-emerald-800 border-emerald-700'
                        : owned
                          ? 'bg-sky-100 hover:bg-sky-200 text-[#1E1B3A] cursor-pointer'
                          : cantAfford
                            ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                            : 'bg-[#16A34A] text-white cursor-pointer'
                    }`}
                  >
                    {equipped ? 'চালান আছে' : owned ? 'ব্যবহার' : formatTaka(v.price)}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* শেখা (Skill & XP Courses) */}
      {cat === 'course' && (
        <div className="space-y-2">
          {courseItems.map((item) => {
            const cantAfford = state.money < item.price;
            return (
              <div key={item.id} className="game-card bg-[#FAF6EC] p-2.5 flex items-center gap-2.5">
                <div className="w-11 h-11 rounded-2xl bg-emerald-50 border-2 border-[#1E1B3A] flex items-center justify-center text-2xl shrink-0">
                  {item.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-display font-bold text-[15px] text-[#1E1B3A] leading-tight">
                    {item.name}
                  </h3>
                  <p className="text-[10.5px] text-slate-600 leading-snug">{item.description}</p>
                  <div className="mt-1 flex flex-wrap gap-x-2 text-[10.5px] font-bold tabular-nums">
                    {item.skill && <span className="text-emerald-700">🎓 দক্ষতা +{toBn(item.skill)}</span>}
                    {item.xp && <span className="text-indigo-700">✨ অভিজ্ঞতা +{toBn(item.xp)}</span>}
                    {item.mood && <span className="text-sky-700">মন +{toBn(item.mood)}</span>}
                    {item.minutes && <span className="text-slate-500">🕒 {toBn(item.minutes)} মি.</span>}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={cantAfford}
                  onClick={() => onBuyItem(item)}
                  className={`game-btn-press px-3 py-1.5 rounded-xl border-2 border-[#1E1B3A] text-xs font-extrabold tabular-nums shrink-0 shadow-[0_2px_0_#1E1B3A] ${
                    cantAfford
                      ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                      : 'bg-[#16A34A] hover:bg-emerald-600 text-white cursor-pointer'
                  }`}
                >
                  <span className="block text-[10px] leading-none mb-0.5">শিখুন</span>
                  {formatTaka(item.price)}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

/* =========================================================
 * HOME TAB ("বাসা")
 * ========================================================= */
export const HomeTab: React.FC<{
  state: GameState;
  onRestNap: () => void;
  onSleepFull: () => void;
  onUpgradeHome: (home: HomeDef) => void;
}> = ({ state, onRestNap, onSleepFull, onUpgradeHome }) => {
  const currentHome = HOMES.find((h) => h.id === state.homeId) || HOMES[0];
  const currentIdx = HOMES.findIndex((h) => h.id === currentHome.id);

  return (
    <div className="p-3 space-y-3 pb-6">
      <div className="flex items-center gap-2">
        <span className="text-lg">🏠</span>
        <h2 className="font-display font-extrabold text-xl text-[#1E1B3A]">আপনার বাসা ও বিশ্রাম</h2>
        <div className="rainbow-divider flex-1" />
      </div>

      <div className="game-card bg-[#EEF4FF] p-3.5">
        <div className="flex items-center gap-3">
          <div className="w-14 h-14 rounded-2xl bg-white border-2 border-[#1E1B3A] flex items-center justify-center text-3xl shrink-0">
            {currentHome.icon}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-bold text-indigo-700">বর্তমান ঠিকানা</p>
            <h3 className="font-display font-extrabold text-xl text-[#1E1B3A] leading-tight">
              {currentHome.name}
            </h3>
            <p className="text-xs text-slate-600 tabular-nums">
              সাপ্তাহিক ভাড়া: {formatTaka(currentHome.rentPerWeek)} · ঘুমে এনার্জি +{toBn(currentHome.sleepEnergy)}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 mt-3">
          <button
            type="button"
            onClick={onRestNap}
            className="game-btn-press py-2.5 px-3 rounded-xl bg-white hover:bg-sky-50 border-2 border-[#1E1B3A] text-xs font-extrabold text-[#1E1B3A] shadow-[0_2px_0_#1E1B3A] cursor-pointer"
          >
            😴 হালকা বিশ্রাম (২ ঘণ্টা)
            <span className="block text-[10px] font-semibold text-amber-700 mt-0.5">⚡ +২৫ এনার্জি</span>
          </button>
          <button
            type="button"
            onClick={onSleepFull}
            className="game-btn-press py-2.5 px-3 rounded-xl bg-[#FFD43B] hover:bg-amber-300 border-2 border-[#1E1B3A] text-xs font-extrabold text-[#1E1B3A] shadow-[0_2px_0_#1E1B3A] cursor-pointer"
          >
            🌙 ঘুমান (পরের দিন)
            <span className="block text-[10px] font-semibold text-emerald-800 mt-0.5">
              ⚡ +{toBn(currentHome.sleepEnergy)} · স্বাস্থ্য +{toBn(currentHome.sleepHealth)}
            </span>
          </button>
        </div>
      </div>

      <h3 className="font-display font-bold text-base text-[#1E1B3A] pt-1">বাসা আপগ্রেড করুন</h3>
      <div className="space-y-2.5">
        {HOMES.map((home, idx) => {
          const isCurrent = home.id === currentHome.id;
          const isOwned = idx < currentIdx;
          const levelLocked = state.level < home.minLevel;
          const cantAfford = state.money < home.buyCost;

          return (
            <div key={home.id} className="game-card p-3 flex items-center gap-3">
              <span className="text-3xl shrink-0">{home.icon}</span>
              <div className="flex-1 min-w-0">
                <h4 className="font-display font-bold text-base text-[#1E1B3A] leading-tight">
                  {home.name}
                </h4>
                <p className="text-[11px] text-slate-600">{home.description}</p>
                <p className="text-[11px] font-bold text-indigo-700 tabular-nums mt-0.5">
                  লেভেল {toBn(home.minLevel)}+ · ভাড়া {formatTaka(home.rentPerWeek)}/সপ্তাহ · ঘুম +{toBn(home.sleepEnergy)}
                </p>
              </div>
              <button
                type="button"
                disabled={isCurrent || isOwned || levelLocked || cantAfford}
                onClick={() => onUpgradeHome(home)}
                className={`game-btn-press px-3 py-2 rounded-xl border-2 border-[#1E1B3A] text-xs font-extrabold tabular-nums shrink-0 shadow-[0_2px_0_#1E1B3A] ${
                  isCurrent
                    ? 'bg-emerald-100 text-emerald-800 border-emerald-700'
                    : isOwned
                      ? 'bg-slate-100 text-slate-500'
                      : levelLocked || cantAfford
                        ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                        : 'bg-[#16A34A] text-white cursor-pointer'
                }`}
              >
                {isCurrent ? 'বর্তমান' : isOwned ? 'পুরনো' : formatTaka(home.buyCost)}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* =========================================================
 * MEDICAL TAB ("চিকিৎসা")
 * ========================================================= */
export const MedicalTab: React.FC<{
  state: GameState;
  onBuyMedical: (item: MedicalItem) => void;
}> = ({ state, onBuyMedical }) => {
  return (
    <div className="p-3 space-y-3 pb-6">
      <div className="flex items-center gap-2">
        <span className="text-lg">🏥</span>
        <h2 className="font-display font-extrabold text-xl text-[#1E1B3A]">ফার্মেসি ও চিকিৎসা</h2>
        <div className="rainbow-divider flex-1" />
      </div>

      {state.hasCold ? (
        <div className="game-card bg-rose-50 border-rose-700 p-3 text-sm font-bold text-rose-800">
          🤧 আপনার সর্দি-জ্বর হয়েছে! দ্রুত ওষুধ খান বা ডাক্তার দেখান, না হলে কাজে বেশি এনার্জি খরচ হবে।
        </div>
      ) : (
        <div className="game-card bg-emerald-50 p-3 text-sm font-semibold text-emerald-900 tabular-nums">
          ❤️ আপনার স্বাস্থ্য এখন {toBn(state.health)}/১০০। সুস্থ থাকলে কাজেও মন বসে!
        </div>
      )}

      <div className="space-y-2.5">
        {MEDICAL_ITEMS.map((item) => {
          const cantAfford = state.money < item.price;
          return (
            <div key={item.id} className="game-card p-3 flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-white border-2 border-[#1E1B3A] flex items-center justify-center text-2xl shrink-0">
                {item.icon}
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-display font-bold text-base text-[#1E1B3A] leading-tight">
                  {item.name}
                </h3>
                <p className="text-[11.5px] text-slate-600">{item.description}</p>
                <div className="mt-1 flex flex-wrap gap-2 text-[11px] font-bold tabular-nums">
                  <span className="text-rose-700">স্বাস্থ্য +{toBn(item.health)}</span>
                  <span className="text-amber-700">এনার্জি +{toBn(item.energy)}</span>
                  {item.curesCold && <span className="text-emerald-700">সর্দি-জ্বর সারায়</span>}
                </div>
              </div>
              <button
                type="button"
                disabled={cantAfford}
                onClick={() => onBuyMedical(item)}
                className={`game-btn-press px-3 py-2 rounded-xl border-2 border-[#1E1B3A] text-xs font-extrabold tabular-nums shrink-0 shadow-[0_2px_0_#1E1B3A] ${
                  cantAfford
                    ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                    : 'bg-[#EC1D7B] hover:bg-pink-600 text-white cursor-pointer'
                }`}
              >
                {formatTaka(item.price)}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* =========================================================
 * BUSINESS TAB ("ব্যবসা") — 3 Sub-tabs: নিজের ব্যবসা, নতুন ব্যবসা, ব্যাংক
 * ========================================================= */
export const BusinessTab: React.FC<{
  state: GameState;
  initialSubTab?: BusinessSubTab;
  onBuyBusiness: (biz: BusinessDef) => void;
  onCollectBizCashbox: (bizId: string) => void;
  onCollectAllBizCashboxes: () => void;
  onRestockBusiness: (biz: BusinessDef) => void;
  onToggleManager: (biz: BusinessDef) => void;
  onPlayBizBoost: (biz: BusinessDef) => void;
  onSellBusiness: (biz: BusinessDef) => void;
  onUpgradeOffice: (office: OfficeDef) => void;
  onGoToDistrict: (districtId: DistrictId) => void;
  onBankDeposit: (amount: number) => void;
  onBankWithdraw: (amount: number) => void;
  onBankLoan: (amount: number) => void;
  onBankRepay: () => void;
  onOpenTender: () => void;
  onOpenDistrictKing: () => void;
}> = ({
  state,
  initialSubTab = 'owned',
  onBuyBusiness,
  onCollectBizCashbox,
  onCollectAllBizCashboxes,
  onRestockBusiness,
  onToggleManager,
  onPlayBizBoost,
  onSellBusiness,
  onUpgradeOffice,
  onGoToDistrict,
  onBankDeposit,
  onBankWithdraw,
  onBankLoan,
  onBankRepay,
  onOpenTender,
  onOpenDistrictKing,
}) => {
  const [subTab, setSubTab] = useState<BusinessSubTab>(initialSubTab);

  useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);

  const ownedBusinesses = BUSINESSES.filter((b) => (state.businesses[b.id] || 0) > 0);
  const totalCashbox = ownedBusinesses.reduce(
    (sum, b) => sum + (state.ownedBizData[b.id]?.cashbox || 0),
    0
  );
  const currentOfficeIdx = Math.max(
    0,
    OFFICES.findIndex((o) => o.id === state.officeId)
  );
  const currentOffice = OFFICES[currentOfficeIdx];
  const nextOffice = OFFICES[currentOfficeIdx + 1];

  return (
    <div className="p-3 space-y-3 pb-6">
      <div className="flex items-center gap-2">
        <span className="text-lg">🏪</span>
        <h2 className="font-display font-extrabold text-xl text-[#1E1B3A] whitespace-nowrap">
          {subTab === 'owned' ? 'নিজের ব্যবসা' : subTab === 'new' ? 'নতুন ব্যবসা' : 'মতিঝিল ব্যাংক'}
        </h2>
        <div className="rainbow-divider flex-1" />
      </div>

      {/* 3 Sub-tabs */}
      <div className="grid grid-cols-3 bg-[#1E1B3A] p-1 rounded-xl gap-1">
        {(
          [
            ['owned', `নিজের (${toBn(ownedBusinesses.length)})`],
            ['new', 'নতুন ব্যবসা'],
            ['bank', 'ব্যাংক'],
          ] as const
        ).map(([val, label]) => (
          <button
            key={val}
            type="button"
            onClick={() => setSubTab(val)}
            className={`py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors whitespace-nowrap ${
              subTab === val ? 'bg-[#FFD43B] text-[#1E1B3A]' : 'text-indigo-100'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* ─── OWNED BUSINESSES VIEW ─── */}
      {subTab === 'owned' && (
        <div className="space-y-3">
          {/* Dark Navy Total Cashbox Banner */}
          <div className="rounded-2xl border-[2.5px] border-[#1E1B3A] bg-gradient-to-r from-[#1E1B3A] to-[#312A63] text-white p-3.5 flex items-center justify-between gap-2 shadow-[0_3px_0_#1E1B3A]">
            <div>
              <p className="text-[11px] font-bold text-indigo-200">ক্যাশবাক্সে মোট</p>
              <p className="font-display font-extrabold text-2xl text-[#FFD43B] tabular-nums leading-tight">
                {formatTaka(totalCashbox + state.pendingBusinessIncome)}
              </p>
              <p className="text-[10.5px] text-indigo-200 tabular-nums mt-0.5">
                এ পর্যন্ত তুলেছেন {formatTaka(state.totalBizWithdrawn)}
              </p>
            </div>
            <button
              type="button"
              disabled={totalCashbox + state.pendingBusinessIncome <= 0}
              onClick={onCollectAllBizCashboxes}
              className={`game-btn-press px-3.5 py-2.5 rounded-xl border-2 border-white text-xs font-extrabold whitespace-nowrap ${
                totalCashbox + state.pendingBusinessIncome > 0
                  ? 'bg-[#16A34A] text-white cursor-pointer'
                  : 'bg-slate-600/60 text-slate-300 cursor-not-allowed'
              }`}
            >
              সব তুলুন
            </button>
          </div>

          {/* Office HQ Card */}
          <div className="game-card bg-white p-3 flex items-center gap-3">
            <div className="w-24 h-16 rounded-xl bg-sky-100 border-2 border-[#1E1B3A] overflow-hidden shrink-0 flex items-end justify-center relative">
              <div className="absolute inset-x-0 bottom-0 h-3 bg-slate-600" />
              <div className="w-14 h-12 bg-amber-100 border-2 border-[#1E1B3A] mb-2 flex flex-col items-center justify-center">
                <div className="w-10 h-2.5 bg-[#EC1D7B] rounded-sm mb-1" />
                <div className="flex gap-1">
                  <div className="w-2.5 h-3 bg-sky-400 border border-[#1E1B3A]" />
                  <div className="w-2.5 h-3 bg-sky-400 border border-[#1E1B3A]" />
                </div>
              </div>
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-display font-extrabold text-[15px] text-[#1E1B3A] leading-tight">
                {currentOffice.name}
              </h3>
              <p className="text-[10.5px] text-slate-600">{currentOffice.subtitle}</p>
              {nextOffice ? (
                <button
                  type="button"
                  disabled={state.money < nextOffice.cost}
                  onClick={() => onUpgradeOffice(nextOffice)}
                  className={`mt-1.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border-2 border-[#1E1B3A] text-[10.5px] font-extrabold tabular-nums ${
                    state.money >= nextOffice.cost
                      ? 'bg-[#FFD43B] hover:bg-amber-300 text-[#1E1B3A] cursor-pointer'
                      : 'bg-slate-100 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  <ArrowUpCircle className="w-3 h-3" />
                  পরের অফিস {formatTaka(nextOffice.cost)}
                </button>
              ) : (
                <p className="mt-1 text-[10.5px] font-extrabold text-emerald-700">
                  ✅ সর্বোচ্চ অফিস! (+৩৫% ব্যবসা আয়)
                </p>
              )}
            </div>
          </div>

          {/* Business Extras: সরকারি টেন্ডার & এলাকার রাজা */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onOpenTender}
              className="game-btn-press rounded-2xl border-[2.5px] border-[#1E1B3A] bg-gradient-to-br from-[#FEF3C7] to-[#FDE68A] p-2.5 flex items-center gap-2 text-left shadow-[0_3px_0_#1E1B3A] cursor-pointer"
            >
              <div className="w-9 h-9 rounded-xl bg-white border-2 border-[#1E1B3A] flex items-center justify-center shrink-0">
                <FileText className="w-4.5 h-4.5 text-[#1E1B3A]" />
              </div>
              <div className="min-w-0">
                <p className="font-display font-extrabold text-[13px] text-[#1E1B3A] leading-tight whitespace-nowrap">
                  সরকারি টেন্ডার
                </p>
                <p className="text-[10px] font-bold text-amber-900 tabular-nums truncate">
                  সেরা {toBn(state.bestTenderScore)}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={onOpenDistrictKing}
              className="game-btn-press rounded-2xl border-[2.5px] border-[#1E1B3A] bg-gradient-to-br from-[#FCE7F3] to-[#FBCFE8] p-2.5 flex items-center gap-2 text-left shadow-[0_3px_0_#1E1B3A] cursor-pointer"
            >
              <div className="w-9 h-9 rounded-xl bg-white border-2 border-[#1E1B3A] flex items-center justify-center shrink-0">
                <Crown className="w-4.5 h-4.5 text-[#EC1D7B]" />
              </div>
              <div className="min-w-0">
                <p className="font-display font-extrabold text-[13px] text-[#1E1B3A] leading-tight whitespace-nowrap">
                  এলাকার রাজা
                </p>
                <p className="text-[10px] font-bold text-pink-900 truncate">
                  ১২ এলাকার মুকুট
                </p>
              </div>
            </button>
          </div>

          {ownedBusinesses.length === 0 ? (
            <div className="game-card bg-[#FAF6EC] p-5 text-center space-y-2">
              <p className="text-4xl">🏪</p>
              <p className="font-display font-extrabold text-base text-[#1E1B3A]">
                এখনো কোনো ব্যবসা নেই
              </p>
              <p className="text-xs text-slate-600">
                কাজ করে টাকা জমান এবং নতুন ব্যবসা খুলে প্রতিদিন প্যাসিভ আয় করুন!
              </p>
              <button
                type="button"
                onClick={() => setSubTab('new')}
                className="game-btn-press px-4 py-2 rounded-xl border-2 border-[#1E1B3A] bg-[#EC1D7B] text-white text-xs font-extrabold shadow-[0_2px_0_#1E1B3A] cursor-pointer"
              >
                নতুন ব্যবসা দেখুন
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {ownedBusinesses.map((biz) => {
                const data = state.ownedBizData[biz.id] || {
                  cashbox: 0,
                  stockDays: 3,
                  managerHired: false,
                  boostedDay: -1,
                };
                const boostedToday = data.boostedDay === state.day;
                const estDaily = Math.round(
                  biz.dailyIncome *
                    (1 + currentOffice.incomeBonusPct / 100) *
                    (boostedToday ? 1.5 : 1) *
                    (data.managerHired ? 0.92 : 1)
                );
                const sellRefund = Math.round(biz.baseCost * 0.7);
                const fillDays = Math.max(0, 7 - data.stockDays);
                const restockCost = fillDays * biz.stockCostPerDay;

                return (
                  <div key={biz.id} className="game-card bg-[#FAF6EC] p-3 space-y-2.5">
                    {/* Header */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-11 h-11 rounded-2xl bg-white border-2 border-[#1E1B3A] flex items-center justify-center text-2xl shrink-0">
                          {biz.icon}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <h3 className="font-display font-extrabold text-base text-[#1E1B3A] leading-tight">
                              {biz.name}
                            </h3>
                            <span className="px-1.5 py-0.5 rounded-md bg-sky-100 border border-sky-400 text-[9.5px] font-extrabold text-sky-900">
                              {biz.tier}
                            </span>
                          </div>
                          <p className="text-[10.5px] text-slate-600 tabular-nums">
                            📍 {DISTRICT_MAP[biz.districtHint].name} · দিনে বিক্রি ~{formatTaka(estDaily)}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Green Cashbox Row */}
                    <div className="flex items-center justify-between gap-2 bg-emerald-50 border-2 border-emerald-500 rounded-xl px-2.5 py-1.5">
                      <span className="text-xs font-extrabold text-emerald-900">💰 ক্যাশবাক্স</span>
                      <div className="flex items-center gap-2">
                        <span className="font-display font-extrabold text-base text-emerald-800 tabular-nums">
                          {formatTaka(data.cashbox)}
                        </span>
                        {data.cashbox > 0 && (
                          <button
                            type="button"
                            onClick={() => onCollectBizCashbox(biz.id)}
                            className="game-btn-press px-2.5 py-1 rounded-lg bg-[#16A34A] text-white border border-[#1E1B3A] text-[10.5px] font-extrabold cursor-pointer"
                          >
                            তুলুন
                          </button>
                        )}
                      </div>
                    </div>

                    {/* 7-Day Stock Dots Row */}
                    <div className="flex items-center justify-between gap-2 text-[10.5px]">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <Package className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                        <span className="text-slate-700 font-semibold truncate">{biz.stockLabel}</span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <div className="flex items-center gap-0.5">
                          {Array.from({ length: 7 }).map((_, i) => (
                            <span
                              key={i}
                              className={`w-2.5 h-2.5 rounded-full border border-[#1E1B3A] ${
                                i < data.stockDays ? 'bg-amber-400' : 'bg-slate-200'
                              }`}
                            />
                          ))}
                        </div>
                        <span className="font-bold text-slate-700 tabular-nums whitespace-nowrap">
                          {toBn(data.stockDays)} দিনের
                        </span>
                      </div>
                    </div>

                    {fillDays > 0 && (
                      <button
                        type="button"
                        disabled={state.money < restockCost}
                        onClick={() => onRestockBusiness(biz)}
                        className={`w-full py-1.5 rounded-lg border border-[#1E1B3A] text-[11px] font-extrabold tabular-nums ${
                          state.money >= restockCost
                            ? 'bg-amber-100 hover:bg-amber-200 text-[#1E1B3A] cursor-pointer'
                            : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                        }`}
                      >
                        মাল তুলুন (পূর্ণ ৭ দিন · {formatTaka(restockCost)})
                      </button>
                    )}

                    {/* Daily Boost Mini-game Row */}
                    <div className="flex items-center justify-between gap-2 bg-amber-50 border-2 border-amber-400 rounded-xl px-2.5 py-2">
                      <button
                        type="button"
                        disabled={boostedToday}
                        onClick={() => onPlayBizBoost(biz)}
                        className={`w-9 h-9 rounded-full border-2 border-[#1E1B3A] flex items-center justify-center shrink-0 shadow-[0_2px_0_#1E1B3A] ${
                          boostedToday
                            ? 'bg-emerald-500 text-white cursor-default'
                            : 'bg-[#EC1D7B] hover:bg-pink-600 text-white cursor-pointer'
                        }`}
                        aria-label="ব্যবসা বুস্ট খেলা"
                      >
                        {boostedToday ? <Check className="w-4 h-4" /> : <Play className="w-4 h-4 fill-white" />}
                      </button>
                      <div className="flex-1 min-w-0">
                        <p className="font-display font-extrabold text-xs text-[#1E1B3A] leading-tight">
                          {biz.boostGameLabel}
                        </p>
                        <p className="text-[10px] font-semibold text-amber-900">
                          {boostedToday
                            ? '✅ আজকের +৫০% সেল বুস্ট চালু আছে!'
                            : 'ভালো খেললে আজ বিক্রি +৫০% পর্যন্ত!'}
                        </p>
                      </div>
                      <span className="text-xl shrink-0">{biz.icon}</span>
                    </div>

                    {/* Manager Row + Sell Button */}
                    <div className="flex items-center justify-between gap-2 bg-white border border-slate-300 rounded-xl px-2.5 py-1.5 text-[11px]">
                      <span className="font-bold text-slate-700">
                        🧑‍💼 {data.managerHired ? 'ম্যানেজার চালাচ্ছেন · বেতন বিক্রির ৮%' : 'নিজে চালাচ্ছেন (ম্যানেজার নেই)'}
                      </span>
                      <button
                        type="button"
                        onClick={() => onToggleManager(biz)}
                        className={`game-btn-press px-2.5 py-1 rounded-lg border border-[#1E1B3A] text-[10.5px] font-extrabold cursor-pointer ${
                          data.managerHired
                            ? 'bg-rose-50 hover:bg-rose-100 text-rose-700'
                            : 'bg-sky-50 hover:bg-sky-100 text-sky-800'
                        }`}
                      >
                        {data.managerHired ? 'বিদায়' : 'নিয়োগ'}
                      </button>
                    </div>

                    <div className="flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => onSellBusiness(biz)}
                        className="px-3 py-1 rounded-lg border-2 border-[#1E1B3A] bg-white hover:bg-rose-50 text-[10.5px] font-extrabold text-[#1E1B3A] cursor-pointer tabular-nums"
                      >
                        বেচে দিন ({formatTaka(sellRefund)})
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ─── NEW BUSINESS CATALOG (15 Businesses Locked to Districts) ─── */}
      {subTab === 'new' && (
        <div className="space-y-2.5">
          {BUSINESSES.map((biz) => {
            const owned = (state.businesses[biz.id] || 0) > 0;
            const inRightDistrict = state.district === biz.districtHint;
            const cantAfford = state.money < biz.baseCost;
            const districtName = DISTRICT_MAP[biz.districtHint].name;

            return (
              <div key={biz.id} className="game-card bg-[#FAF6EC] p-3 flex items-center gap-2.5">
                <div className="w-11 h-11 rounded-2xl bg-white border-2 border-[#1E1B3A] flex items-center justify-center text-2xl shrink-0">
                  {biz.icon}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <h3 className="font-display font-extrabold text-[15px] text-[#1E1B3A] leading-tight">
                      {biz.name}
                    </h3>
                    {owned && (
                      <span className="px-1.5 py-0.5 rounded bg-emerald-100 border border-emerald-600 text-[9.5px] font-extrabold text-emerald-800">
                        মালিক
                      </span>
                    )}
                  </div>

                  <div className="mt-1 flex flex-wrap gap-1 text-[10px] font-extrabold tabular-nums">
                    <span className="px-1.5 py-0.5 rounded-md bg-amber-100 border border-amber-400 text-amber-950">
                      দাম {formatTaka(biz.baseCost)}
                    </span>
                    <span className="px-1.5 py-0.5 rounded-md bg-emerald-100 border border-emerald-500 text-emerald-900">
                      দিনে ~{formatTaka(biz.dailyIncome)}
                    </span>
                    <span className="px-1.5 py-0.5 rounded-md bg-slate-100 border border-slate-400 text-slate-800">
                      মাল {formatTaka(biz.stockCostPerDay)}/দিন
                    </span>
                    <span className="px-1.5 py-0.5 rounded-md bg-rose-50 border border-rose-300 text-rose-800 inline-flex items-center gap-0.5">
                      <MapPin className="w-2.5 h-2.5" /> {districtName}
                    </span>
                  </div>

                  <p className="mt-1 text-[10.5px] text-slate-600 leading-snug">{biz.description}</p>

                  {!owned && !inRightDistrict && (
                    <p className="mt-1 text-[10.5px] font-bold text-amber-800">
                      🔒 কিনতে হলে {districtName}-এ যেতে হবে।
                    </p>
                  )}
                </div>

                {owned ? (
                  <button
                    type="button"
                    onClick={() => setSubTab('owned')}
                    className="game-btn-press px-3 py-2 rounded-xl border-2 border-emerald-700 bg-emerald-100 text-emerald-900 text-[11px] font-extrabold shrink-0 cursor-pointer"
                  >
                    দেখুন
                  </button>
                ) : !inRightDistrict ? (
                  <button
                    type="button"
                    onClick={() => onGoToDistrict(biz.districtHint)}
                    className="game-btn-press px-3 py-2 rounded-xl border-2 border-[#1E1B3A] bg-[#0EA5E9] hover:bg-sky-600 text-white text-xs font-extrabold shadow-[0_2px_0_#1E1B3A] shrink-0 cursor-pointer whitespace-nowrap"
                  >
                    চলুন
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={cantAfford}
                    onClick={() => onBuyBusiness(biz)}
                    className={`game-btn-press px-3 py-2 rounded-xl border-2 border-[#1E1B3A] text-xs font-extrabold shadow-[0_2px_0_#1E1B3A] shrink-0 whitespace-nowrap ${
                      cantAfford
                        ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                        : 'bg-[#EC1D7B] hover:bg-pink-600 text-white cursor-pointer'
                    }`}
                  >
                    কিনুন
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* ─── MOTIJHEEL BANK VIEW ─── */}
      {subTab === 'bank' && (
        <div className="game-card bg-[#EBF7F6] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display font-extrabold text-lg text-[#1E1B3A] flex items-center gap-1.5">
                <span>🏛️</span> মতিঝিল ব্যাংক
              </h3>
              <p className="text-[11px] font-semibold text-teal-800">
                সঞ্চয়ে প্রতিদিন +৫% সুদ পাবেন! ঋণের সুদ ৩%/দিন।
              </p>
            </div>
            <div className="text-right tabular-nums">
              <p className="text-[10.5px] font-bold text-slate-600">জমা টাকা</p>
              <p className="font-display font-extrabold text-xl text-teal-900 leading-none">
                {formatTaka(state.bankBalance)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              disabled={state.money < 500}
              onClick={() => onBankDeposit(500)}
              className="game-btn-press py-2 rounded-xl border-2 border-[#1E1B3A] bg-[#FFD43B] disabled:bg-slate-200 disabled:text-slate-500 text-xs font-extrabold text-[#1E1B3A] cursor-pointer disabled:cursor-not-allowed"
            >
              জমা ৳৫০০
            </button>
            <button
              type="button"
              disabled={state.money < 1500}
              onClick={() => onBankDeposit(1500)}
              className="game-btn-press py-2 rounded-xl border-2 border-[#1E1B3A] bg-[#FFD43B] disabled:bg-slate-200 disabled:text-slate-500 text-xs font-extrabold text-[#1E1B3A] cursor-pointer disabled:cursor-not-allowed"
            >
              জমা ৳১,৫০০
            </button>
            <button
              type="button"
              disabled={state.bankBalance <= 0}
              onClick={() => onBankWithdraw(state.bankBalance)}
              className="game-btn-press py-2 rounded-xl border-2 border-[#1E1B3A] bg-white disabled:bg-slate-200 disabled:text-slate-500 text-xs font-extrabold text-[#1E1B3A] cursor-pointer disabled:cursor-not-allowed"
            >
              সব তুলুন
            </button>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-teal-200 text-xs">
            <span className="font-bold text-slate-700 tabular-nums">
              ঋণ: {state.bankLoan > 0 ? <span className="text-rose-700">{formatTaka(state.bankLoan)}</span> : 'নেই'}
            </span>
            {state.bankLoan > 0 ? (
              <button
                type="button"
                disabled={state.money < state.bankLoan}
                onClick={onBankRepay}
                className="game-btn-press px-3.5 py-1.5 rounded-xl border-2 border-[#1E1B3A] bg-rose-500 disabled:bg-slate-200 text-white disabled:text-slate-500 text-xs font-extrabold cursor-pointer disabled:cursor-not-allowed"
              >
                ঋণ শোধ ({formatTaka(state.bankLoan)})
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onBankLoan(getMaxLoanLimit(state))}
                className="game-btn-press px-3.5 py-1.5 rounded-xl border-2 border-[#1E1B3A] bg-white hover:bg-amber-50 text-[#1E1B3A] text-xs font-extrabold cursor-pointer tabular-nums"
              >
                {formatTaka(getMaxLoanLimit(state))} ঋণ নিন
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

/* =========================================================
 * MORE TAB ("আরও") — Full Profile Hub, Banners, Grid & 4 Audio Toggles
 * ========================================================= */
export const MoreTab: React.FC<{
  state: GameState;
  userEmail: string | null;
  pwaInstallable: boolean;
  pwaInstalled: boolean;
  pwaIsIOS: boolean;
  onInstallPWA: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onRename: (name: string) => void;
  onUpdateAudio: (next: AudioSettings) => void;
  onChangeWeather: (w: WeatherType) => void;
  onOpenLevelModal: () => void;
  onOpenAchievements: () => void;
  onOpenDiary: () => void;
  onOpenHowToPlay: () => void;
  onOpenDonate: () => void;
  onOpenChat: () => void;
  onOpenBank: () => void;
  onOpenLeaderboard: (tab: 'points' | 'boss' | 'level' | 'weekly') => void;
  onResetGame: () => void;
  onExitGame: () => void;
}> = ({
  state,
  userEmail,
  pwaInstallable,
  pwaInstalled,
  pwaIsIOS,
  onInstallPWA,
  onSignIn,
  onSignOut,
  onRename,
  onUpdateAudio,
  onChangeWeather,
  onOpenLevelModal,
  onOpenAchievements,
  onOpenDiary,
  onOpenHowToPlay,
  onOpenDonate,
  onOpenChat,
  onOpenBank,
  onOpenLeaderboard,
  onResetGame,
  onExitGame,
}) => {
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState(state.playerName);
  const [confirmReset, setConfirmReset] = useState(false);
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  const currentRank = getRankForLevel(state.level);
  const points = getPlayerPoints(state);
  const maxLoan = getMaxLoanLimit(state);
  const badge = BADGE_META[getBadgeTierForLevel(state.level)];
  const xpNeed = xpNeededForLevel(state.level);
  const starNeed = starsNeededForLevel(state.level);
  const xpPct = Math.min(100, Math.round((state.xp / Math.max(1, xpNeed)) * 100));
  const unlockedAch = ACHIEVEMENTS.filter((a) => a.check(state)).length;
  const audio = state.audioSettings || {
    master: !state.muted,
    sfx: !state.muted,
    ambient: !state.muted,
    dialogue: !state.muted,
  };

  const toggleRow = (key: keyof AudioSettings, label: string, sub: string, icon: string) => {
    const on = audio[key];
    return (
      <div className="flex items-center justify-between gap-2 py-2 border-b border-slate-200/80 last:border-b-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="text-lg shrink-0">{icon}</span>
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-[#1E1B3A] leading-tight">{label}</p>
            <p className="text-[10px] text-slate-500 leading-tight">{sub}</p>
          </div>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={on}
          onClick={() => {
            const next = { ...audio, [key]: !on };
            onUpdateAudio(next);
          }}
          className={`w-12 h-7 rounded-full border-2 border-[#1E1B3A] p-0.5 transition-colors cursor-pointer shrink-0 ${
            on ? 'bg-[#16A34A]' : 'bg-slate-300'
          }`}
        >
          <span
            className={`block w-5 h-5 rounded-full bg-white border border-[#1E1B3A] transition-transform ${
              on ? 'translate-x-5' : 'translate-x-0'
            }`}
          />
        </button>
      </div>
    );
  };

  return (
    <div className="p-3 space-y-3 pb-7">
      <div className="flex items-center gap-2">
        <span className="text-lg">📒</span>
        <h2 className="font-display font-extrabold text-xl text-[#1E1B3A]">আমার খাতা</h2>
        <div className="rainbow-divider flex-1" />
      </div>

      {/* ─── আমার খাতা HERO PROFILE CARD ─── */}
      <div className="game-card bg-[#FAF6EC] p-3.5 space-y-3">
        <div className="flex items-start gap-3">
          <div className="w-14 h-14 rounded-full bg-sky-100 border-[3px] border-[#EC1D7B] ring-2 ring-white flex items-center justify-center text-3xl shrink-0">
            {badge.icon}
          </div>
          <div className="flex-1 min-w-0">
            {editingName ? (
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  maxLength={24}
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  className="flex-1 min-w-0 px-2 py-1 rounded-lg border-2 border-[#1E1B3A] bg-white text-sm font-bold text-[#1E1B3A]"
                />
                <button
                  type="button"
                  onClick={() => {
                    onRename(nameInput.trim() || 'কামলা ভাই');
                    setEditingName(false);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-[#16A34A] text-white border border-[#1E1B3A] text-xs font-extrabold cursor-pointer"
                >
                  <CheckIcon className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-1.5">
                <h3 className="font-display font-extrabold text-lg text-[#1E1B3A] truncate">
                  {state.playerName}
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setNameInput(state.playerName);
                    setEditingName(true);
                  }}
                  aria-label="নাম পরিবর্তন"
                  className="w-6 h-6 rounded-full bg-white border border-[#1E1B3A]/40 flex items-center justify-center cursor-pointer shrink-0"
                >
                  <Pencil className="w-3 h-3 text-[#1E1B3A]" />
                </button>
              </div>
            )}
            <p className="text-xs font-bold text-[#B9125E]">
              {currentRank.title} · ধাপ {toBn(currentRank.step)}/৭
            </p>
            <p className="text-[10.5px] font-semibold text-slate-600 truncate">
              {userEmail ? `গুগল: ${userEmail}` : 'গেস্ট মোড (লোকালে সেভ হচ্ছে)'}
            </p>
          </div>
          {userEmail ? (
            <button
              type="button"
              onClick={onSignOut}
              className="px-2.5 py-1 rounded-lg border border-slate-300 bg-white text-[10px] font-bold text-slate-700 cursor-pointer shrink-0"
            >
              লগআউট
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="game-btn-press px-2.5 py-1 rounded-lg border-2 border-[#1E1B3A] bg-[#FFD43B] text-[10px] font-extrabold text-[#1E1B3A] inline-flex items-center gap-1 cursor-pointer shrink-0"
            >
              <LogIn className="w-3 h-3" /> লগইন
            </button>
          )}
        </div>

        {/* 3 Live Stat Pills */}
        <div className="grid grid-cols-3 gap-2 text-center tabular-nums">
          <div className="rounded-xl border-2 border-[#1E1B3A] bg-white py-1.5 px-1">
            <p className="text-[10px] font-bold text-slate-500">পয়েন্ট</p>
            <p className="font-display font-extrabold text-sm text-[#1E1B3A]">{toBn(points)}</p>
          </div>
          <div className="rounded-xl border-2 border-[#1E1B3A] bg-white py-1.5 px-1">
            <p className="text-[10px] font-bold text-slate-500">সেরা স্কোর</p>
            <p className="font-display font-extrabold text-sm text-emerald-700">
              {toBn(state.bestScore)}
            </p>
          </div>
          <div className="rounded-xl border-2 border-[#1E1B3A] bg-white py-1.5 px-1">
            <p className="text-[10px] font-bold text-slate-500">মোট খেলা</p>
            <p className="font-display font-extrabold text-sm text-[#B9125E]">
              {toBn(state.totalJobsDone)}
            </p>
          </div>
        </div>

        {/* XP Bar + Level Modal trigger */}
        <div className="space-y-1.5 pt-0.5">
          <div className="flex items-center justify-between text-xs font-extrabold tabular-nums">
            <span className="flex items-center gap-1 text-[#1E1B3A]">
              <Sparkles className="w-3.5 h-3.5 text-purple-600" />
              লেভেল {toBn(state.level)} · {toBn(state.xp)}/{toBn(xpNeed)} অভিজ্ঞতা
            </span>
            <button
              type="button"
              onClick={onOpenLevelModal}
              className="text-[11px] font-extrabold text-[#EC1D7B] underline cursor-pointer"
            >
              কীভাবে বাড়ে?
            </button>
          </div>
          <div className="h-3 rounded-full bg-white border-2 border-[#1E1B3A] overflow-hidden p-[1px]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#7C3AED] to-[#EC1D7B]"
              style={{ width: `${Math.max(4, xpPct)}%` }}
            />
          </div>
          <p className="text-[10.5px] font-bold text-slate-600 tabular-nums">
            🎯 পরের লেভেলে যেতে: মোট {toBn(starNeed)}টি তারা (এখন {toBn(state.totalStars)})
          </p>
        </div>

        {/* Top Rank Banner */}
        <button
          type="button"
          onClick={() => onOpenLeaderboard('points')}
          className="w-full rounded-xl bg-[#1E1B3A] text-[#FFD43B] px-3 py-2 flex items-center justify-between text-xs font-extrabold cursor-pointer"
        >
          <span>🏆 র‍্যাঙ্কিং ও সেরা ১০ কামলা দেখুন</span>
          <span>→</span>
        </button>
      </div>

      {/* ─── ACTION BANNERS (Loan, PWA Install, Chat, Donate) ─── */}
      <div className="space-y-2">
        {/* Loan Banner */}
        <button
          type="button"
          onClick={onOpenBank}
          className="game-btn-press w-full rounded-2xl border-[2.5px] border-[#1E1B3A] bg-white p-3 flex items-center justify-between gap-2.5 text-left shadow-[0_3px_0_#1E1B3A] cursor-pointer"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-teal-100 border-2 border-[#1E1B3A] flex items-center justify-center shrink-0">
              <Landmark className="w-5 h-5 text-teal-800" />
            </div>
            <div className="min-w-0">
              <p className="font-display font-extrabold text-[15px] text-[#1E1B3A] leading-tight">
                মতিঝিল ব্যাংক লোন
              </p>
              <p className="text-[10.5px] font-bold text-slate-600 tabular-nums">
                {state.bankLoan > 0
                  ? `চলমান ঋণ: ${formatTaka(state.bankLoan)}`
                  : `সর্বোচ্চ ঋণ সীমা: ${formatTaka(maxLoan)}`}
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-lg bg-teal-100 border border-teal-600 text-[10.5px] font-extrabold text-teal-900 shrink-0">
            দেখুন
          </span>
        </button>

        {/* Green PWA Home Screen Install Card */}
        {!pwaInstalled && (
          <button
            type="button"
            onClick={() => {
              if (pwaInstallable) onInstallPWA();
              else if (pwaIsIOS) setShowIOSGuide(true);
              else setShowIOSGuide(true);
            }}
            className="game-btn-press w-full rounded-2xl border-[2.5px] border-[#1E1B3A] bg-gradient-to-r from-[#16A34A] to-[#22C55E] p-3 flex items-center justify-between gap-2.5 text-left text-white shadow-[0_3px_0_#1E1B3A] cursor-pointer"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-white text-emerald-700 border-2 border-[#1E1B3A] flex items-center justify-center shrink-0">
                <Smartphone className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="font-display font-extrabold text-[15px] leading-tight">
                  হোম স্ক্রিনে যোগ করুন
                </p>
                <p className="text-[10.5px] text-emerald-50 font-semibold">
                  অ্যাপের মতো এক ট্যাপে দ্রুত খেলুন!
                </p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-lg bg-[#FFD43B] border border-[#1E1B3A] text-[10.5px] font-extrabold text-[#1E1B3A] shrink-0">
              ইনস্টল
            </span>
          </button>
        )}

        {/* Hot-Pink Chat Banner */}
        <button
          type="button"
          onClick={onOpenChat}
          className="game-btn-press w-full rounded-2xl border-[2.5px] border-[#1E1B3A] bg-gradient-to-r from-[#EC1D7B] to-[#F43F8E] p-3 flex items-center justify-between gap-2.5 text-left text-white shadow-[0_3px_0_#1E1B3A] cursor-pointer"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white text-[#EC1D7B] border-2 border-[#1E1B3A] flex items-center justify-center shrink-0">
              <MessageCircle className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="font-display font-extrabold text-[15px] leading-tight">
                চ্যাট ও আড্ডাখানা
              </p>
              <p className="text-[10.5px] text-pink-100 font-semibold">
                কামলাদের সাথে গল্প ও ⚔️ চ্যালেঞ্জ!
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-lg bg-[#FFD43B] border border-[#1E1B3A] text-[10.5px] font-extrabold text-[#1E1B3A] shrink-0">
            ঢুকুন →
          </span>
        </button>

        {/* Amber Donate Banner */}
        <button
          type="button"
          onClick={onOpenDonate}
          className="game-btn-press w-full rounded-2xl border-[2.5px] border-[#1E1B3A] bg-gradient-to-r from-[#FEF3C7] to-[#FCD34D] p-3 flex items-center justify-between gap-2.5 text-left text-[#1E1B3A] shadow-[0_3px_0_#1E1B3A] cursor-pointer"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white border-2 border-[#1E1B3A] flex items-center justify-center shrink-0">
              <HeartHandshake className="w-5 h-5 text-[#D97706]" />
            </div>
            <div className="min-w-0">
              <p className="font-display font-extrabold text-[15px] leading-tight">দান করুন</p>
              <p className="text-[10.5px] font-bold text-amber-950 tabular-nums">
                মোট দান: {formatTaka(state.totalDonated)} · মানচিত্রে দানবীর সম্মান
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-lg bg-[#1E1B3A] text-[#FFD43B] text-[10.5px] font-extrabold shrink-0">
            দান
          </span>
        </button>
      </div>

      {/* ─── COMMUNITY CARDS (Weekly League & Hall of Fame) ─── */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => onOpenLeaderboard('weekly')}
          className="game-btn-press rounded-2xl border-[2.5px] border-[#1E1B3A] bg-[#EEF2FF] p-3 text-left shadow-[0_3px_0_#1E1B3A] cursor-pointer"
        >
          <Flame className="w-5 h-5 text-orange-500 mb-1" />
          <p className="font-display font-extrabold text-sm text-[#1E1B3A]">সাপ্তাহিক লিগ</p>
          <p className="text-[10px] font-bold text-slate-600">এই সপ্তাহের সেরা কারা</p>
        </button>

        <button
          type="button"
          onClick={() => onOpenLeaderboard('boss')}
          className="game-btn-press rounded-2xl border-[2.5px] border-[#1E1B3A] bg-[#FEF9C3] p-3 text-left shadow-[0_3px_0_#1E1B3A] cursor-pointer"
        >
          <Award className="w-5 h-5 text-amber-600 mb-1" />
          <p className="font-display font-extrabold text-sm text-[#1E1B3A]">হল অফ ফেম</p>
          <p className="text-[10px] font-bold text-slate-600">দ্রুততম ঢাকার বসরা</p>
        </button>
      </div>

      {/* ─── 2x3 DASHED QUICK GRID ─── */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={onOpenAchievements}
          className="game-btn-press rounded-2xl border-2 border-dashed border-[#1E1B3A]/65 bg-white p-3 flex items-center gap-2.5 text-left cursor-pointer"
        >
          <Trophy className="w-5 h-5 text-amber-500 shrink-0" />
          <div className="min-w-0">
            <p className="font-display font-extrabold text-xs text-[#1E1B3A]">অর্জন</p>
            <p className="text-[10px] font-bold text-emerald-700 tabular-nums">
              {toBn(unlockedAch)}/{toBn(ACHIEVEMENTS.length)} আনলক
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={onOpenDiary}
          className="game-btn-press rounded-2xl border-2 border-dashed border-[#1E1B3A]/65 bg-white p-3 flex items-center gap-2.5 text-left cursor-pointer"
        >
          <BookOpen className="w-5 h-5 text-sky-600 shrink-0" />
          <div className="min-w-0">
            <p className="font-display font-extrabold text-xs text-[#1E1B3A]">ডায়েরি</p>
            <p className="text-[10px] font-bold text-slate-500 tabular-nums">
              {toBn(state.logs.length)}টি ঘটনা
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onOpenLeaderboard('points')}
          className="game-btn-press rounded-2xl border-2 border-dashed border-[#1E1B3A]/65 bg-white p-3 flex items-center gap-2.5 text-left cursor-pointer"
        >
          <Star className="w-5 h-5 text-purple-600 shrink-0" />
          <div className="min-w-0">
            <p className="font-display font-extrabold text-xs text-[#1E1B3A]">লিডারবোর্ড</p>
            <p className="text-[10px] font-bold text-slate-500">সেরা ১০ কামলা</p>
          </div>
        </button>

        <button
          type="button"
          onClick={onOpenHowToPlay}
          className="game-btn-press rounded-2xl border-2 border-dashed border-[#1E1B3A]/65 bg-white p-3 flex items-center gap-2.5 text-left cursor-pointer"
        >
          <HelpCircle className="w-5 h-5 text-emerald-600 shrink-0" />
          <div className="min-w-0">
            <p className="font-display font-extrabold text-xs text-[#1E1B3A]">কীভাবে খেলবেন</p>
            <p className="text-[10px] font-bold text-slate-500">সহজ গাইড</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setConfirmReset(true)}
          className="game-btn-press rounded-2xl border-2 border-dashed border-rose-400 bg-rose-50/70 p-3 flex items-center gap-2.5 text-left cursor-pointer"
        >
          <RotateCcw className="w-5 h-5 text-rose-600 shrink-0" />
          <div className="min-w-0">
            <p className="font-display font-extrabold text-xs text-rose-800">নতুন করে শুরু</p>
            <p className="text-[10px] font-bold text-rose-600">রিসেট</p>
          </div>
        </button>

        <button
          type="button"
          onClick={onExitGame}
          className="game-btn-press rounded-2xl border-2 border-dashed border-[#1E1B3A]/50 bg-slate-50 p-3 flex items-center gap-2.5 text-left cursor-pointer"
        >
          <LogOut className="w-5 h-5 text-slate-700 shrink-0" />
          <div className="min-w-0">
            <p className="font-display font-extrabold text-xs text-[#1E1B3A]">বের হন</p>
            <p className="text-[10px] font-bold text-slate-500">মূল পাতায় ফিরুন</p>
          </div>
        </button>
      </div>

      {/* Inline Reset Confirmation */}
      {confirmReset && (
        <div className="game-card bg-rose-50 border-rose-600 p-3 space-y-2 text-center animate-pop-in">
          <p className="text-xs font-bold text-rose-800">
            সব টাকা, লেভেল ও ব্যবসা মুছে নতুন করে শুরু করবেন?
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="py-2 rounded-xl border-2 border-[#1E1B3A] bg-white text-xs font-bold cursor-pointer"
            >
              বাতিল
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmReset(false);
                onResetGame();
              }}
              className="py-2 rounded-xl border-2 border-[#1E1B3A] bg-rose-600 text-white text-xs font-bold cursor-pointer"
            >
              হ্যাঁ, মুছুন
            </button>
          </div>
        </div>
      )}

      {/* ─── 4 GRANULAR AUDIO TOGGLES + WEATHER ─── */}
      <div className="game-card bg-white p-3.5 space-y-1">
        <div className="flex items-center justify-between pb-1">
          <h3 className="font-display font-extrabold text-sm text-[#1E1B3A]">🔊 শব্দ ও আবহাওয়া</h3>
          {audio.master ? (
            <Volume2 className="w-4 h-4 text-emerald-600" />
          ) : (
            <VolumeX className="w-4 h-4 text-[#EC1D7B]" />
          )}
        </div>
        {toggleRow('master', 'সব শব্দ', 'এক ক্লিকে সব শব্দ চালু/বন্ধ', '🔊')}
        {toggleRow('sfx', 'ইফেক্ট', 'বাটন, কয়েন ও মিনি-গেম সাউন্ড', '🎮')}
        {toggleRow('ambient', 'গান আর রাস্তার আওয়াজ', 'বৃষ্টি, ট্রাফিক ও রিকশার ঘণ্টা', '🌧️')}
        {toggleRow('dialogue', 'ডায়ালগ', 'পথচারীদের কথার টুন শব্দ', '💬')}

        <div className="pt-2.5 flex items-center justify-between gap-2 border-t border-slate-200/80">
          <span className="text-xs font-extrabold text-[#1E1B3A]">আবহাওয়া</span>
          <div className="flex gap-1">
            {(
              [
                ['sunny', '☀️ রোদ'],
                ['cloudy', '☁️ মেঘ'],
                ['rainy', '🌧️ বৃষ্টি'],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => onChangeWeather(val)}
                className={`px-2 py-1 rounded-lg border text-[10.5px] font-bold cursor-pointer ${
                  state.weather === val
                    ? 'bg-[#1E1B3A] text-[#FFD43B] border-[#1E1B3A]'
                    : 'bg-white text-slate-700 border-slate-300'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* iOS / Manual Home Screen Guide Modal */}
      {showIOSGuide && (
        <div className="fixed inset-0 z-50 bg-[#15122B]/80 flex items-center justify-center p-4">
          <div className="w-full max-w-[340px] game-card bg-[#FAF6EC] p-4 space-y-3 animate-pop-in text-center">
            <p className="text-3xl">📲</p>
            <h3 className="font-display font-extrabold text-lg text-[#1E1B3A]">
              হোম স্ক্রিনে যেভাবে যোগ করবেন
            </h3>
            <p className="text-xs text-slate-700 leading-relaxed text-left bg-white rounded-xl border border-slate-200 p-3">
              ১. ব্রাউজারের <strong>Share</strong> বা <strong>⋮ Menu</strong> বাটনে ট্যাপ করুন।
              <br />
              ২. নিচে স্ক্রল করে <strong>Add to Home Screen</strong> / <strong>Install App</strong> বেছে নিন।
              <br />
              ৩. এখন অ্যাপের মতোই এক ট্যাপে কামলা খুলুন!
            </p>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="game-btn-press w-full py-2 rounded-xl bg-[#FFD43B] border-2 border-[#1E1B3A] text-xs font-extrabold text-[#1E1B3A] cursor-pointer"
            >
              বুঝেছি
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
