import React, { useMemo } from 'react';
import { DISTRICTS, DISTRICT_MAP, JOBS, getTransportOptions } from '../game/data';
import type { DistrictId, TransportOption, WeatherType } from '../game/types';
import { formatTaka, formatTimeBn, toBn } from '../game/bn';
import { X, Clock, Zap, Smile, AlertTriangle, CloudRain, Briefcase } from 'lucide-react';

interface DhakaMapProps {
  currentDistrict: DistrictId;
  selectedDistrict: DistrictId | null;
  money: number;
  energy: number;
  minuteOfDay: number;
  weather: WeatherType;
  hasCycle: boolean;
  equippedVehicleId: string;
  jobStars: Record<string, number>;
  donationsByDistrict?: Partial<Record<DistrictId, number>>;
  onSelectDistrict: (id: DistrictId | null) => void;
  onTravel: (to: DistrictId, option: TransportOption) => void;
}

const METRO_LINE: DistrictId[] = ['uttara', 'mirpur', 'karwan', 'tsc', 'motijheel'];

const ROAD_PAIRS: [DistrictId, DistrictId][] = [
  ['uttara', 'mirpur'],
  ['uttara', 'gulshan'],
  ['uttara', 'karwan'],
  ['mirpur', 'gabtoli'],
  ['mirpur', 'karwan'],
  ['mirpur', 'newmarket'],
  ['gulshan', 'karwan'],
  ['gulshan', 'fdc'],
  ['gulshan', 'kamalapur'],
  ['gabtoli', 'karwan'],
  ['gabtoli', 'newmarket'],
  ['karwan', 'fdc'],
  ['karwan', 'tsc'],
  ['karwan', 'newmarket'],
  ['fdc', 'kamalapur'],
  ['fdc', 'tsc'],
  ['kamalapur', 'motijheel'],
  ['newmarket', 'tsc'],
  ['newmarket', 'olddhaka'],
  ['tsc', 'motijheel'],
  ['tsc', 'olddhaka'],
  ['tsc', 'sadarghat'],
  ['motijheel', 'sadarghat'],
  ['olddhaka', 'sadarghat'],
];

function curvedRoadPath(a: { mapX: number; mapY: number }, b: { mapX: number; mapY: number }, seed: number): string {
  const mx = (a.mapX + b.mapX) / 2;
  const my = (a.mapY + b.mapY) / 2;
  const dx = b.mapX - a.mapX;
  const dy = b.mapY - a.mapY;
  const bend = (seed % 2 === 0 ? 1 : -1) * 14;
  const len = Math.max(1, Math.hypot(dx, dy));
  const cx = mx + (-dy / len) * bend;
  const cy = my + (dx / len) * bend;
  return `M ${a.mapX} ${a.mapY} Q ${cx} ${cy} ${b.mapX} ${b.mapY}`;
}

// BFS shortest hop count between districts
function getStopCount(from: DistrictId, to: DistrictId): number {
  if (from === to) return 0;
  const visited = new Set<DistrictId>([from]);
  const queue: [DistrictId, number][] = [[from, 0]];
  while (queue.length > 0) {
    const [cur, d] = queue.shift()!;
    for (const n of DISTRICT_MAP[cur].neighbors) {
      if (n === to) return d + 1;
      if (!visited.has(n)) {
        visited.add(n);
        queue.push([n, d + 1]);
      }
    }
  }
  return 1;
}

