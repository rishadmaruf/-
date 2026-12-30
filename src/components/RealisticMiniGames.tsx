import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { JobDef } from '../game/types';
import { toBn } from '../game/bn';
import { sfx } from '../game/sound';
import { Check, ShieldAlert, Timer, TrainFront, AlertTriangle, PackageCheck, Trash2, Sparkles } from 'lucide-react';

interface MiniGameChildProps {
  job: JobDef;
  onDone: (score: number) => void;
  onScore: (score: number) => void;
}

/* =========================================================================
   1. AIRPORT X-RAY BAGGAGE SCANNER (হযরত শাহজালাল আন্তর্জাতিক বিমানবন্দর)
   ========================================================================= */
interface ScanItem {
  icon: string;
  label: string;
  illegal: boolean;
}

interface LuggageBag {
  id: number;
  flight: string;
  passenger: string;
  items: ScanItem[];
  hasContraband: boolean;
  color: string;
}

const SAFE_ITEMS: ScanItem[] = [
  { icon: '🐟', label: 'ইলিশ মাছ', illegal: false },
  { icon: '🫙', label: 'আমের আচার', illegal: false },
  { icon: '👕', label: 'পাঞ্জাবি', illegal: false },
  { icon: '📚', label: 'বই', illegal: false },
  { icon: '🍬', label: 'মিষ্টি', illegal: false },
  { icon: '👟', label: 'জুতা', illegal: false },
  { icon: '🧴', label: 'লোশন', illegal: false },
  { icon: '🍵', label: 'চা-পাতা', illegal: false },
];

const BANNED_ITEMS: ScanItem[] = [
  { icon: '✂️', label: 'কাঁচি', illegal: true },
  { icon: '🔪', label: 'ছুরি', illegal: true },
  { icon: '🧨', label: 'লাইটার/বাজি', illegal: true },
  { icon: '🛠️', label: 'রেঞ্চ', illegal: true },
  { icon: '🔋', label: 'খোলা ব্যাটারি', illegal: true },
];

const FLIGHTS = ['BG-147 দুবাই', 'BG-135 রিয়াদ', 'BS-315 কুয়ালালামপুর', 'BG-084 লন্ডন', 'US-211 কলকাতা'];
const PASSENGERS = ['করিম মিয়া', 'নুসরাত আপা', 'সোহেল ভাই', 'তানভীর', 'রহিমা খালা', 'জাহিদ'];
const BAG_COLORS = ['#0F766E', '#1D4ED8', '#7C2D12', '#4C1D95', '#334155'];

function createBag(id: number): LuggageBag {
  const hasContraband = Math.random() < 0.48;
  const count = 3;
  const safePool = [...SAFE_ITEMS].sort(() => Math.random() - 0.5);
  const items: ScanItem[] = safePool.slice(0, hasContraband ? count - 1 : count);
  if (hasContraband) {
    items.push(BANNED_ITEMS[Math.floor(Math.random() * BANNED_ITEMS.length)]);
  }
  items.sort(() => Math.random() - 0.5);
  return {
    id,
    flight: FLIGHTS[Math.floor(Math.random() * FLIGHTS.length)],
    passenger: PASSENGERS[Math.floor(Math.random() * PASSENGERS.length)],
    items,
    hasContraband,
    color: BAG_COLORS[Math.floor(Math.random() * BAG_COLORS.length)],
  };
}

