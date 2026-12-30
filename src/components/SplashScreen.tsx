import React from 'react';
import { VolumeX, Play } from 'lucide-react';
import { formatTaka, toBn } from '../game/bn';

interface SplashScreenProps {
  hasSavedGame: boolean;
  savedMoney: number;
  savedDay: number;
  savedLevel: number;
  onStart: (muted: boolean) => void;
}

function RickshawFlower({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      {/* Green leaves */}
      <ellipse cx="16" cy="48" rx="11" ry="5" transform="rotate(-35 16 48)" fill="#16A34A" stroke="#1E1B3A" strokeWidth="2.5" />
      <ellipse cx="48" cy="48" rx="11" ry="5" transform="rotate(35 48 48)" fill="#16A34A" stroke="#1E1B3A" strokeWidth="2.5" />
      {/* Colorful petals */}
      <circle cx="32" cy="14" r="8" fill="#EC1D7B" stroke="#1E1B3A" strokeWidth="2.5" />
      <circle cx="48" cy="24" r="8" fill="#FFD43B" stroke="#1E1B3A" strokeWidth="2.5" />
      <circle cx="44" cy="42" r="8" fill="#24B0E6" stroke="#1E1B3A" strokeWidth="2.5" />
      <circle cx="20" cy="42" r="8" fill="#EC1D7B" stroke="#1E1B3A" strokeWidth="2.5" />
      <circle cx="16" cy="24" r="8" fill="#24B0E6" stroke="#1E1B3A" strokeWidth="2.5" />
      {/* Center */}
      <circle cx="32" cy="30" r="10" fill="#FFD43B" stroke="#1E1B3A" strokeWidth="2.5" />
      <circle cx="32" cy="30" r="4.5" fill="#EC1D7B" />
    </svg>
  );
}