export const DhakaMap: React.FC<DhakaMapProps> = ({
  currentDistrict,
  selectedDistrict,
  money,
  energy,
  minuteOfDay,
  weather,
  hasCycle,
  equippedVehicleId,
  jobStars,
  donationsByDistrict,
  onSelectDistrict,
  onTravel,
}) => {
  const jobCountByDistrict = useMemo(() => {
    const counts: Record<string, { total: number; mastered: number }> = {};
    for (const d of DISTRICTS) counts[d.id] = { total: 0, mastered: 0 };
    for (const j of JOBS) {
      counts[j.districtId].total += 1;
      if ((jobStars[j.id] || 0) >= 3) counts[j.districtId].mastered += 1;
    }
    return counts;
  }, [jobStars]);

  const transportOptions = useMemo(() => {
    if (!selectedDistrict || selectedDistrict === currentDistrict) return [];
    return getTransportOptions(currentDistrict, selectedDistrict, hasCycle, weather, equippedVehicleId);
  }, [currentDistrict, selectedDistrict, hasCycle, weather, equippedVehicleId]);

  const stopCount = useMemo(() => {
    if (!selectedDistrict || selectedDistrict === currentDistrict) return 0;
    return getStopCount(currentDistrict, selectedDistrict);
  }, [currentDistrict, selectedDistrict]);

  const metroPathD = useMemo(() => {
    return METRO_LINE.map((id, i) => {
      const d = DISTRICT_MAP[id];
      return `${i === 0 ? 'M' : 'L'} ${d.mapX} ${d.mapY}`;
    }).join(' ');
  }, []);

  const src = DISTRICT_MAP[currentDistrict];
  const dst = selectedDistrict ? DISTRICT_MAP[selectedDistrict] : null;
  const destJobs = selectedDistrict ? jobCountByDistrict[selectedDistrict].total : 0;

  return (
    <div className="h-full overflow-y-auto kamla-scroll bg-[#F4F0E3] p-3 space-y-3 pb-6">
      {/* Header with Rainbow Divider */}
      <div className="flex items-center gap-2">
        <span className="text-lg">🗺️</span>
        <h2 className="font-display font-extrabold text-xl text-[#1E1B3A] whitespace-nowrap">
          ঢাকার মানচিত্র
        </h2>
        <div className="rainbow-divider flex-1" />
      </div>

      {/* Interactive Dhaka Board Map Card */}
      <div className="game-card bg-[#DFECC8] p-1.5 overflow-hidden relative">
        <svg
          viewBox="0 0 400 376"
          className="w-full h-auto max-h-[380px] select-none block mx-auto"
          role="img"
          aria-label="ঢাকা শহরের মানচিত্র"
        >
          {/* Base city land */}
          <rect x="0" y="0" width="400" height="376" fill="#E3EFCF" rx="14" />

          {/* Subtle cream Dhaka city blocks */}
          {[
            [48, 22, 26, 14], [90, 26, 30, 12], [248, 28, 34, 14], [300, 38, 28, 16],
            [140, 74, 28, 14], [218, 86, 26, 12], [258, 130, 30, 14], [344, 152, 28, 16],
            [92, 148, 24, 12], [22, 242, 26, 14], [120, 224, 24, 12], [306, 242, 28, 12],
            [334, 272, 26, 16], [56, 308, 26, 14], [296, 330, 34, 14],
          ].map(([x, y, w, h], i) => (
            <rect
              key={i}
              x={x}
              y={y}
              width={w}
              height={h}
              rx="3"
              fill="#F3F0D9"
              stroke="#C9CFAF"
              strokeWidth="1.2"
            />
          ))}

          {/* Turag River (left edge) & Buriganga River (bottom) */}
          <path
            d="M 0 0 L 28 0 Q 38 110 24 210 Q 14 295 44 335 Q 80 356 260 354 Q 340 352 400 326 L 400 376 L 0 376 Z"
            fill="#66CDF2"
          />
          <path
            d="M 0 0 L 18 0 Q 26 110 14 210 Q 4 300 38 342 Q 80 366 265 364 Q 345 362 400 338 L 400 376 L 0 376 Z"
            fill="#47BAE8"
          />
          {/* Gulshan Lake strip on right */}
          <path
            d="M 342 82 Q 372 108 358 178 Q 350 202 368 232"
            fill="none"
            stroke="#59C4EE"
            strokeWidth="18"
            strokeLinecap="round"
          />
          <text
            x="14"
            y="220"
            fill="#0C5470"
            fontSize="11"
            fontWeight="700"
            transform="rotate(-86 14 220)"
            opacity="0.7"
          >
            তুরাগ
          </text>
          <text x="190" y="368" fill="#0C5470" fontSize="11" fontWeight="700" opacity="0.75">
            বুড়িগঙ্গা
          </text>

          {/* Compass Rose (top-right) */}
          <g transform="translate(366, 34)">
            <circle r="19" fill="#FAF6EC" stroke="#1E1B3A" strokeWidth="2" opacity="0.94" />
            <polygon points="0,-13 4,-2 0,0 -4,-2" fill="#EC1D7B" />
            <polygon points="0,13 4,2 0,0 -4,2" fill="#1E1B3A" />
            <text y="-2" textAnchor="middle" fill="#1E1B3A" fontSize="7" fontWeight="900">
              উ
            </text>
            <text x="11" y="2.5" textAnchor="middle" fill="#64748B" fontSize="6" fontWeight="800">
              পূ
            </text>
            <text x="-11" y="2.5" textAnchor="middle" fill="#64748B" fontSize="6" fontWeight="800">
              প
            </text>
            <text y="16" textAnchor="middle" fill="#64748B" fontSize="6" fontWeight="800">
              দ
            </text>
          </g>

          {/* Lush Green Parks */}
          <rect x="44" y="84" width="44" height="44" rx="14" fill="#90D676" stroke="#1E1B3A" strokeWidth="1.5" />
          <circle cx="58" cy="100" r="6" fill="#22A84A" />
          <circle cx="74" cy="106" r="5" fill="#16803A" />
          <circle cx="62" cy="116" r="5" fill="#22A84A" />

          <circle cx="212" cy="300" r="18" fill="#90D676" stroke="#1E1B3A" strokeWidth="1.5" />
          <circle cx="206" cy="296" r="5.5" fill="#22A84A" />
          <circle cx="219" cy="303" r="5" fill="#16803A" />

          {/* Road network */}
          {ROAD_PAIRS.map(([aId, bId], idx) => {
            const dStr = curvedRoadPath(DISTRICT_MAP[aId], DISTRICT_MAP[bId], idx);
            return (
              <g key={`${aId}-${bId}`}>
                <path d={dStr} fill="none" stroke="#475569" strokeWidth="11" strokeLinecap="round" />
                <path d={dStr} fill="none" stroke="#64748B" strokeWidth="8" strokeLinecap="round" />
                <path
                  d={dStr}
                  fill="none"
                  stroke="#FDE68A"
                  strokeWidth="1.6"
                  strokeDasharray="5 5"
                  strokeLinecap="round"
                />
              </g>
            );
          })}

          {/* MRT Line-6 Metro Rail Track */}
          <path
            d={metroPathD}
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="7"
            strokeLinejoin="round"
            strokeLinecap="round"
            opacity="0.9"
          />
          <path
            d={metroPathD}
            fill="none"
            stroke="#16A34A"
            strokeWidth="4.5"
            strokeDasharray="7 5"
            strokeLinejoin="round"
            strokeLinecap="round"
          />

          {/* Pink dashed preview path when a destination is selected */}
          {dst && dst.id !== src.id && (
            <line
              x1={src.mapX}
              y1={src.mapY}
              x2={dst.mapX}
              y2={dst.mapY}
              stroke="#EC1D7B"
              strokeWidth="4.5"
              strokeDasharray="7 5"
              strokeLinecap="round"
              opacity="0.9"
            />
          )}

          {/* District Nodes */}
          {DISTRICTS.map((d) => {
            const isCurrent = d.id === currentDistrict;
            const isSelected = d.id === selectedDistrict;
            const stats = jobCountByDistrict[d.id];
            const isMastered = stats.total > 0 && stats.mastered > 0;

            return (
              <g
                key={d.id}
                transform={`translate(${d.mapX}, ${d.mapY})`}
                onClick={() => onSelectDistrict(isCurrent ? null : d.id)}
                className="cursor-pointer"
                role="button"
                aria-label={`${d.name} - ${stats.total}টি কাজ`}
              >
                {(isCurrent || isSelected) && (
                  <circle r="29" fill={isCurrent ? '#FFD43B' : '#EC1D7B'} opacity="0.35" />
                )}

                <circle
                  r={isCurrent ? 22 : 19}
                  fill={isCurrent ? '#FFD43B' : '#FFFFFF'}
                  stroke={isSelected ? '#EC1D7B' : isCurrent ? '#EC1D7B' : '#1E1B3A'}
                  strokeWidth={isCurrent || isSelected ? 3.5 : 2.5}
                />

                <text y="7" textAnchor="middle" fontSize={isCurrent ? '21' : '18'}>
                  {d.icon}
                </text>

                {d.hasMetro && (
                  <g transform="translate(-16, 6)">
                    <circle r="7.5" fill="#16A34A" stroke="#FFFFFF" strokeWidth="1.5" />
                    <text y="3.5" textAnchor="middle" fontSize="8.5">
                      🚆
                    </text>
                  </g>
                )}

                {isMastered ? (
                  <text x="-18" y="-12" fontSize="14">
                    👑
                  </text>
                ) : (donationsByDistrict?.[d.id] || 0) >= 1000 ? (
                  <text x="-19" y="-12" fontSize="13">
                    🫶
                  </text>
                ) : null}

                <g transform="translate(15, -14)">
                  <circle r="9" fill="#16A34A" stroke="#FFFFFF" strokeWidth="1.8" />
                  <text y="3.5" textAnchor="middle" fill="#FFFFFF" fontSize="10" fontWeight="800">
                    {toBn(stats.total)}
                  </text>
                </g>

                {isSelected ? (
                  <g transform="translate(0, 29)">
                    <rect x="-42" y="-10" width="84" height="26" rx="11" fill="#EC1D7B" stroke="#FFFFFF" strokeWidth="2" />
                    <text y="2" textAnchor="middle" fill="#FFFFFF" fontSize="11.5" fontWeight="800">
                      {d.name}
                    </text>
                    <text y="12.5" textAnchor="middle" fill="#FFE4F1" fontSize="8.5" fontWeight="700">
                      যাবেন এখানে?
                    </text>
                  </g>
                ) : isCurrent ? (
                  <g transform="translate(0, 29)">
                    <rect x="-40" y="-9" width="80" height="25" rx="10" fill="#1E1B3A" stroke="#FFD43B" strokeWidth="1.8" />
                    <text y="2" textAnchor="middle" fill="#FFD43B" fontSize="11" fontWeight="800">
                      {d.name}
                    </text>
                    <text y="12" textAnchor="middle" fill="#FFFFFF" fontSize="8" fontWeight="600">
                      আপনি এখানে
                    </text>
                  </g>
                ) : (
                  <g transform="translate(0, 27)">
                    <rect
                      x={-(d.name.length * 4.2 + 10)}
                      y="-8.5"
                      width={d.name.length * 8.4 + 20}
                      height="17"
                      rx="8"
                      fill="#FFFFFF"
                      stroke="#1E1B3A"
                      strokeWidth="1.8"
                    />
                    <text y="4" textAnchor="middle" fill="#1E1B3A" fontSize="10.5" fontWeight="800">
                      {d.name}
                    </text>
                  </g>
                )}

                {isCurrent && (
                  <text x="14" y="-22" fontSize="16">
                    🧍
                  </text>
                )}
              </g>
            );
          })}
        </svg>

        <div className="px-2.5 py-1.5 bg-[#1E1B3A]/92 rounded-xl text-indigo-100 text-[11px] flex items-center justify-between gap-2 mt-1">
          <span>যেকোনো এলাকায় ট্যাপ করে যাতায়াত বেছে নিন</span>
          <span className="text-[#FFD43B] font-semibold whitespace-nowrap">🚆 মেট্রো রুট</span>
        </div>
      </div>

      {/* Selected Route Summary & Transport Options */}
      {dst && dst.id !== src.id ? (
        <div className="space-y-3 animate-pop-in">
          {/* Route Summary Card */}
          <div className="game-card bg-[#FAF6EC] p-3 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="font-display font-extrabold text-base text-[#1E1B3A]">
                    {src.icon} {src.name}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-[#FFD43B] border border-[#1E1B3A] text-[10px] font-extrabold text-[#1E1B3A] tabular-nums">
                    → {toBn(stopCount)} স্টপ →
                  </span>
                  <span className="font-display font-extrabold text-base text-[#B9125E]">
                    {dst.icon} {dst.name}
                  </span>
                </div>
                <p className="text-[11.5px] text-slate-600 mt-0.5">{dst.tagline}</p>
              </div>
              <button
                type="button"
                onClick={() => onSelectDistrict(null)}
                aria-label="বন্ধ করুন"
                className="w-7 h-7 rounded-full bg-slate-200 hover:bg-slate-300 flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4 text-[#1E1B3A]" />
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 bg-emerald-50 border-2 border-emerald-600 rounded-xl px-3 py-1.5 text-xs font-bold text-emerald-900">
              <span className="flex items-center gap-1.5 tabular-nums">
                <Briefcase className="w-4 h-4 text-emerald-700" />
                {dst.name}-এ {toBn(destJobs)}টি কাজ আছে
              </span>
              {src.hasMetro && dst.hasMetro && (
                <span className="text-[10.5px] font-extrabold text-emerald-700">
                  🚆 মেট্রো চালু
                </span>
              )}
            </div>
          </div>

          {/* Transport Picker Header */}
          <div className="flex items-center gap-2 pt-0.5">
            <span className="text-base">🛺</span>
            <h3 className="font-display font-extrabold text-lg text-[#1E1B3A] whitespace-nowrap">
              কীভাবে যাবেন?
            </h3>
            <div className="rainbow-divider flex-1" />
          </div>

          {/* Transport Option Cards */}
          <div className="space-y-2">
            {transportOptions.map((opt) => {
              const cantAfford = money < opt.cost;
              const tooTired = energy < opt.energyCost;
              const disabled = cantAfford || tooTired;
              const arrivalMin = (minuteOfDay + opt.minutes) % 1440;

              return (
                <div
                  key={opt.id}
                  className={`game-card p-3 flex items-center gap-2.5 ${
                    opt.metroOnly
                      ? 'bg-emerald-50/90 border-emerald-700'
                      : opt.id === 'own_vehicle'
                        ? 'bg-amber-50/85'
                        : 'bg-white'
                  }`}
                >
                  <div className="w-11 h-11 rounded-2xl bg-[#FAF6EC] border-2 border-[#1E1B3A] flex items-center justify-center text-2xl shrink-0">
                    {opt.icon}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <h4 className="font-display font-extrabold text-[15px] text-[#1E1B3A] leading-tight">
                        {opt.name}
                      </h4>
                      {opt.isCheapest && (
                        <span className="px-1.5 py-0.5 rounded-md bg-emerald-100 border border-emerald-600 text-[9.5px] font-extrabold text-emerald-800 whitespace-nowrap">
                          সবচেয়ে সস্তা
                        </span>
                      )}
                      {opt.isFastest && (
                        <span className="px-1.5 py-0.5 rounded-md bg-sky-100 border border-sky-600 text-[9.5px] font-extrabold text-sky-800 whitespace-nowrap">
                          সবচেয়ে দ্রুত
                        </span>
                      )}
                    </div>

                    <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] font-bold text-slate-700 tabular-nums">
                      <span className={opt.cost === 0 ? 'text-emerald-700' : 'text-[#B9125E]'}>
                        {opt.cost === 0 ? 'ফ্রি' : formatTaka(opt.cost)}
                      </span>
                      <span className="inline-flex items-center gap-0.5">
                        <Clock className="w-3 h-3 text-slate-500" /> {toBn(opt.minutes)} মি.
                      </span>
                      <span className="inline-flex items-center gap-0.5 text-amber-700">
                        <Zap className="w-3 h-3" /> -{toBn(opt.energyCost)}
                      </span>
                      <span className="inline-flex items-center gap-0.5 text-sky-700">
                        <Smile className="w-3 h-3" />
                        {opt.moodDelta >= 0 ? `+${toBn(opt.moodDelta)}` : toBn(opt.moodDelta)}
                      </span>
                    </div>

                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      {opt.trafficRisk && (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-400 text-[9.5px] font-bold">
                          <AlertTriangle className="w-2.5 h-2.5" /> জ্যামের ভয়
                        </span>
                      )}
                      {opt.rainSurge && (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-sky-100 text-sky-900 border border-sky-400 text-[9.5px] font-bold">
                          <CloudRain className="w-2.5 h-2.5" /> বৃষ্টিতে বাড়তি
                        </span>
                      )}
                    </div>

                    <p className="text-[10.5px] text-slate-600 mt-1 tabular-nums">
                      পৌঁছাবেন মোটামুটি <strong className="text-[#1E1B3A]">{formatTimeBn(arrivalMin)}</strong> · {opt.note}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => onTravel(dst.id, opt)}
                    className={`game-btn-press px-3.5 py-2.5 rounded-xl border-2 border-[#1E1B3A] text-xs font-extrabold shadow-[0_2px_0_#1E1B3A] shrink-0 whitespace-nowrap ${
                      disabled
                        ? 'bg-slate-200 text-slate-500 cursor-not-allowed opacity-70'
                        : 'bg-[#EC1D7B] hover:bg-pink-600 text-white cursor-pointer'
                    }`}
                  >
                    চলুন
                  </button>
                </div>
              );
            })}
          </div>

          <p className="text-[11px] text-slate-600 bg-white/80 border border-slate-300 border-dashed rounded-xl p-2.5 text-center leading-snug">
            💡 ব্যস্ত সময়ে বা বৃষ্টিতে রাস্তায় জ্যাম ও ভাড়া দুটোই বাড়তে পারে। মেট্রোরেল সবসময় জ্যামমুক্ত!
          </p>
        </div>
      ) : (
        /* Quick District Jump Chips when nothing is selected */
        <div className="game-card bg-[#FAF6EC] p-3 space-y-2">
          <p className="text-xs font-bold text-[#1E1B3A]">
            কোনো এলাকা বেছে নিন — ভাড়া ও সময় সাথে সাথে দেখুন:
          </p>
          <div className="flex flex-wrap gap-1.5">
            {DISTRICTS.filter((d) => d.id !== currentDistrict).map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => onSelectDistrict(d.id)}
                className="game-btn-press px-2.5 py-1.5 rounded-xl bg-white hover:bg-amber-50 border-2 border-[#1E1B3A] text-[11.5px] font-bold text-[#1E1B3A] cursor-pointer shadow-[0_2px_0_#1E1B3A]"
              >
                {d.icon} {d.name}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
