import React, { useMemo } from 'react';
import type { District, WeatherType } from '../game/types';
import { OUTFITS } from '../game/data';
import { getHourPeriod } from '../game/bn';

interface CitySceneProps {
  district: District;
  minuteOfDay: number;
  weather: WeatherType;
  hasUmbrella: boolean;
  outfitId: string;
  vehicleId: string;
  dialogueIndex: number;
  onNextDialogue: () => void;
}

export const CityScene: React.FC<CitySceneProps> = ({
  district,
  minuteOfDay,
  weather,
  hasUmbrella,
  outfitId,
  vehicleId,
  dialogueIndex,
  onNextDialogue,
}) => {
  const hour = Math.floor(((minuteOfDay % 1440) + 1440) % 1440 / 60);
  const { phase, isNight } = getHourPeriod(hour);
  const isRaining = weather === 'rainy';
  const outfit = OUTFITS.find((o) => o.id === outfitId) || OUTFITS[0];

  const skyGradient = useMemo(() => {
    if (isNight) {
      return isRaining
        ? 'linear-gradient(180deg, #1E2540 0%, #31395C 60%, #445075 100%)'
        : 'linear-gradient(180deg, #151A38 0%, #262E5C 60%, #3D417A 100%)';
    }
    if (phase === 'dawn') {
      return 'linear-gradient(180deg, #5B5887 0%, #C07A9E 55%, #F7B58C 100%)';
    }
    if (phase === 'afternoon') {
      return isRaining
        ? 'linear-gradient(180deg, #52627A 0%, #6D7D91 58%, #8B9BB0 100%)'
        : 'linear-gradient(180deg, #4BA3E3 0%, #7CC4F2 55%, #FDE2B8 100%)';
    }
    if (isRaining) {
      return 'linear-gradient(180deg, #536478 0%, #728296 55%, #8FA0B2 100%)';
    }
    if (weather === 'cloudy') {
      return 'linear-gradient(180deg, #748EA8 0%, #9BB1C7 60%, #C5D5E4 100%)';
    }
    return 'linear-gradient(180deg, #2FA4E7 0%, #7FD0F7 65%, #D9F2FC 100%)';
  }, [isNight, isRaining, phase, weather]);

  const dialogue = district.npcDialogues[dialogueIndex % district.npcDialogues.length];

  return (
    <div className="relative w-full h-[186px] overflow-hidden select-none border-b-[3px] border-[#1E1B3A] shrink-0">
      {/* Sky */}
      <div className="absolute inset-0" style={{ background: skyGradient }} />

      {/* Top rickshaw-art magenta zigzag scallop trim */}
      <div className="rickshaw-trim absolute top-0 left-0 right-0 z-20" />

      {/* Sun / Moon / Stars */}
      {isNight && !isRaining && (
        <div className="absolute inset-0 pointer-events-none">
          <div className="w-1 h-1 bg-yellow-100 rounded-full absolute top-5 left-12 opacity-80" />
          <div className="w-1.5 h-1.5 bg-white rounded-full absolute top-7 left-40 opacity-90" />
          <div className="w-1 h-1 bg-yellow-100 rounded-full absolute top-11 left-64 opacity-70" />
          <div className="w-1.5 h-1.5 bg-white rounded-full absolute top-6 right-16 opacity-85" />
          <div className="w-8 h-8 rounded-full bg-amber-100 shadow-[0_0_20px_rgba(255,248,200,0.6)] absolute top-5 right-8" />
        </div>
      )}
      {!isNight && !isRaining && weather === 'sunny' && (
        <div className="w-11 h-11 rounded-full bg-[#FFE066] border-2 border-amber-300/60 shadow-[0_0_28px_rgba(255,212,59,0.75)] absolute top-6 right-10" />
      )}

      {/* Drifting Clouds */}
      <svg
        viewBox="0 0 90 36"
        className="w-20 h-9 absolute top-5 left-0 animate-cloud pointer-events-none opacity-80"
        aria-hidden="true"
      >
        <path
          d="M15 30 H75 C84 30 86 18 76 16 C75 6 58 2 50 11 C42 2 24 6 22 17 C10 18 8 30 15 30 Z"
          fill={isRaining || isNight ? '#4B5568' : '#FFFFFF'}
        />
      </svg>

      {/* District Skyline SVG */}
      <svg
        viewBox="0 0 420 140"
        preserveAspectRatio="none"
        className="absolute bottom-[30px] left-0 w-full h-[130px] pointer-events-none"
        aria-hidden="true"
      >
        {district.skylineStyle === 'glass' && (
          <g>
            {/* Left modern glass tower */}
            <rect x="8" y="34" width="66" height="106" fill="#5CB8E4" stroke="#2D3748" strokeWidth="2.5" rx="2" />
            {[46, 62, 78, 94, 110].map((y) => (
              <line key={y} x1="10" y1={y} x2="72" y2={y} stroke="#E2F4FC" strokeWidth="2" opacity="0.6" />
            ))}
            <line x1="16" y1="36" x2="58" y2="132" stroke="#FFFFFF" strokeWidth="5" opacity="0.22" />
            {/* Center tall curved tower */}
            <path d="M168 138 V26 Q198 6 228 26 V138 Z" fill="#6EC2E9" stroke="#2D3748" strokeWidth="2.5" />
            {[36, 52, 68, 84, 100, 116].map((y) => (
              <line key={y} x1="170" y1={y} x2="226" y2={y} stroke={isNight ? '#FFE066' : '#E2F4FC'} strokeWidth="2" opacity={isNight ? '0.85' : '0.65'} />
            ))}
            {/* Middle small building */}
            <rect x="108" y="64" width="52" height="74" fill="#8CCCE8" stroke="#2D3748" strokeWidth="2.5" />
            <rect x="124" y="76" width="20" height="12" fill={isNight ? '#FFD43B' : '#FFFFFF'} opacity="0.55" />
            <rect x="124" y="96" width="20" height="12" fill={isNight ? '#FFD43B' : '#FFFFFF'} opacity="0.55" />
            {/* Right twin glass towers */}
            <rect x="242" y="42" width="60" height="96" fill="#4BA9DB" stroke="#2D3748" strokeWidth="2.5" rx="2" />
            {[54, 70, 86, 102, 118].map((y) => (
              <line key={y} x1="244" y1={y} x2="300" y2={y} stroke={isNight ? '#FFE066' : '#DFF5FE'} strokeWidth="2" opacity="0.6" />
            ))}
            <rect x="330" y="20" width="76" height="118" fill="#5CB8E4" stroke="#2D3748" strokeWidth="2.5" rx="2" />
            {[34, 52, 70, 88, 106].map((y) => (
              <line key={y} x1="332" y1={y} x2="404" y2={y} stroke="#E2F4FC" strokeWidth="2.5" opacity="0.5" />
            ))}
            <line x1="340" y1="22" x2="394" y2="128" stroke="#FFFFFF" strokeWidth="8" opacity="0.18" />
          </g>
        )}

        {district.skylineStyle === 'metro' && (
          <g>
            {/* Background apartments */}
            <rect x="14" y="40" width="54" height="98" fill="#CBD5E1" stroke="#2D3748" strokeWidth="2" />
            <rect x="92" y="55" width="48" height="83" fill="#94A3B8" stroke="#2D3748" strokeWidth="2" />
            <rect x="290" y="46" width="56" height="92" fill="#CBD5E1" stroke="#2D3748" strokeWidth="2" />
            {/* Elevated Metro Viaduct */}
            <rect x="0" y="68" width="420" height="12" fill="#64748B" stroke="#1E1B3A" strokeWidth="2" />
            <rect x="70" y="80" width="16" height="60" fill="#475569" stroke="#1E1B3A" strokeWidth="2" />
            <rect x="200" y="80" width="16" height="60" fill="#475569" stroke="#1E1B3A" strokeWidth="2" />
            <rect x="330" y="80" width="16" height="60" fill="#475569" stroke="#1E1B3A" strokeWidth="2" />
            {/* Animated MRT-6 Train */}
            <g className="animate-metro-glide">
              <rect x="95" y="42" width="190" height="26" rx="8" fill="#F8FAFC" stroke="#1E1B3A" strokeWidth="2.5" />
              <rect x="97" y="55" width="186" height="5" fill="#16A34A" />
              <rect x="97" y="60" width="186" height="3" fill="#DC2626" />
              {[110, 138, 166, 194, 222, 250].map((x) => (
                <rect key={x} x={x} y="47" width="18" height="7" rx="2" fill={isNight ? '#FFE066' : '#38BDF8'} />
              ))}
            </g>
          </g>
        )}

        {district.skylineStyle === 'old' && (
          <g>
            {/* Mughal Mosque Domes & Minarets */}
            <rect x="28" y="30" width="10" height="110" fill="#F4EAD5" stroke="#1E1B3A" strokeWidth="2" />
            <path d="M26 32 Q33 10 40 32 Z" fill="#16A34A" stroke="#1E1B3A" strokeWidth="2" />
            <rect x="44" y="68" width="128" height="72" fill="#FBF3DF" stroke="#1E1B3A" strokeWidth="2.5" />
            <path d="M62 68 Q108 18 154 68 Z" fill="#16A34A" stroke="#1E1B3A" strokeWidth="2.5" />
            <path d="M84 140 V100 Q108 82 132 100 V140 Z" fill="#3B2F2F" stroke="#1E1B3A" strokeWidth="2" />
            {/* Warm Heritage Houses */}
            <rect x="200" y="60" width="76" height="80" fill="#F59E0B" stroke="#1E1B3A" strokeWidth="2.5" />
            <rect x="284" y="48" width="90" height="92" fill="#EC4899" stroke="#1E1B3A" strokeWidth="2.5" />
            <rect x="218" y="78" width="16" height="22" rx="8" fill={isNight ? '#FFE066' : '#3B2F2F'} />
            <rect x="246" y="78" width="16" height="22" rx="8" fill={isNight ? '#FFE066' : '#3B2F2F'} />
            <rect x="304" y="66" width="18" height="24" rx="9" fill={isNight ? '#FFE066' : '#1E1B3A'} />
            <rect x="338" y="66" width="18" height="24" rx="9" fill={isNight ? '#FFE066' : '#1E1B3A'} />
          </g>
        )}

        {district.skylineStyle === 'river' && (
          <g>
            {/* Buriganga River */}
            <rect x="0" y="88" width="420" height="52" fill="#0EA5E9" />
            <path d="M0 100 Q40 94 80 100 T160 100 T240 100 T320 100 T400 100" fill="none" stroke="#BAE6FD" strokeWidth="2.5" />
            {/* Double-Decker River Launch */}
            <g className="animate-metro-glide">
              <path d="M120 92 L134 114 H284 L298 92 Z" fill="#DC2626" stroke="#1E1B3A" strokeWidth="2.5" />
              <rect x="142" y="70" width="136" height="22" fill="#FFFFFF" stroke="#1E1B3A" strokeWidth="2.5" />
              <rect x="160" y="50" width="96" height="20" fill="#F8FAFC" stroke="#1E1B3A" strokeWidth="2.5" />
              <rect x="196" y="34" width="14" height="16" fill="#FFD43B" stroke="#1E1B3A" strokeWidth="2" />
              {[154, 174, 194, 214, 234, 254].map((x) => (
                <rect key={x} x={x} y="76" width="11" height="8" fill={isNight ? '#FFE066' : '#38BDF8'} />
              ))}
            </g>
          </g>
        )}

        {(district.skylineStyle === 'market' ||
          district.skylineStyle === 'campus' ||
          district.skylineStyle === 'station' ||
          district.skylineStyle === 'studio' ||
          district.skylineStyle === 'bank') && (
          <g>
            {/* Colorful Dhaka street buildings */}
            <rect x="12" y="52" width="76" height="88" fill="#FBBF24" stroke="#1E1B3A" strokeWidth="2.5" />
            <rect x="96" y="32" width="84" height="108" fill={district.skylineStyle === 'bank' ? '#0D9488' : '#38BDF8'} stroke="#1E1B3A" strokeWidth="2.5" />
            <rect x="190" y="48" width="94" height="92" fill={district.skylineStyle === 'studio' ? '#6366F1' : '#F472B6'} stroke="#1E1B3A" strokeWidth="2.5" />
            <rect x="294" y="26" width="110" height="114" fill="#34D399" stroke="#1E1B3A" strokeWidth="2.5" />
            {/* Iconic landmark overlays */}
            {district.skylineStyle === 'station' && (
              <g>
                <path d="M168 140 V92 Q204 52 240 92 V140 Z" fill="#F8FAFC" stroke="#1E1B3A" strokeWidth="3" />
                <path d="M236 140 V92 Q272 52 308 92 V140 Z" fill="#F8FAFC" stroke="#1E1B3A" strokeWidth="3" />
                <rect x="200" y="106" width="76" height="34" fill="#1E1B3A" opacity="0.7" />
              </g>
            )}
            {district.skylineStyle === 'campus' && (
              <g>
                {/* Shaheed Minar silhouette */}
                <circle cx="238" cy="86" r="24" fill="#DC2626" opacity="0.9" />
                <rect x="198" y="88" width="6" height="52" fill="#FFFFFF" stroke="#1E1B3A" strokeWidth="1.5" />
                <rect x="212" y="72" width="6" height="68" fill="#FFFFFF" stroke="#1E1B3A" strokeWidth="1.5" />
                <rect x="228" y="54" width="20" height="86" fill="none" stroke="#FFFFFF" strokeWidth="5" />
                <rect x="256" y="72" width="6" height="68" fill="#FFFFFF" stroke="#1E1B3A" strokeWidth="1.5" />
                <rect x="270" y="88" width="6" height="52" fill="#FFFFFF" stroke="#1E1B3A" strokeWidth="1.5" />
              </g>
            )}
            {district.skylineStyle === 'studio' && (
              <g>
                <rect x="196" y="82" width="84" height="58" fill="#1E1B3A" stroke="#FFD43B" strokeWidth="2.5" rx="4" />
                <rect x="196" y="70" width="84" height="12" fill="#FFD43B" stroke="#1E1B3A" strokeWidth="2" />
                <line x1="210" y1="70" x2="220" y2="82" stroke="#1E1B3A" strokeWidth="4" />
                <line x1="234" y1="70" x2="244" y2="82" stroke="#1E1B3A" strokeWidth="4" />
                <line x1="258" y1="70" x2="268" y2="82" stroke="#1E1B3A" strokeWidth="4" />
                <text x="238" y="114" textAnchor="middle" fill="#FFD43B" fontSize="14" fontWeight="800">FDC</text>
              </g>
            )}
            {district.skylineStyle === 'bank' && (
              <g>
                {/* Shapla Chattar stylized lotus fountain */}
                <rect x="180" y="124" width="90" height="16" rx="4" fill="#38BDF8" stroke="#1E1B3A" strokeWidth="2" />
                <path d="M225 124 L208 98 L225 112 L242 98 Z" fill="#FFFFFF" stroke="#1E1B3A" strokeWidth="2" />
                <path d="M225 124 L198 110 L218 118 Z" fill="#FDE047" stroke="#1E1B3A" strokeWidth="1.5" />
                <path d="M225 124 L252 110 L232 118 Z" fill="#FDE047" stroke="#1E1B3A" strokeWidth="1.5" />
              </g>
            )}
            {/* Windows */}
            {[26, 52, 112, 144, 314, 352].map((x) => (
              <g key={x}>
                <rect x={x} y="66" width="16" height="14" rx="2" fill={isNight ? '#FFE066' : '#E0F2FE'} stroke="#1E1B3A" strokeWidth="1.5" />
                <rect x={x} y="90" width="16" height="14" rx="2" fill={isNight ? '#FFE066' : '#E0F2FE'} stroke="#1E1B3A" strokeWidth="1.5" />
              </g>
            ))}
          </g>
        )}

        {/* Palm trees matching Screenshot 1 */}
        <g>
          <path d="M52 140 Q48 112 44 92" stroke="#5C4033" strokeWidth="6" fill="none" />
          <path d="M44 92 Q20 82 14 98" stroke="#16A34A" strokeWidth="6" fill="none" strokeLinecap="round" />
          <path d="M44 92 Q64 78 76 94" stroke="#22C55E" strokeWidth="6" fill="none" strokeLinecap="round" />
          <path d="M44 92 Q32 70 50 68" stroke="#16A34A" strokeWidth="5.5" fill="none" strokeLinecap="round" />
        </g>
        <g>
          <path d="M356 140 Q360 108 364 90" stroke="#5C4033" strokeWidth="6" fill="none" />
          <path d="M364 90 Q340 78 332 95" stroke="#16A34A" strokeWidth="6" fill="none" strokeLinecap="round" />
          <path d="M364 90 Q386 76 398 92" stroke="#22C55E" strokeWidth="6" fill="none" strokeLinecap="round" />
          <path d="M364 90 Q356 68 374 68" stroke="#15803D" strokeWidth="5.5" fill="none" strokeLinecap="round" />
        </g>
        {/* Streetlamps */}
        <g>
          <path d="M128 140 V90 Q128 76 142 76" stroke="#1E1B3A" strokeWidth="3.5" fill="none" />
          <circle cx="144" cy="77" r="4" fill={isNight ? '#FFE066' : '#CBD5E1'} />
          <path d="M294 140 V90 Q294 76 280 76" stroke="#1E1B3A" strokeWidth="3.5" fill="none" />
          <circle cx="278" cy="77" r="4" fill={isNight ? '#FFE066' : '#CBD5E1'} />
        </g>
      </svg>

      {/* Road & Sidewalk */}
      <div className="absolute bottom-0 left-0 right-0 h-[36px] bg-[#3B3F4C] border-t-[3px] border-[#94A3B8]">
        {/* Dashed lane markings */}
        <div className="w-full h-full flex items-center justify-around px-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="w-8 h-1 rounded-full bg-white/75" />
          ))}
        </div>
        {/* Rain puddles */}
        {isRaining && (
          <>
            <div className="absolute bottom-1 left-12 w-12 h-2.5 rounded-full bg-sky-300/45 border border-sky-100/40" />
            <div className="absolute bottom-2 right-24 w-16 h-2.5 rounded-full bg-sky-300/35" />
          </>
        )}
      </div>

      {/* Walking Passerby NPCs */}
      <div className="absolute bottom-[20px] left-0 animate-walk-rtl pointer-events-none">
        <svg viewBox="0 0 36 48" className="w-8 h-11">
          <rect x="11" y="20" width="14" height="16" rx="4" fill="#334155" stroke="#1E1B3A" strokeWidth="2" />
          <circle cx="18" cy="12" r="7" fill="#D9A077" stroke="#1E1B3A" strokeWidth="2" />
          <path d="M11 11 Q18 3 25 11" fill="#1E1B3A" />
          <rect x="12" y="36" width="5" height="10" rx="2" fill="#1E293B" />
          <rect x="19" y="36" width="5" height="10" rx="2" fill="#1E293B" />
          <rect x="24" y="28" width="9" height="8" rx="1.5" fill="#92400E" stroke="#1E1B3A" strokeWidth="1.5" />
        </svg>
      </div>

      {/* Animated Dhaka Traffic Layer (behind player) */}
      {/* Green CNG Auto-Rickshaw */}
      <div className="absolute bottom-[10px] left-0 animate-drive-ltr pointer-events-none z-[5]">
        <svg viewBox="0 0 60 36" className="w-12 h-7">
          <path d="M6 26 V16 Q10 6 24 6 H44 Q52 8 54 18 V26 Z" fill="#16A34A" stroke="#1E1B3A" strokeWidth="2.5" />
          <rect x="20" y="11" width="18" height="9" rx="2" fill={isNight ? '#FFE066' : '#BAE6FD'} stroke="#1E1B3A" strokeWidth="1.8" />
          <rect x="42" y="11" width="8" height="9" rx="1.5" fill={isNight ? '#FFE066' : '#BAE6FD'} stroke="#1E1B3A" strokeWidth="1.5" />
          <rect x="6" y="21" width="48" height="3" fill="#FFD43B" />
          <circle cx="15" cy="27" r="5" fill="#1E293B" stroke="#E2E8F0" strokeWidth="1.5" />
          <circle cx="46" cy="27" r="5" fill="#1E293B" stroke="#E2E8F0" strokeWidth="1.5" />
          {isNight && <polygon points="54,20 72,16 72,26" fill="#FFE066" opacity="0.35" />}
        </svg>
      </div>

      {/* Colorful Rickshaw going right-to-left */}
      <div className="absolute bottom-[18px] left-0 animate-drive-rtl pointer-events-none z-[4]">
        <svg viewBox="0 0 62 40" className="w-12 h-8">
          <path d="M12 24 V10 Q22 4 32 10 L32 24 Z" fill="#EC1D7B" stroke="#1E1B3A" strokeWidth="2" />
          <path d="M14 24 H34 L48 28 H14 Z" fill="#0EA5E9" stroke="#1E1B3A" strokeWidth="2" />
          <circle cx="20" cy="29" r="7" fill="none" stroke="#1E1B3A" strokeWidth="2.5" />
          <circle cx="46" cy="29" r="7" fill="none" stroke="#1E1B3A" strokeWidth="2.5" />
          <circle cx="40" cy="14" r="4" fill="#D2956B" stroke="#1E1B3A" strokeWidth="1.5" />
          <line x1="40" y1="18" x2="42" y2="26" stroke="#16A34A" strokeWidth="4" />
        </svg>
      </div>

      {/* Red Dhaka Bus */}
      <div className="absolute bottom-[16px] left-0 animate-drive-ltr-slow pointer-events-none z-[3]">
        <svg viewBox="0 0 88 38" className="w-16 h-7 opacity-95">
          <rect x="2" y="4" width="84" height="24" rx="4" fill="#DC2626" stroke="#1E1B3A" strokeWidth="2.5" />
          <rect x="4" y="18" width="80" height="4" fill="#FFD43B" />
          {[10, 26, 42, 58, 72].map((x) => (
            <rect key={x} x={x} y="8" width="11" height="8" rx="1.5" fill={isNight ? '#FFE066' : '#E0F2FE'} stroke="#1E1B3A" strokeWidth="1.2" />
          ))}
          <circle cx="18" cy="29" r="5" fill="#1E293B" stroke="#E2E8F0" strokeWidth="1.5" />
          <circle cx="70" cy="29" r="5" fill="#1E293B" stroke="#E2E8F0" strokeWidth="1.5" />
        </svg>
      </div>

      {/* Player Vehicle (parked beside player if owned & equipped!) */}
      {vehicleId !== 'none' && (
        <div className="absolute bottom-[16px] left-[2px] z-[9] pointer-events-none">
          <span className="text-3xl drop-shadow-[0_2px_0_rgba(30,27,58,0.8)]">
            {vehicleId === 'car' ? '🚗' : vehicleId === 'bike' ? '🏍️' : '🚲'}
          </span>
        </div>
      )}

      {/* Player Character with "আপনি" badge, equipped outfit & umbrella if raining */}
      <div className="absolute bottom-[22px] left-12 z-10 flex flex-col items-center animate-bob">
        <span className="mb-1 px-2 py-0.5 rounded-full bg-[#EC1D7B] border-2 border-white text-white text-[10px] font-bold shadow">
          আপনি
        </span>
        <svg viewBox="0 0 56 64" className="w-12 h-14 overflow-visible">
          {/* Umbrella if raining (skipped if player owns private car!) */}
          {isRaining && vehicleId !== 'car' && (
            <g>
              <line x1="28" y1="36" x2="36" y2="10" stroke="#1E1B3A" strokeWidth="2.5" />
              <path
                d="M6 16 Q28 -6 50 16 Z"
                fill={hasUmbrella ? '#EC1D7B' : '#94A3B8'}
                stroke="#1E1B3A"
                strokeWidth="2.5"
              />
              <path
                d="M18 16 Q28 -2 38 16 Z"
                fill={hasUmbrella ? '#FF70AD' : '#CBD5E1'}
                opacity="0.7"
              />
            </g>
          )}
          {/* Body wearing equipped outfit */}
          <rect x="19" y="33" width="18" height="18" rx="4" fill={outfit.shirtColor} stroke="#1E1B3A" strokeWidth="2.5" />
          {/* Tie / scarf accent */}
          <path d="M26 33 L28 45 L30 33 Z" fill={outfit.scarfColor} />
          <rect x="18" y="33" width="5" height="17" fill={outfit.id === 'panjabi' ? '#15803D' : '#1E1B3A'} />
          <rect x="33" y="33" width="5" height="17" fill={outfit.id === 'panjabi' ? '#15803D' : '#1E1B3A'} />
          {/* Legs */}
          <rect x="20" y="51" width="6" height="11" rx="2" fill="#1E1B3A" />
          <rect x="30" y="51" width="6" height="11" rx="2" fill="#1E1B3A" />
          {/* Head */}
          <circle cx="28" cy="24" r="9" fill="#C68658" stroke="#1E1B3A" strokeWidth="2.5" />
          <path d="M19 22 Q28 11 37 22 Z" fill="#1E1B3A" />
          {/* Eyes or Sunglasses */}
          {outfit.hasSunglasses ? (
            <g>
              <rect x="21" y="21.5" width="6" height="4" rx="1" fill="#0F172A" stroke="#FFD43B" strokeWidth="0.9" />
              <rect x="29" y="21.5" width="6" height="4" rx="1" fill="#0F172A" stroke="#FFD43B" strokeWidth="0.9" />
              <line x1="27" y1="23" x2="29" y2="23" stroke="#FFD43B" strokeWidth="1" />
            </g>
          ) : (
            <>
              <circle cx="25" cy="24" r="1.4" fill="#1E1B3A" />
              <circle cx="31" cy="24" r="1.4" fill="#1E1B3A" />
            </>
          )}
          <path d="M25 28 Q28 30.5 31 28" stroke="#1E1B3A" strokeWidth="1.5" fill="none" strokeLinecap="round" />
        </svg>
      </div>

      {/* Animated Rain Streaks Overlay */}
      {isRaining && (
        <svg
          className="absolute inset-0 w-[130%] h-[130%] -left-[15%] -top-[15%] pointer-events-none opacity-45 animate-rain-layer"
          viewBox="0 0 240 160"
          aria-hidden="true"
        >
          {Array.from({ length: 42 }).map((_, i) => {
            const x = ((i * 37) % 240);
            const y = ((i * 29) % 160);
            return (
              <line
                key={i}
                x1={x}
                y1={y}
                x2={x - 10}
                y2={y + 22}
                stroke="#E2F1FF"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            );
          })}
        </svg>
      )}

      {/* Location Sign Badge (top-left, matching Screenshot 1) */}
      <div className="absolute top-3.5 left-3 z-20 bg-[#FFD43B] border-[2.5px] border-[#1E1B3A] rounded-xl px-3 py-1.5 shadow-[0_3px_0_#1E1B3A]">
        <div className="border border-dashed border-[#1E1B3A]/55 rounded-lg px-1.5 py-0.5 flex flex-col">
          <div className="flex items-center gap-1.5">
            <span className="text-base leading-none">{district.icon}</span>
            <span className="font-display font-extrabold text-[#1E1B3A] text-lg leading-none">
              {district.name}
            </span>
          </div>
          <span className="text-[11px] font-semibold text-[#1E1B3A]/85 leading-tight mt-0.5">
            📍 এখন এখানে আছেন
          </span>
        </div>
      </div>

      {/* Interactive NPC Speech Bubble ("পথচারী") */}
      <button
        type="button"
        onClick={onNextDialogue}
        title="নতুন কথা শুনুন"
        className="absolute bottom-2.5 right-2.5 z-20 max-w-[74%] flex items-end gap-1.5 text-left cursor-pointer group focus-visible:outline-none"
      >
        <div className="bg-white border-[2.5px] border-[#1E1B3A] rounded-2xl px-3 py-2 shadow-[0_3px_0_#1E1B3A] transition-transform group-active:scale-[0.98]">
          <p className="text-[11px] font-bold text-[#EC1D7B] leading-tight">পথচারী</p>
          <p className="text-[12.5px] font-semibold text-[#1E1B3A] leading-snug line-clamp-2">
            {dialogue}
          </p>
        </div>
        {/* Circular NPC avatar */}
        <div className="w-10 h-10 rounded-full bg-white border-[2.5px] border-[#1E1B3A] shadow-[0_2px_0_#1E1B3A] flex items-center justify-center shrink-0">
          <span className="text-lg">🧑‍💼</span>
        </div>
      </button>
    </div>
  );
};