export const ScannerGame: React.FC<MiniGameChildProps> = ({ onDone, onScore }) => {
  const [timeLeft, setTimeLeft] = useState(24);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [bag, setBag] = useState<LuggageBag>(() => createBag(1));
  const [bagProgress, setBagProgress] = useState(10); // 0..100 across belt
  const [stamp, setStamp] = useState<{ text: string; ok: boolean; kind: 'pass' | 'seize' } | null>(null);
  const [scannedCount, setScannedCount] = useState(0);

  const scoreRef = useRef(0);
  const comboRef = useRef(0);
  const bagRef = useRef(bag);
  const idRef = useRef(2);
  const lockedRef = useRef(false);
  const finishedRef = useRef(false);
  const progressRef = useRef(10);

  useEffect(() => {
    bagRef.current = bag;
  }, [bag]);

  const advanceBag = () => {
    const nextBag = createBag(idRef.current++);
    bagRef.current = nextBag;
    setBag(nextBag);
    progressRef.current = 0;
    setBagProgress(0);
    lockedRef.current = false;
  };

  useEffect(() => {
    const sec = window.setInterval(() => {
      setTimeLeft((t) => (t <= 1 ? 0 : t - 1));
    }, 1000);

    const belt = window.setInterval(() => {
      if (finishedRef.current || lockedRef.current) return;
      const speed = 1.6 + Math.min(1.6, scoreRef.current / 95);
      const next = progressRef.current + speed;
      if (next >= 100) {
        // Missed bag!
        lockedRef.current = true;
        sfx.bad();
        comboRef.current = 0;
        setCombo(0);
        const penalty = bagRef.current.hasContraband ? 10 : 4;
        const nextScore = Math.max(0, scoreRef.current - penalty);
        scoreRef.current = nextScore;
        setScore(nextScore);
        onScore(nextScore);
        setStamp({ text: 'মিস!', ok: false, kind: 'seize' });
        window.setTimeout(() => {
          setStamp(null);
          if (!finishedRef.current) advanceBag();
        }, 280);
      } else {
        progressRef.current = next;
        setBagProgress(next);
      }
    }, 55);

    return () => {
      window.clearInterval(sec);
      window.clearInterval(belt);
    };
  }, [onScore]);

  useEffect(() => {
    if (timeLeft === 0 && !finishedRef.current) {
      finishedRef.current = true;
      onDone(scoreRef.current);
    }
  }, [timeLeft, onDone]);

  const decide = (action: 'allow' | 'seize') => {
    if (lockedRef.current || finishedRef.current) return;
    lockedRef.current = true;
    const correct =
      (action === 'seize' && bagRef.current.hasContraband) ||
      (action === 'allow' && !bagRef.current.hasContraband);

    setScannedCount((c) => c + 1);
    if (correct) {
      const nextCombo = comboRef.current + 1;
      comboRef.current = nextCombo;
      setCombo(nextCombo);
      const speedBonus = progressRef.current < 55 ? 4 : 0;
      const pts = 16 + Math.min(10, nextCombo * 2) + speedBonus;
      const nextScore = scoreRef.current + pts;
      scoreRef.current = nextScore;
      setScore(nextScore);
      onScore(nextScore);
      sfx.coin();
      setStamp({
        text: action === 'seize' ? 'জব্দ ✓' : 'পাস ✓',
        ok: true,
        kind: action === 'seize' ? 'seize' : 'pass',
      });
    } else {
      comboRef.current = 0;
      setCombo(0);
      const nextScore = Math.max(0, scoreRef.current - 12);
      scoreRef.current = nextScore;
      setScore(nextScore);
      onScore(nextScore);
      sfx.bad();
      setStamp({
        text: bagRef.current.hasContraband ? 'কাঁচি/ছুরি ছিল!' : 'ভুল জব্দ!',
        ok: false,
        kind: 'seize',
      });
    }

    window.setTimeout(() => {
      setStamp(null);
      if (!finishedRef.current) advanceBag();
    }, 310);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') decide('seize');
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') decide('allow');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const reveal = bagProgress >= 6;

  return (
    <div className="flex flex-col items-center gap-2.5">
      <div className="w-full flex items-center justify-between text-xs font-bold text-[#1E1B3A] tabular-nums">
        <span className="inline-flex items-center gap-1">
          <Timer className="w-4 h-4 text-[#EC1D7B]" /> {toBn(timeLeft)} সে.
        </span>
        <span className="text-emerald-700">স্কোর: {toBn(score)}</span>
        <span className="text-amber-700">কম্বো x{toBn(Math.max(1, combo))} · ব্যাগ {toBn(scannedCount)}</span>
      </div>

      <p className="text-[11px] text-slate-600 text-center">
        ইলিশ-আচার-কাপড় <b>পাস</b> দিন · কাঁচি-ছুরি-লাইটার-রেঞ্চ-ব্যাটারি <b>আটকান</b>!
      </p>

      {/* X-Ray Scanner Monitor */}
      <div className="relative w-full rounded-2xl border-[3px] border-[#1E1B3A] bg-[#041C24] overflow-hidden shadow-inner">
        {/* Top CRT Status Bar */}
        <div className="flex items-center justify-between px-3 py-1 bg-[#07313D] border-b border-cyan-500/40 text-[10px] font-bold text-cyan-200 tabular-nums">
          <span>✈️ {bag.flight}</span>
          <span>যাত্রী: {bag.passenger}</span>
        </div>

        {/* Belt Progress Urgency */}
        <div className="h-1 bg-slate-900">
          <div
            className={`h-full transition-[width] duration-75 ${
              bagProgress > 75 ? 'bg-rose-500' : bagProgress > 50 ? 'bg-amber-400' : 'bg-cyan-400'
            }`}
            style={{ width: `${Math.min(100, bagProgress)}%` }}
          />
        </div>

        {/* Scan Chamber */}
        <div className="relative h-[168px] flex items-center justify-center px-3 overflow-hidden">
          {/* Grid lines like a real airport X-ray screen */}
          <div
            className="absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(34,211,238,0.4) 1px, transparent 1px), linear-gradient(to bottom, rgba(34,211,238,0.4) 1px, transparent 1px)',
              backgroundSize: '20px 20px',
            }}
          />

          {/* Vertical cyan laser beam */}
          <div className="absolute inset-x-0 top-1/2 h-0.5 bg-cyan-400/50 animate-xray-sweep pointer-events-none" />

          {/* Moving Suitcase X-Ray View */}
          <div
            className="relative w-[220px] h-[112px] rounded-xl border-[2.5px] border-cyan-300/80 shadow-[0_0_24px_rgba(34,211,238,0.28)] flex flex-col justify-between p-2 transition-transform duration-100"
            style={{
              backgroundColor: 'rgba(6, 78, 92, 0.72)',
              transform: `translateX(${(bagProgress - 45) * 0.55}px)`,
            }}
          >
            {/* Suitcase handle */}
            <div
              className="absolute -top-3 left-1/2 -translate-x-1/2 w-14 h-3 rounded-t-md border-2 border-cyan-300/70"
              style={{ backgroundColor: bag.color }}
            />
            <div className="flex items-center justify-between text-[9px] font-bold text-cyan-200/90">
              <span>X-RAY #{toBn(bag.id)}</span>
              <span>{reveal ? 'স্ক্যানড' : 'স্ক্যান হচ্ছে...'}</span>
            </div>
            <div className="grid grid-cols-3 gap-1.5 my-auto">
              {bag.items.map((item, idx) => (
                <div
                  key={`${bag.id}-${idx}`}
                  className={`rounded-lg border px-1 py-1.5 flex flex-col items-center justify-center text-center ${
                    item.illegal && reveal
                      ? 'bg-orange-500/25 border-orange-400 text-orange-100'
                      : 'bg-cyan-500/15 border-cyan-300/50 text-cyan-100'
                  }`}
                >
                  <span className="text-2xl leading-none drop-shadow-[0_0_6px_rgba(34,211,238,0.7)]">
                    {item.icon}
                  </span>
                  <span className="text-[9px] font-bold mt-1 leading-tight">{item.label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Stamp overlay */}
          {stamp && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/25 z-20 pointer-events-none">
              <div
                className={`animate-stamp-drop px-4 py-1.5 rounded-xl border-4 font-display font-extrabold text-xl tracking-wide shadow-lg ${
                  stamp.ok
                    ? stamp.kind === 'pass'
                      ? 'bg-emerald-50 border-emerald-600 text-emerald-700'
                      : 'bg-amber-50 border-amber-600 text-amber-800'
                    : 'bg-rose-50 border-rose-600 text-rose-700'
                }`}
              >
                {stamp.text}
              </div>
            </div>
          )}
        </div>

        {/* Moving Conveyor Rollers */}
        <div
          className="h-4 border-t-2 border-cyan-500/40 animate-conveyor-x"
          style={{
            backgroundImage: 'repeating-linear-gradient(90deg, #1E293B 0, #1E293B 12px, #334155 12px, #334155 18px)',
          }}
        />
      </div>

      {/* Controls */}
      <div className="grid grid-cols-2 gap-2.5 w-full">
        <button
          type="button"
          onClick={() => decide('seize')}
          className="game-btn-press py-3.5 rounded-2xl bg-rose-600 hover:bg-rose-700 border-[2.5px] border-[#1E1B3A] text-white font-display font-extrabold text-base shadow-[0_3px_0_#1E1B3A] flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <ShieldAlert className="w-5 h-5" /> আটকান
        </button>
        <button
          type="button"
          onClick={() => decide('allow')}
          className="game-btn-press py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 border-[2.5px] border-[#1E1B3A] text-white font-display font-extrabold text-base shadow-[0_3px_0_#1E1B3A] flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Check className="w-5 h-5" /> পাস দিন
        </button>
      </div>
    </div>
  );
};

/* =========================================================================
   2. DHAKA MRT-6 METRO RAIL DRIVER (মেট্রোরেল চালক)
   ========================================================================= */
const STATIONS = ['মিরপুর ১০', 'কারওয়ান বাজার', 'মতিঝিল'];

export const MetroGame: React.FC<MiniGameChildProps> = ({ onDone, onScore }) => {
  const [stationIdx, setStationIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [distance, setDistance] = useState(145); // meters to golden PSD center
  const [speed, setSpeed] = useState(34); // km/h
  const [throttle, setThrottle] = useState<-2 | -1 | 0 | 1>(0);
  const [doorsOpen, setDoorsOpen] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [timeLeft, setTimeLeft] = useState(28);

  const scoreRef = useRef(0);
  const stationRef = useRef(0);
  const distRef = useRef(145);
  const speedRef = useRef(34);
  const throttleRef = useRef<-2 | -1 | 0 | 1>(0);
  const emergencyUsedRef = useRef(false);
  const pausedRef = useRef(false);
  const finishedRef = useRef(false);

  const finishStation = (reason: 'stopped' | 'overshoot') => {
    if (pausedRef.current || finishedRef.current) return;
    pausedRef.current = true;
    const errorM = Math.abs(distRef.current);
    let pts = 0;
    let msg = '';

    if (reason === 'overshoot') {
      pts = 5;
      msg = 'স্টেশন ছাড়িয়ে গেছে! (+৫)';
      sfx.bad();
    } else if (errorM <= 4) {
      pts = emergencyUsedRef.current ? 34 : 44;
      msg = `পারফেক্ট স্টপ! (${toBn(Math.round(errorM))}মি.) +${toBn(pts)}`;
      sfx.coin();
      setDoorsOpen(true);
    } else if (errorM <= 11) {
      pts = emergencyUsedRef.current ? 22 : 30;
      msg = `দারুণ থামিয়েছেন! (${toBn(Math.round(errorM))}মি.) +${toBn(pts)}`;
      sfx.good();
      setDoorsOpen(true);
    } else if (errorM <= 22) {
      pts = 16;
      msg = `একটু দূরে থামছে (${toBn(Math.round(errorM))}মি.) +${toBn(pts)}`;
      sfx.tap();
    } else {
      pts = 6;
      msg = `অনেক দূরে থামিয়েছেন! +${toBn(pts)}`;
      sfx.bad();
    }

    const nextScore = scoreRef.current + pts;
    scoreRef.current = nextScore;
    setScore(nextScore);
    onScore(nextScore);
    setFeedback(msg);

    window.setTimeout(() => {
      if (finishedRef.current) return;
      if (stationRef.current + 1 >= STATIONS.length) {
        finishedRef.current = true;
        onDone(scoreRef.current);
      } else {
        stationRef.current += 1;
        setStationIdx(stationRef.current);
        const startDist = stationRef.current === 1 ? 160 : 175;
        const startSpeed = stationRef.current === 1 ? 42 : 48;
        distRef.current = startDist;
        speedRef.current = startSpeed;
        throttleRef.current = 0;
        emergencyUsedRef.current = false;
        setDistance(startDist);
        setSpeed(startSpeed);
        setThrottle(0);
        setDoorsOpen(false);
        setFeedback(null);
        pausedRef.current = false;
      }
    }, 1050);
  };

  useEffect(() => {
    const sec = window.setInterval(() => {
      setTimeLeft((t) => (t <= 1 ? 0 : t - 1));
    }, 1000);

    const phys = window.setInterval(() => {
      if (finishedRef.current || pausedRef.current) return;
      const tr = throttleRef.current;
      // Acceleration in km/h per tick (60ms tick)
      const accel = tr === 1 ? 1.55 : tr === 0 ? -0.14 : tr === -1 ? -1.45 : -3.2;
      const nextSpeed = Math.max(0, Math.min(72, speedRef.current + accel));
      // Distance moves roughly proportionally (scaled for crisp 5-8s approach per station)
      const mPerTick = nextSpeed * 0.048;
      const nextDist = distRef.current - mPerTick;

      speedRef.current = nextSpeed;
      distRef.current = nextDist;
      setSpeed(nextSpeed);
      setDistance(nextDist);

      if (nextDist <= -20) {
        finishStation('overshoot');
      } else if (nextSpeed <= 0.1 && nextDist < 130) {
        finishStation('stopped');
      }
    }, 60);

    return () => {
      window.clearInterval(sec);
      window.clearInterval(phys);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (timeLeft === 0 && !finishedRef.current) {
      finishedRef.current = true;
      onDone(scoreRef.current);
    }
  }, [timeLeft, onDone]);

  const setControl = (mode: -2 | -1 | 0 | 1) => {
    if (mode === -2) emergencyUsedRef.current = true;
    throttleRef.current = mode;
    setThrottle(mode);
    sfx.tap();
  };

  // Map distance (-20..175) to train nose position (%)
  const trainNosePct = Math.max(12, Math.min(96, 76 - distance * 0.42));

  return (
    <div className="flex flex-col items-center gap-2.5">
      <div className="w-full flex items-center justify-between text-xs font-bold text-[#1E1B3A] tabular-nums">
        <span className="inline-flex items-center gap-1">
          <Timer className="w-4 h-4 text-[#EC1D7B]" /> {toBn(timeLeft)} সে.
        </span>
        <span className="inline-flex items-center gap-1 text-emerald-700">
          <TrainFront className="w-4 h-4" /> স্টেশন {toBn(stationIdx + 1)}/{toBn(STATIONS.length)}
        </span>
        <span className="text-indigo-800">স্কোর: {toBn(score)}</span>
      </div>

      {/* Live MRT-6 Station Platform Scene */}
      <div className="relative w-full rounded-2xl border-[3px] border-[#1E1B3A] bg-gradient-to-b from-sky-200 via-sky-100 to-slate-200 overflow-hidden">
        {/* Station Overhead Sign */}
        <div className="bg-[#0F5132] text-white px-3 py-1 flex items-center justify-between border-b-2 border-[#1E1B3A] text-[11px] font-bold">
          <span>🟢 MRT-6 লাইন · {STATIONS[stationIdx]} স্টেশন</span>
          <span className="text-amber-300 tabular-nums">
            দূরত্ব: {distance >= 0 ? `${toBn(Math.round(distance))} মি.` : `পার ${toBn(Math.abs(Math.round(distance)))} মি.`}
          </span>
        </div>

        {/* Speedometer Gauge Strip */}
        <div className="flex items-center justify-between px-3 py-1.5 bg-[#1E1B3A]/90 text-white text-[11px] font-bold tabular-nums">
          <span>
            গতি: <strong className="text-[#FFD43B] text-sm">{toBn(Math.round(speed))}</strong> কি.মি./ঘ.
          </span>
          <div className="w-28 h-2 rounded-full bg-slate-700 overflow-hidden">
            <div
              className={`h-full transition-[width] duration-75 ${
                speed > 52 ? 'bg-rose-500' : speed > 22 ? 'bg-amber-400' : 'bg-emerald-400'
              }`}
              style={{ width: `${Math.min(100, (speed / 72) * 100)}%` }}
            />
          </div>
        </div>

        {/* Side-view Track + Platform */}
        <div className="relative h-[138px]">
          {/* Waiting passengers */}
          <div className="absolute top-2.5 right-6 flex items-end gap-2 text-lg select-none">
            <span className={doorsOpen ? 'animate-bob' : ''}>🧍</span>
            <span className={doorsOpen ? 'animate-bob' : ''}>👩‍💼</span>
            <span className={doorsOpen ? 'animate-bob' : ''}>🧑‍🎓</span>
          </div>

          {/* Golden Door Alignment Zone (at 76%) */}
          <div
            style={{ left: '72%', width: '8%' }}
            className={`absolute top-1 bottom-7 border-x-2 border-dashed flex items-start justify-center pt-1 ${
              doorsOpen
                ? 'bg-emerald-400/45 border-emerald-700'
                : 'bg-[#FFD43B]/35 border-amber-600'
            }`}
          >
            <span className="text-[8px] font-extrabold text-[#1E1B3A] bg-white/80 px-1 rounded">
              দাগ
            </span>
          </div>

          {/* Track rails */}
          <div className="absolute inset-x-0 bottom-4 h-4 bg-slate-600 border-t-2 border-slate-400" />
          <div className="absolute inset-x-0 bottom-0 h-4 bg-[#D6D3D1] border-t-2 border-[#1E1B3A] flex items-center justify-around px-2">
            {Array.from({ length: 12 }).map((_, i) => (
              <span key={i} className="w-3 h-1 bg-amber-400/80 rounded-full" />
            ))}
          </div>

          {/* MRT-6 Teal & White Train */}
          <div
            style={{ left: `${trainNosePct}%`, transform: 'translateX(-100%)' }}
            className="absolute bottom-6 w-[180px] h-[52px] rounded-r-2xl rounded-l-md border-[2.5px] border-[#1E1B3A] bg-gradient-to-b from-white via-slate-50 to-emerald-50 shadow-md flex items-center justify-between px-2 transition-[left] duration-75"
          >
            {/* Red/Green MRT stripe */}
            <div className="absolute inset-x-0 top-1.5 h-1.5 bg-[#0F766E]" />
            <div className="absolute inset-x-0 bottom-1.5 h-2 bg-[#E11D48]" />
            {/* Windows / Doors */}
            {[0, 1, 2].map((w) => (
              <div
                key={w}
                className={`relative z-10 w-8 h-6 rounded border-2 border-[#1E1B3A] transition-colors ${
                  doorsOpen ? 'bg-emerald-300' : 'bg-sky-800/85'
                }`}
              />
            ))}
            {/* Driver windshield */}
            <div className="relative z-10 w-7 h-7 rounded-r-xl rounded-l border-2 border-[#1E1B3A] bg-slate-900 flex items-center justify-end pr-0.5">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-300 shadow-[0_0_6px_#FFD43B]" />
            </div>
          </div>
        </div>
      </div>

      <div className="h-5 text-xs font-extrabold text-[#B9125E] text-center">
        {feedback || 'সোনালী "দাগ" ঘরে গতি ০ রেখে ট্রেন থামান!'}
      </div>

      {/* Tactile Lever Buttons */}
      <div className="grid grid-cols-4 gap-1.5 w-full">
        <button
          type="button"
          onClick={() => setControl(-2)}
          className={`game-btn-press py-3 px-1 rounded-xl border-2 border-[#1E1B3A] font-extrabold text-[11px] flex flex-col items-center gap-0.5 cursor-pointer shadow-[0_2px_0_#1E1B3A] ${
            throttle === -2 ? 'bg-rose-600 text-white' : 'bg-rose-100 text-rose-900'
          }`}
        >
          <AlertTriangle className="w-4 h-4" />
          জরুরি
        </button>
        <button
          type="button"
          onClick={() => setControl(-1)}
          className={`game-btn-press py-3 px-1 rounded-xl border-2 border-[#1E1B3A] font-extrabold text-[11px] flex flex-col items-center gap-0.5 cursor-pointer shadow-[0_2px_0_#1E1B3A] ${
            throttle === -1 ? 'bg-amber-500 text-[#1E1B3A]' : 'bg-amber-100 text-amber-900'
          }`}
        >
          <span>🛑</span>
          ব্রেক
        </button>
        <button
          type="button"
          onClick={() => setControl(0)}
          className={`game-btn-press py-3 px-1 rounded-xl border-2 border-[#1E1B3A] font-extrabold text-[11px] flex flex-col items-center gap-0.5 cursor-pointer shadow-[0_2px_0_#1E1B3A] ${
            throttle === 0 ? 'bg-slate-700 text-white' : 'bg-slate-100 text-slate-800'
          }`}
        >
          <span>➖</span>
          কোস্ট
        </button>
        <button
          type="button"
          onClick={() => setControl(1)}
          className={`game-btn-press py-3 px-1 rounded-xl border-2 border-[#1E1B3A] font-extrabold text-[11px] flex flex-col items-center gap-0.5 cursor-pointer shadow-[0_2px_0_#1E1B3A] ${
            throttle === 1 ? 'bg-emerald-600 text-white' : 'bg-emerald-100 text-emerald-900'
          }`}
        >
          <span>⚡</span>
          গতি
        </button>
      </div>
    </div>
  );
};

/* =========================================================================
   3. QUALITY CONTROL & SORTING BELT (গার্মেন্টস / মাছ আড়ত / বস্তা প্যাকিং)
   ========================================================================= */
type SortKind = 'good' | 'defect' | 'vip';

interface SortItem {
  id: number;
  icon: string;
  label: string;
  badge: string;
  kind: SortKind;
}

function getSortingDeck(jobId: string): {
  title: string;
  labels: Record<SortKind, string>;
  items: Omit<SortItem, 'id'>[];
} {
  if (jobId === 'sadar_rope') {
    return {
      title: 'ইলিশের মান যাচাই',
      labels: { defect: 'নষ্ট/বাসি', good: 'তাজা বরফ', vip: 'রপ্তানি ইলিশ' },
      items: [
        { icon: '🐟', label: 'চকচকে ইলিশ', badge: 'তাজা', kind: 'good' },
        { icon: '🐠', label: 'রূপালি বড় ইলিশ', badge: 'এ গ্রেড', kind: 'vip' },
        { icon: '🦴', label: 'নরম/গন্ধ মাছ', badge: 'নষ্ট', kind: 'defect' },
        { icon: '🧊', label: 'বরফ মাখা ইলিশ', badge: 'তাজা', kind: 'good' },
        { icon: '✨', label: 'প্যাকেট পদ্মা ইলিশ', badge: 'ভিআইপি', kind: 'vip' },
        { icon: '🪰', label: 'মাছি বসা মাছ', badge: 'বাতিল', kind: 'defect' },
      ],
    };
  }
  if (jobId === 'karwan_pack') {
    return {
      title: 'আড়তের বস্তা বাছাই',
      labels: { defect: 'ছেঁড়া বস্তা', good: 'চাল/সবজি', vip: 'হোলসেল অর্ডার' },
      items: [
        { icon: '🥔', label: 'ভালো আলুর বস্তা', badge: 'ওজন ঠিক', kind: 'good' },
        { icon: '🧅', label: 'পেঁয়াজের বস্তা', badge: 'শুকনা', kind: 'good' },
        { icon: '💥', label: 'ফাঁটা/ছেঁড়া বস্তা', badge: 'বাতিল', kind: 'defect' },
        { icon: '💧', label: 'পচা/ভেজা মাল', badge: 'বাতিল', kind: 'defect' },
        { icon: '📦', label: 'এক্সপ্রেস কার্টন', badge: 'ভিআইপি', kind: 'vip' },
        { icon: '🌶️', label: 'মরিচের বস্তা', badge: 'ওজন ঠিক', kind: 'good' },
      ],
    };
  }
  return {
    title: 'গার্মেন্টস QC লাইন',
    labels: { defect: 'রিজেক্ট', good: 'এক্সপোর্ট', vip: 'বায়ার স্যাম্পল' },
    items: [
      { icon: '👕', label: 'নিখুঁত টি-শার্ট', badge: 'QC পাস', kind: 'good' },
      { icon: '👖', label: 'ডেনিম জিন্স', badge: 'QC পাস', kind: 'good' },
      { icon: '🪡', label: 'ছেঁড়া সেলাই', badge: 'দাগ/ছেঁড়া', kind: 'defect' },
      { icon: '🧪', label: 'রঙ ওঠা শার্ট', badge: 'ত্রুটি', kind: 'defect' },
      { icon: '🧥', label: 'সোনালী লেবেল জ্যাকেট', badge: 'স্যাম্পল', kind: 'vip' },
      { icon: '👔', label: 'প্রেস করা শার্ট', badge: 'QC পাস', kind: 'good' },
    ],
  };
}

export const SortingGame: React.FC<MiniGameChildProps> = ({ job, onDone, onScore }) => {
  const deck = useMemo(() => getSortingDeck(job.id), [job.id]);
  const pickNext = (id: number): SortItem => {
    const base = deck.items[Math.floor(Math.random() * deck.items.length)];
    return { ...base, id };
  };

  const [timeLeft, setTimeLeft] = useState(22);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [item, setItem] = useState<SortItem>(() => pickNext(1));
  const [flash, setFlash] = useState<'ok' | 'bad' | null>(null);
  const [urgency, setUrgency] = useState(100);

  const scoreRef = useRef(0);
  const comboRef = useRef(0);
  const idRef = useRef(2);
  const itemRef = useRef(item);
  const urgencyRef = useRef(100);
  const finishedRef = useRef(false);

  useEffect(() => {
    itemRef.current = item;
  }, [item]);

  useEffect(() => {
    const sec = window.setInterval(() => {
      setTimeLeft((t) => (t <= 1 ? 0 : t - 1));
    }, 1000);

    const drop = window.setInterval(() => {
      if (finishedRef.current) return;
      const drain = 2.1 + Math.min(1.6, comboRef.current * 0.14);
      const next = urgencyRef.current - drain;
      if (next <= 0) {
        sfx.bad();
        comboRef.current = 0;
        setCombo(0);
        const nextScore = Math.max(0, scoreRef.current - 6);
        scoreRef.current = nextScore;
        setScore(nextScore);
        onScore(nextScore);
        const fresh = pickNext(idRef.current++);
        itemRef.current = fresh;
        setItem(fresh);
        urgencyRef.current = 100;
        setUrgency(100);
      } else {
        urgencyRef.current = next;
        setUrgency(next);
      }
    }, 65);

    return () => {
      window.clearInterval(sec);
      window.clearInterval(drop);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deck, onScore]);

  useEffect(() => {
    if (timeLeft === 0 && !finishedRef.current) {
      finishedRef.current = true;
      onDone(scoreRef.current);
    }
  }, [timeLeft, onDone]);

  const sort = (choice: SortKind) => {
    if (finishedRef.current) return;
    const ok = itemRef.current.kind === choice;
    if (ok) {
      const nextCombo = comboRef.current + 1;
      comboRef.current = nextCombo;
      setCombo(nextCombo);
      const pts = (choice === 'vip' ? 18 : 13) + Math.min(10, nextCombo * 2);
      const nextScore = scoreRef.current + pts;
      scoreRef.current = nextScore;
      setScore(nextScore);
      onScore(nextScore);
      sfx.good();
      setFlash('ok');
    } else {
      comboRef.current = 0;
      setCombo(0);
      const nextScore = Math.max(0, scoreRef.current - 8);
      scoreRef.current = nextScore;
      setScore(nextScore);
      onScore(nextScore);
      sfx.bad();
      setFlash('bad');
    }
    const fresh = pickNext(idRef.current++);
    itemRef.current = fresh;
    setItem(fresh);
    urgencyRef.current = 100;
    setUrgency(100);
    window.setTimeout(() => setFlash(null), 160);
  };

  return (
    <div className="flex flex-col items-center gap-2.5">
      <div className="w-full flex items-center justify-between text-xs font-bold text-[#1E1B3A] tabular-nums">
        <span className="inline-flex items-center gap-1">
          <Timer className="w-4 h-4 text-[#EC1D7B]" /> {toBn(timeLeft)} সে.
        </span>
        <span className="text-emerald-700">স্কোর: {toBn(score)}</span>
        <span className="text-amber-700">কম্বো x{toBn(Math.max(1, combo))}</span>
      </div>

      {/* Inspection Conveyor */}
      <div
        className={`relative w-full rounded-2xl border-[3px] border-[#1E1B3A] overflow-hidden transition-colors ${
          flash === 'ok' ? 'bg-emerald-100' : flash === 'bad' ? 'bg-rose-100' : 'bg-[#2B264F]'
        }`}
      >
        <div className="px-3 py-1 bg-[#1E1B3A] text-amber-300 text-[11px] font-bold flex items-center justify-between">
          <span>🏭 {deck.title}</span>
          <span>#{toBn(item.id)}</span>
        </div>

        {/* Urgency timer bar */}
        <div className="h-1.5 bg-slate-800">
          <div
            className={`h-full transition-[width] duration-75 ${
              urgency < 30 ? 'bg-rose-500' : urgency < 60 ? 'bg-amber-400' : 'bg-emerald-400'
            }`}
            style={{ width: `${urgency}%` }}
          />
        </div>

        <div className="py-5 px-4 flex flex-col items-center justify-center min-h-[138px]">
          <div
            key={item.id}
            className="animate-pop-in bg-[#FAF6EC] border-[2.5px] border-[#1E1B3A] rounded-2xl px-6 py-3 shadow-[0_4px_0_#1E1B3A] flex flex-col items-center gap-1"
          >
            <span className="text-5xl leading-none">{item.icon}</span>
            <span className="font-display font-extrabold text-[15px] text-[#1E1B3A]">{item.label}</span>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${
                item.kind === 'defect'
                  ? 'bg-rose-100 border-rose-500 text-rose-800'
                  : item.kind === 'vip'
                    ? 'bg-amber-100 border-amber-500 text-amber-900'
                    : 'bg-emerald-100 border-emerald-500 text-emerald-900'
              }`}
            >
              {item.badge}
            </span>
          </div>
        </div>

        {/* Moving Belt */}
        <div
          className="h-4 border-t-2 border-[#1E1B3A] animate-conveyor-x"
          style={{
            backgroundImage: 'repeating-linear-gradient(90deg, #0F172A 0, #0F172A 12px, #475569 12px, #475569 18px)',
          }}
        />
      </div>

      {/* 3 Sorting Bins */}
      <div className="grid grid-cols-3 gap-2 w-full">
        <button
          type="button"
          onClick={() => sort('defect')}
          className="game-btn-press py-3 px-1 rounded-2xl bg-rose-600 hover:bg-rose-700 border-[2.5px] border-[#1E1B3A] text-white font-extrabold text-[11px] flex flex-col items-center gap-1 shadow-[0_3px_0_#1E1B3A] cursor-pointer"
        >
          <Trash2 className="w-5 h-5" />
          {deck.labels.defect}
        </button>
        <button
          type="button"
          onClick={() => sort('good')}
          className="game-btn-press py-3 px-1 rounded-2xl bg-emerald-600 hover:bg-emerald-700 border-[2.5px] border-[#1E1B3A] text-white font-extrabold text-[11px] flex flex-col items-center gap-1 shadow-[0_3px_0_#1E1B3A] cursor-pointer"
        >
          <PackageCheck className="w-5 h-5" />
          {deck.labels.good}
        </button>
        <button
          type="button"
          onClick={() => sort('vip')}
          className="game-btn-press py-3 px-1 rounded-2xl bg-[#FFD43B] hover:bg-amber-300 border-[2.5px] border-[#1E1B3A] text-[#1E1B3A] font-extrabold text-[11px] flex flex-col items-center gap-1 shadow-[0_3px_0_#1E1B3A] cursor-pointer"
        >
          <Sparkles className="w-5 h-5" />
          {deck.labels.vip}
        </button>
      </div>
    </div>
  );
};

/* =========================================================================
   4. MEMORY PAIR MATCH (মোবাইল সার্ভিসিং / মার্কেটিং / প্রেসক্রিপশন)
   ========================================================================= */
interface MatchCard {
  uid: number;
  pairId: string;
  icon: string;
  label: string;
}

function buildMatchBoard(jobId: string): MatchCard[] {
  const deck =
    jobId === 'mirpur_mobile_service'
      ? [
          { pairId: 'bat', icon: '🔋', label: 'ব্যাটারি' },
          { pairId: 'scr', icon: '📱', label: 'ডিসপ্লে' },
          { pairId: 'spk', icon: '🔊', label: 'স্পিকার' },
          { pairId: 'chg', icon: '🔌', label: 'চার্জার' },
          { pairId: 'cam', icon: '📷', label: 'ক্যামেরা' },
          { pairId: 'sim', icon: '📶', label: 'নেটওয়ার্ক' },
        ]
      : jobId === 'pharmacy'
        ? [
            { pairId: 'ors', icon: '🥤', label: 'স্যালাইন' },
            { pairId: 'pil', icon: '💊', label: 'ট্যাবলেট' },
            { pairId: 'syr', icon: '🧴', label: 'সিরাপ' },
            { pairId: 'bnd', icon: '🩹', label: 'ব্যান্ডেজ' },
            { pairId: 'thrm', icon: '🌡️', label: 'থার্মোমিটার' },
            { pairId: 'msk', icon: '😷', label: 'মাস্ক' },
          ]
        : [
            { pairId: 'logo', icon: '🎨', label: 'ব্র্যান্ড' },
            { pairId: 'ad', icon: '📣', label: 'ক্যাম্পেইন' },
            { pairId: 'kpi', icon: '📈', label: 'গ্রোথ' },
            { pairId: 'vid', icon: '🎥', label: 'রিলস' },
            { pairId: 'bud', icon: '💼', label: 'বাজেট' },
            { pairId: 'usr', icon: '🤝', label: 'ক্লায়েন্ট' },
          ];

  const cards: MatchCard[] = [];
  deck.forEach((d, idx) => {
    cards.push({ uid: idx * 2 + 1, ...d });
    cards.push({ uid: idx * 2 + 2, ...d });
  });
  return cards.sort(() => Math.random() - 0.5);
}

export const MatchGame: React.FC<MiniGameChildProps> = ({ job, onDone, onScore }) => {
  const [timeLeft, setTimeLeft] = useState(28);
  const [score, setScore] = useState(0);
  const [boardNum, setBoardNum] = useState(1);
  const [cards, setCards] = useState<MatchCard[]>(() => buildMatchBoard(job.id));
  const [peeking, setPeeking] = useState(true);
  const [flipped, setFlipped] = useState<number[]>([]);
  const [matched, setMatched] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  const scoreRef = useRef(0);
  const finishedRef = useRef(false);

  useEffect(() => {
    const id = window.setTimeout(() => setPeeking(false), 1250);
    return () => window.clearTimeout(id);
  }, [boardNum]);

  useEffect(() => {
    const sec = window.setInterval(() => {
      setTimeLeft((t) => (t <= 1 ? 0 : t - 1));
    }, 1000);
    return () => window.clearInterval(sec);
  }, []);

  useEffect(() => {
    if (timeLeft === 0 && !finishedRef.current) {
      finishedRef.current = true;
      onDone(scoreRef.current);
    }
  }, [timeLeft, onDone]);

  const handleFlip = (idx: number) => {
    if (peeking || busy || finishedRef.current) return;
    const card = cards[idx];
    if (matched.includes(card.pairId) || flipped.includes(idx)) return;

    sfx.tap();
    const nextFlipped = [...flipped, idx];
    setFlipped(nextFlipped);

    if (nextFlipped.length === 2) {
      const a = cards[nextFlipped[0]];
      const b = cards[nextFlipped[1]];
      if (a.pairId === b.pairId) {
        const nextMatched = [...matched, a.pairId];
        setMatched(nextMatched);
        setFlipped([]);
        sfx.coin();
        const isBoardClear = nextMatched.length === 6;
        const pts = isBoardClear ? 34 : 18;
        const nextScore = scoreRef.current + pts;
        scoreRef.current = nextScore;
        setScore(nextScore);
        onScore(nextScore);

        if (isBoardClear) {
          window.setTimeout(() => {
            if (finishedRef.current) return;
            setBoardNum((n) => n + 1);
            setMatched([]);
            setFlipped([]);
            setCards(buildMatchBoard(job.id));
            setPeeking(true);
          }, 360);
        }
      } else {
        setBusy(true);
        sfx.bad();
        window.setTimeout(() => {
          setFlipped([]);
          setBusy(false);
        }, 480);
      }
    }
  };

  return (
    <div className="flex flex-col items-center gap-2.5">
      <div className="w-full flex items-center justify-between text-xs font-bold text-[#1E1B3A] tabular-nums">
        <span className="inline-flex items-center gap-1">
          <Timer className="w-4 h-4 text-[#EC1D7B]" /> {toBn(timeLeft)} সে.
        </span>
        <span className="text-emerald-700">স্কোর: {toBn(score)}</span>
        <span className="text-indigo-700">বোর্ড #{toBn(boardNum)} · {toBn(matched.length)}/৬</span>
      </div>

      <p className="text-[11px] font-bold text-[#B9125E] text-center">
        {peeking ? '👀 দ্রুত মনে রাখুন — কার্ড উল্টে যাবে!' : 'একই জোড়ার দুটি কার্ড খুঁজে বের করুন!'}
      </p>

      <div className="grid grid-cols-3 gap-2 w-full">
        {cards.map((card, idx) => {
          const isMatched = matched.includes(card.pairId);
          const isOpen = peeking || isMatched || flipped.includes(idx);
          return (
            <button
              key={`${boardNum}-${card.uid}`}
              type="button"
              onClick={() => handleFlip(idx)}
              className={`h-[66px] rounded-xl border-[2.5px] border-[#1E1B3A] flex flex-col items-center justify-center transition-all cursor-pointer shadow-[0_3px_0_#1E1B3A] ${
                isMatched
                  ? 'bg-emerald-100 border-emerald-700 text-emerald-900 scale-[0.97]'
                  : isOpen
                    ? 'bg-white text-[#1E1B3A]'
                    : 'bg-[#2B264F] hover:bg-[#3A336A] text-amber-300'
              }`}
            >
              {isOpen ? (
                <>
                  <span className="text-2xl leading-none">{card.icon}</span>
                  <span className="text-[10px] font-bold mt-0.5 leading-tight">{card.label}</span>
                </>
              ) : (
                <span className="font-display font-extrabold text-xl">?</span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