export const SplashScreen: React.FC<SplashScreenProps> = ({
  hasSavedGame,
  savedMoney,
  savedDay,
  savedLevel,
  onStart,
}) => {
  return (
    <div className="min-h-full w-full bg-kamla-dots flex flex-col items-center justify-center px-6 py-10 relative overflow-hidden">
      {/* Subtle decorative corner rickshaw rays */}
      <div
        className="pointer-events-none absolute -top-24 -left-24 w-64 h-64 rounded-full opacity-15"
        style={{ background: 'radial-gradient(circle, #FFD43B 0%, transparent 70%)' }}
      />
      <div
        className="pointer-events-none absolute -bottom-24 -right-24 w-72 h-72 rounded-full opacity-15"
        style={{ background: 'radial-gradient(circle, #EC1D7B 0%, transparent 70%)' }}
      />

      {/* Rickshaw-Art Arch Logo */}
      <div className="relative flex flex-col items-center animate-pop-in w-full max-w-[340px]">
        <div className="relative w-full flex items-center justify-center">
          <svg
            viewBox="0 0 320 155"
            className="w-full max-w-[310px] drop-shadow-[0_10px_24px_rgba(0,0,0,0.45)]"
            role="img"
            aria-label="কামলা লোগো"
          >
            {/* Outer dark navy + yellow dome */}
            <path
              d="M 18 128 C 18 32, 85 12, 160 12 C 235 12, 302 32, 302 128 Z"
              fill="#1E1B3A"
              stroke="#FFD43B"
              strokeWidth="6"
            />
            {/* Inner emerald green dome */}
            <path
              d="M 28 124 C 28 42, 88 22, 160 22 C 232 22, 292 42, 292 124 Z"
              fill="#159A43"
            />
            {/* Inner sky-blue half arc */}
            <path
              d="M 62 124 C 62 72, 108 58, 160 58 C 212 58, 258 72, 258 124 Z"
              fill="#00A6E6"
            />
            {/* Small rickshaw dots along top arch */}
            <circle cx="95" cy="40" r="3" fill="#FFD43B" />
            <circle cx="160" cy="30" r="3" fill="#FFD43B" />
            <circle cx="225" cy="40" r="3" fill="#FFD43B" />

            {/* 3D offset hot-pink shadow for কামলা */}
            <text
              x="164"
              y="108"
              textAnchor="middle"
              fontFamily="'Baloo Da 2', 'Hind Siliguri', sans-serif"
              fontWeight="800"
              fontSize="74"
              fill="#EC1D7B"
              stroke="#1E1B3A"
              strokeWidth="8"
              strokeLinejoin="round"
              paintOrder="stroke fill"
            >
              কামলা
            </text>
            {/* Golden foreground কামলা */}
            <text
              x="159"
              y="103"
              textAnchor="middle"
              fontFamily="'Baloo Da 2', 'Hind Siliguri', sans-serif"
              fontWeight="800"
              fontSize="74"
              fill="#FFD43B"
              stroke="#1E1B3A"
              strokeWidth="5"
              strokeLinejoin="round"
              paintOrder="stroke fill"
            >
              কামলা
            </text>
          </svg>

          {/* Left & Right Rickshaw Folk Flowers */}
          <RickshawFlower className="w-14 h-14 absolute -left-1 bottom-2 -rotate-12" />
          <RickshawFlower className="w-14 h-14 absolute -right-1 bottom-2 rotate-12" />
        </div>

        {/* Folded Hot-Pink Ribbon Banner */}
        <div className="relative -mt-4 w-[94%] flex items-center justify-center">
          {/* Left & Right Ribbon Tails */}
          <div
            className="w-5 h-10 bg-[#B9125E] border-2 border-[#1E1B3A] -mr-2 translate-y-2"
            style={{ clipPath: 'polygon(0 0, 100% 0, 100% 100%, 0 100%, 35% 50%)' }}
          />
          <div className="flex-1 bg-[#EC1D7B] border-[3px] border-[#1E1B3A] rounded-md py-2 px-4 text-center shadow-[0_4px_0_#1E1B3A] z-10">
            <p className="font-display font-bold text-white text-xl tracking-wide leading-tight whitespace-nowrap">
              কামলা খাট, টাকা কামা
            </p>
          </div>
          <div
            className="w-5 h-10 bg-[#B9125E] border-2 border-[#1E1B3A] -ml-2 translate-y-2"
            style={{ clipPath: 'polygon(0 0, 100% 0, 65% 50%, 100% 100%, 0 100%)' }}
          />
        </div>

        {/* Subtle tagline / saved preview */}
        {hasSavedGame ? (
          <div className="mt-7 text-center text-sm text-indigo-200/90 flex items-center gap-2 tabular-nums">
            <span>দিন {toBn(savedDay)}</span>
            <span aria-hidden="true">·</span>
            <span>লেভেল {toBn(savedLevel)}</span>
            <span aria-hidden="true">·</span>
            <span className="text-[#FFD43B] font-semibold">{formatTaka(savedMoney)}</span>
          </div>
        ) : (
          <p className="mt-7 text-sm text-indigo-200/80 text-center">
            ঢাকার ১২টি এলাকা · মিনি-গেম · ব্যবসা · লাইফ সিম
          </p>
        )}

        {/* Primary Golden Start Button */}
        <button
          onClick={() => onStart(false)}
          className="mt-6 group relative rounded-full p-[5px] bg-[#1E1B3A] border-2 border-indigo-300/60 shadow-[0_10px_28px_rgba(255,212,59,0.28)] cursor-pointer transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FFD43B]/60"
        >
          <span className="flex items-center justify-center gap-3 px-10 py-3.5 rounded-full bg-gradient-to-b from-[#FFE066] to-[#F5B700] border-[3px] border-white text-[#1E1B3A] font-display font-extrabold text-2xl whitespace-nowrap">
            <Play className="w-5 h-5 fill-[#EC1D7B] text-[#EC1D7B] transition-transform group-hover:translate-x-0.5" />
            {hasSavedGame ? 'চালিয়ে যান' : 'শুরু করুন'}
          </span>
        </button>

        {/* Enter Without Sound */}
        <button
          onClick={() => onStart(true)}
          className="mt-5 inline-flex items-center gap-2 text-sm text-indigo-200/80 hover:text-white transition-colors cursor-pointer py-2 px-3 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300"
        >
          <VolumeX className="w-4 h-4 text-[#EC1D7B]" />
          <span>শব্দ ছাড়া ঢুকুন</span>
        </button>
      </div>
    </div>
  );
};
