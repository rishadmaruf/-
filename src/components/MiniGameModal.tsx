import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { JobDef, MiniGameType } from '../game/types';
import { toBn } from '../game/bn';
import { sfx } from '../game/sound';
import { X, Star, Timer, Flashlight } from 'lucide-react';
import { ScannerGame, MetroGame, SortingGame, MatchGame } from './RealisticMiniGames';

interface MiniGameModalProps {
  job: JobDef;
  onFinish: (stars: 0 | 1 | 2 | 3, score: number) => void;
  onCancel: () => void;
}

function getThresholds(type: MiniGameType): [number, number, number] {
  switch (type) {
    case 'thief':
      return [36, 72, 110];
    case 'tea':
      return [24, 64, 108];
    case 'math':
      return [20, 60, 105];
    case 'delivery':
      return [30, 74, 120];
    case 'scanner':
      return [30, 68, 110];
    case 'metro':
      return [30, 65, 100];
    case 'sorting':
      return [32, 72, 118];
    case 'match':
      return [24, 58, 96];
    default:
      return [28, 68, 110];
  }
}

function computeStars(score: number, thresholds: [number, number, number]): 0 | 1 | 2 | 3 {
  if (score >= thresholds[2]) return 3;
  if (score >= thresholds[1]) return 2;
  if (score >= thresholds[0]) return 1;
  return 0;
}

/* ---------------- 1. NIGHT WATCH PATROL (Thief Catcher) ---------------- */
const ThiefGame: React.FC<{ onDone: (score: number) => void; onScore: (s: number) => void }> = ({
  onDone,
  onScore,
}) => {
  const [timeLeft, setTimeLeft] = useState(18);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [holes, setHoles] = useState<
    (null | { kind: 'thief' | 'pickpocket' | 'cat' | 'guard'; id: number })[]
  >(Array(9).fill(null));
  const [flashIdx, setFlashIdx] = useState<{ idx: number; ok: boolean; label: string } | null>(null);
  const scoreRef = useRef(0);
  const comboRef = useRef(0);
  const idCounter = useRef(1);
  const finishedRef = useRef(false);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setTimeLeft((t) => (t <= 1 ? 0 : t - 1));
    }, 1000);

    const spawner = window.setInterval(() => {
      setHoles((prev) => {
        const next = [...prev];
        const emptyIndices = next.map((v, i) => (v === null ? i : -1)).filter((i) => i >= 0);
        if (emptyIndices.length > 0) {
          const pick = emptyIndices[Math.floor(Math.random() * emptyIndices.length)];
          const roll = Math.random();
          const kind =
            roll < 0.45 ? 'thief' : roll < 0.72 ? 'pickpocket' : roll < 0.88 ? 'cat' : 'guard';
          const myId = idCounter.current++;
          next[pick] = { kind, id: myId };
          window.setTimeout(() => {
            setHoles((curr) =>
              curr[pick]?.id === myId ? curr.map((v, idx) => (idx === pick ? null : v)) : curr
            );
          }, kind === 'pickpocket' ? 980 : 1280);
        }
        return next;
      });
    }, 590);

    return () => {
      window.clearInterval(timer);
      window.clearInterval(spawner);
    };
  }, []);

  useEffect(() => {
    if (timeLeft === 0 && !finishedRef.current) {
      finishedRef.current = true;
      onDone(scoreRef.current);
    }
  }, [timeLeft, onDone]);

  const handleTap = (idx: number) => {
    const slot = holes[idx];
    if (!slot) return;
    setHoles((prev) => prev.map((v, i) => (i === idx ? null : v)));
    if (slot.kind === 'cat' || slot.kind === 'guard') {
      sfx.bad();
      comboRef.current = 0;
      setCombo(0);
      const nextScore = Math.max(0, scoreRef.current - 12);
      scoreRef.current = nextScore;
      setScore(nextScore);
      onScore(nextScore);
      setFlashIdx({ idx, ok: false, label: slot.kind === 'cat' ? 'বিড়াল!' : 'দারোয়ান!' });
    } else {
      sfx.good();
      const nextCombo = comboRef.current + 1;
      comboRef.current = nextCombo;
      setCombo(nextCombo);
      const pts = (slot.kind === 'pickpocket' ? 16 : 12) + Math.min(8, nextCombo * 2);
      const nextScore = scoreRef.current + pts;
      scoreRef.current = nextScore;
      setScore(nextScore);
      onScore(nextScore);
      setFlashIdx({ idx, ok: true, label: 'পাকড়াও!' });
    }
    window.setTimeout(() => setFlashIdx(null), 260);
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

      {/* Night Patrol Atmosphere Header */}
      <div className="w-full rounded-2xl border-[3px] border-[#1E1B3A] bg-gradient-to-b from-[#0F172A] to-[#1E1B3A] p-2.5 shadow-inner">
        <div className="flex items-center justify-between px-1.5 mb-2 text-[10.5px] font-bold text-slate-200">
          <span className="inline-flex items-center gap-1">
            <Flashlight className="w-3.5 h-3.5 text-amber-300" /> রাতের টহল — গলি ও গেট
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-rose-500 animate-siren" />
            <span className="w-2 h-2 rounded-full bg-sky-400 animate-siren" />
            লাইভ
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {holes.map((slot, idx) => {
            const fl = flashIdx?.idx === idx ? flashIdx : null;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => handleTap(idx)}
                className={`relative h-[74px] rounded-xl border-2 flex flex-col items-center justify-center transition-all active:scale-95 cursor-pointer overflow-hidden ${
                  fl
                    ? fl.ok
                      ? 'bg-emerald-500/30 border-emerald-400'
                      : 'bg-rose-500/30 border-rose-400'
                    : slot
                      ? slot.kind === 'cat' || slot.kind === 'guard'
                        ? 'bg-sky-900/70 border-sky-400'
                        : 'bg-amber-400/20 border-amber-300 shadow-[0_0_16px_rgba(251,191,36,0.35)]'
                      : 'bg-[#171530] border-slate-700'
                }`}
              >
                {/* Corrugated shutter lines */}
                {!slot && !fl && (
                  <div
                    className="absolute inset-0 opacity-25"
                    style={{
                      backgroundImage:
                        'repeating-linear-gradient(180deg, transparent 0, transparent 7px, #64748B 7px, #64748B 8px)',
                    }}
                  />
                )}
                {fl ? (
                  <span
                    className={`font-display font-extrabold text-xs ${
                      fl.ok ? 'text-emerald-200' : 'text-rose-200'
                    }`}
                  >
                    {fl.label}
                  </span>
                ) : slot ? (
                  <div className="animate-pop-in flex flex-col items-center leading-none">
                    <span className="text-3xl">
                      {slot.kind === 'thief'
                        ? '🦹'
                        : slot.kind === 'pickpocket'
                          ? '🥷'
                          : slot.kind === 'cat'
                            ? '🐈'
                            : '👮'}
                    </span>
                    <span className="text-[9px] font-bold text-white/90 mt-1">
                      {slot.kind === 'thief'
                        ? 'চোর!'
                        : slot.kind === 'pickpocket'
                          ? 'পকেটমার!'
                          : slot.kind === 'cat'
                            ? 'বিড়াল'
                            : 'সঙ্গী'}
                    </span>
                  </div>
                ) : (
                  <span className="text-[10px] font-bold text-slate-500 relative z-10">
                    গেট {toBn(idx + 1)}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <p className="text-[11px] text-slate-600 text-center">
        🦹 চোর ও 🥷 পকেটমার ধরুন · 🐈 বিড়াল ও 👮 সঙ্গীকে ছেড়ে দিন!
      </p>
    </div>
  );
};

/* ---------------- 2. DHAKA TONG / FOOD ORDER MAKER ---------------- */
const TEA_ITEMS = [
  { id: 'milk_tea', name: 'দুধ চা', icon: '☕' },
  { id: 'red_tea', name: 'রঙ চা', icon: '🍵' },
  { id: 'lemon', name: 'লেবু', icon: '🍋' },
  { id: 'biscuit', name: 'বিস্কুট', icon: '🍪' },
  { id: 'singara', name: 'শিঙাড়া', icon: '🥟' },
  { id: 'fuchka', name: 'ফুচকা', icon: '🥗' },
];

const CUSTOMERS = [
  { icon: '🧑‍💼', quote: 'মামা, তাড়াতাড়ি দেন—অফিস দেরি হচ্ছে!' },
  { icon: '🎓', quote: 'রঙ চায়ে লেবুটা একটু বেশি দিয়েন!' },
  { icon: '👩‍🦰', quote: 'ভাই, গরম গরম হলেই জমে যাবে!' },
  { icon: '🧔', quote: 'আড্ডার ফাঁকে হালকা নাস্তা চাই।' },
  { icon: '👷', quote: 'সারাদিন খাটুনি—কড়া করে বানান!' },
];

function makeOrder(round: number): string[] {
  const len = round >= 3 ? 3 : 2;
  const picks: string[] = [];
  for (let i = 0; i < len; i++) {
    picks.push(TEA_ITEMS[Math.floor(Math.random() * TEA_ITEMS.length)].id);
  }
  return picks;
}

const TeaGame: React.FC<{ onDone: (score: number) => void; onScore: (s: number) => void }> = ({
  onDone,
  onScore,
}) => {
  const [timeLeft, setTimeLeft] = useState(22);
  const [score, setScore] = useState(0);
  const [orderNum, setOrderNum] = useState(1);
  const [order, setOrder] = useState<string[]>(() => makeOrder(1));
  const [step, setStep] = useState(0);
  const [patience, setPatience] = useState(100);
  const [wrongFlash, setWrongFlash] = useState(false);
  const [customer, setCustomer] = useState(() => CUSTOMERS[0]);
  const [tipText, setTipText] = useState<string | null>(null);

  const scoreRef = useRef(0);
  const patienceRef = useRef(100);
  const finishedRef = useRef(false);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setTimeLeft((t) => (t <= 1 ? 0 : t - 1));
    }, 1000);

    const pat = window.setInterval(() => {
      if (finishedRef.current) return;
      const next = Math.max(0, patienceRef.current - 1.6);
      patienceRef.current = next;
      setPatience(next);
    }, 100);

    return () => {
      window.clearInterval(timer);
      window.clearInterval(pat);
    };
  }, []);

  useEffect(() => {
    if (timeLeft === 0 && !finishedRef.current) {
      finishedRef.current = true;
      onDone(scoreRef.current);
    }
  }, [timeLeft, onDone]);

  const handlePick = (itemId: string) => {
    if (order[step] === itemId) {
      sfx.tap();
      if (step + 1 >= order.length) {
        sfx.coin();
        const fastTip = patienceRef.current >= 55 ? 8 : 0;
        const pts = (order.length === 3 ? 28 : 20) + fastTip;
        const nextScore = scoreRef.current + pts;
        scoreRef.current = nextScore;
        setScore(nextScore);
        onScore(nextScore);
        if (fastTip > 0) {
          setTipText(`দ্রুত সার্ভিস টিপস +${toBn(fastTip)}!`);
          window.setTimeout(() => setTipText(null), 650);
        }
        const nextOrderNum = orderNum + 1;
        setOrderNum(nextOrderNum);
        setOrder(makeOrder(nextOrderNum));
        setCustomer(CUSTOMERS[(nextOrderNum - 1) % CUSTOMERS.length]);
        patienceRef.current = 100;
        setPatience(100);
        setStep(0);
      } else {
        setStep(step + 1);
      }
    } else {
      sfx.bad();
      setWrongFlash(true);
      patienceRef.current = Math.max(15, patienceRef.current - 15);
      setPatience(patienceRef.current);
      setStep(0);
      window.setTimeout(() => setWrongFlash(false), 260);
    }
  };

  return (
    <div className="flex flex-col items-center gap-2.5">
      <div className="w-full flex items-center justify-between text-xs font-bold text-[#1E1B3A] tabular-nums">
        <span className="inline-flex items-center gap-1">
          <Timer className="w-4 h-4 text-[#EC1D7B]" /> {toBn(timeLeft)} সে.
        </span>
        <span className="text-emerald-700">স্কোর: {toBn(score)}</span>
        <span className="text-indigo-700">কাস্টমার #{toBn(orderNum)}</span>
      </div>

      {/* Customer Counter Card */}
      <div
        className={`w-full rounded-2xl border-[2.5px] border-[#1E1B3A] p-2.5 transition-colors ${
          wrongFlash ? 'bg-rose-100' : 'bg-white'
        }`}
      >
        <div className="flex items-center gap-2 mb-1.5">
          <span className="w-9 h-9 rounded-full bg-amber-100 border-2 border-[#1E1B3A] flex items-center justify-center text-xl shrink-0">
            {customer.icon}
          </span>
          <div className="flex-1 min-w-0">
            <p className="text-[11px] font-bold text-[#1E1B3A] truncate">"{customer.quote}"</p>
            <div className="mt-1 flex items-center gap-1.5">
              <span className="text-[9px] font-bold text-slate-500">ধৈর্য</span>
              <div className="flex-1 h-2 rounded-full bg-slate-200 overflow-hidden">
                <div
                  className={`h-full transition-[width] duration-100 ${
                    patience < 35 ? 'bg-rose-500' : patience < 65 ? 'bg-amber-400' : 'bg-emerald-500'
                  }`}
                  style={{ width: `${patience}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Tray / Order Sequence */}
        <div className="flex items-center justify-center gap-1.5 flex-wrap bg-[#FAF6EC] rounded-xl border border-amber-300 p-2">
          {order.map((id, i) => {
            const item = TEA_ITEMS.find((t) => t.id === id)!;
            const done = i < step;
            const active = i === step;
            return (
              <div
                key={`${orderNum}-${i}`}
                className={`px-2.5 py-1 rounded-xl border-2 flex items-center gap-1 text-xs font-bold ${
                  done
                    ? 'bg-emerald-100 border-emerald-600 text-emerald-800 line-through opacity-75'
                    : active
                      ? 'bg-[#FFD43B] border-[#1E1B3A] text-[#1E1B3A] scale-105 shadow-sm'
                      : 'bg-white border-slate-300 text-slate-600'
                }`}
              >
                <span className="text-base">{item.icon}</span>
                <span>{item.name}</span>
              </div>
            );
          })}
        </div>

        {tipText && (
          <p className="text-center text-[10.5px] font-extrabold text-emerald-700 mt-1">{tipText}</p>
        )}
      </div>

      {/* Stall Counter Buttons */}
      <div className="grid grid-cols-3 gap-2 w-full">
        {TEA_ITEMS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => handlePick(item.id)}
            className="game-btn-press bg-[#FAF6EC] hover:bg-amber-100 border-[2.5px] border-[#1E1B3A] rounded-2xl py-2.5 px-1.5 flex flex-col items-center gap-0.5 shadow-[0_3px_0_#1E1B3A] cursor-pointer"
          >
            <span className="text-3xl leading-none">{item.icon}</span>
            <span className="text-[11px] font-bold text-[#1E1B3A]">{item.name}</span>
          </button>
        ))}
      </div>
    </div>
  );
};

/* ---------------- 3. REALISTIC TAKA & RECEIPT MATH ---------------- */
interface MathQuestion {
  bill: number;
  paid: number;
  answer: number;
  itemsSummary: string;
  choices: number[];
}

const RECEIPT_SETS = [
  'দুধ চা + শিঙাড়া + পানি',
  'সবজি প্যাক + ভ্যান ভাড়া',
  'টিকিট + রিজার্ভেশন চার্জ',
  'ভাত-ডাল + ডিম ভাজি',
  'কাপড় + প্যাকিং বক্স',
];

function noteStyle(amount: number): string {
  if (amount >= 500) return 'bg-purple-100 border-purple-700 text-purple-950';
  if (amount >= 200) return 'bg-amber-100 border-amber-700 text-amber-950';
  if (amount >= 100) return 'bg-sky-100 border-sky-700 text-sky-950';
  return 'bg-emerald-100 border-emerald-700 text-emerald-950';
}

function makeMathQ(): MathQuestion {
  const paidOptions = [50, 100, 200, 500];
  const paid = paidOptions[Math.floor(Math.random() * paidOptions.length)];
  const minBill = Math.max(12, Math.floor(paid * 0.2));
  const bill = minBill + Math.floor(Math.random() * (paid - minBill - 5));
  const answer = paid - bill;
  const set = new Set<number>([answer]);
  while (set.size < 4) {
    const offset = [5, -5, 10, -10, 2, -2, 20, -15][Math.floor(Math.random() * 8)];
    const candidate = answer + offset;
    if (candidate > 0 && candidate < paid) set.add(candidate);
  }
  const choices = Array.from(set).sort((a, b) => a - b);
  return {
    bill,
    paid,
    answer,
    itemsSummary: RECEIPT_SETS[Math.floor(Math.random() * RECEIPT_SETS.length)],
    choices,
  };
}

const MathGame: React.FC<{ onDone: (score: number) => void; onScore: (s: number) => void }> = ({
  onDone,
  onScore,
}) => {
  const [timeLeft, setTimeLeft] = useState(22);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [q, setQ] = useState<MathQuestion>(() => makeMathQ());
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const scoreRef = useRef(0);
  const finishedRef = useRef(false);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setTimeLeft((t) => (t <= 1 ? 0 : t - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (timeLeft === 0 && !finishedRef.current) {
      finishedRef.current = true;
      onDone(scoreRef.current);
    }
  }, [timeLeft, onDone]);

  const answer = (val: number) => {
    if (feedback) return;
    if (val === q.answer) {
      sfx.coin();
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      const pts = 20 + Math.min(15, nextStreak * 3);
      const nextScore = scoreRef.current + pts;
      scoreRef.current = nextScore;
      setScore(nextScore);
      onScore(nextScore);
      setFeedback({ ok: true, text: `সঠিক ভাঙতি! +${toBn(pts)}` });
    } else {
      sfx.bad();
      setStreak(0);
      setFeedback({ ok: false, text: `সঠিক ছিল ৳${toBn(q.answer)}` });
    }
    window.setTimeout(() => {
      setFeedback(null);
      setQ(makeMathQ());
    }, 340);
  };

  return (
    <div className="flex flex-col items-center gap-2.5">
      <div className="w-full flex items-center justify-between text-xs font-bold text-[#1E1B3A] tabular-nums">
        <span className="inline-flex items-center gap-1">
          <Timer className="w-4 h-4 text-[#EC1D7B]" /> {toBn(timeLeft)} সে.
        </span>
        <span className="text-emerald-700">স্কোর: {toBn(score)}</span>
        <span className="text-amber-700">টানা: {toBn(streak)}</span>
      </div>

      {/* Banknote & Paper Receipt */}
      <div
        className={`w-full rounded-2xl border-[2.5px] border-[#1E1B3A] p-3 transition-colors ${
          feedback ? (feedback.ok ? 'bg-emerald-50' : 'bg-rose-50') : 'bg-white'
        }`}
      >
        <div className="flex items-center justify-between gap-2.5">
          {/* Illustrated BD Taka Banknote */}
          <div
            className={`flex-1 rounded-xl border-2 border-dashed p-2 text-center shadow-sm ${noteStyle(
              q.paid
            )}`}
          >
            <span className="block text-[9px] font-bold uppercase tracking-wide opacity-80">
              বাংলাদেশ ব্যাংক · নোট
            </span>
            <span className="font-display font-extrabold text-2xl leading-tight tabular-nums">
              ৳{toBn(q.paid)}
            </span>
            <span className="block text-[9px] font-semibold">কাস্টমার দিলো</span>
          </div>

          <span className="font-display font-extrabold text-2xl text-[#1E1B3A]">−</span>

          {/* Paper Receipt Slip */}
          <div className="flex-1 rounded-xl border-2 border-slate-300 bg-[#FFFCF2] p-2 text-center shadow-sm">
            <span className="block text-[9px] font-bold text-slate-500 truncate">
              {q.itemsSummary}
            </span>
            <span className="font-display font-extrabold text-2xl text-amber-900 leading-tight tabular-nums">
              ৳{toBn(q.bill)}
            </span>
            <span className="block text-[9px] font-semibold text-amber-700">মোট বিল</span>
          </div>
        </div>

        <p className="mt-2 text-center text-[11px] font-extrabold text-[#1E1B3A]">
          {feedback ? (
            <span className={feedback.ok ? 'text-emerald-700' : 'text-rose-700'}>
              {feedback.text}
            </span>
          ) : (
            'কত টাকা ভাঙতি ফেরত দেবেন?'
          )}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2.5 w-full">
        {q.choices.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => answer(c)}
            className="game-btn-press bg-[#FFD43B] hover:bg-amber-300 border-[2.5px] border-[#1E1B3A] rounded-2xl py-3 text-xl font-display font-extrabold text-[#1E1B3A] shadow-[0_3px_0_#1E1B3A] cursor-pointer tabular-nums"
          >
            ৳{toBn(c)}
          </button>
        ))}
      </div>
    </div>
  );
};

/* ---------------- 4. SCROLLING DHAKA TRAFFIC & DELIVERY ---------------- */
interface RoadEntity {
  id: number;
  lane: 0 | 1 | 2;
  y: number; // 0..100
  kind: 'bus' | 'cng' | 'hole' | 'coin' | 'parcel';
  nearMissed?: boolean;
}

const DeliveryGame: React.FC<{
  job: JobDef;
  onDone: (score: number) => void;
  onScore: (s: number) => void;
}> = ({ job, onDone, onScore }) => {
  const [timeLeft, setTimeLeft] = useState(19);
  const [lane, setLane] = useState<0 | 1 | 2>(1);
  const [score, setScore] = useState(0);
  const [entities, setEntities] = useState<RoadEntity[]>([]);
  const [hitFlash, setHitFlash] = useState(false);
  const [callout, setCallout] = useState<string | null>(null);

  const laneRef = useRef<0 | 1 | 2>(1);
  const scoreRef = useRef(0);
  const entitiesRef = useRef<RoadEntity[]>([]);
  const entId = useRef(1);
  const finishedRef = useRef(false);

  const playerIcon =
    job.icon === '🛺' || job.id.includes('rickshaw')
      ? '🛺'
      : job.icon === '🚗' || job.id.includes('driver')
        ? '🚗'
        : job.icon === '🚚' || job.icon === '📦'
          ? '🚚'
          : '🛵';

  useEffect(() => {
    laneRef.current = lane;
  }, [lane]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        setLane((l) => (l > 0 ? ((l - 1) as 0 | 1 | 2) : 0));
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        setLane((l) => (l < 2 ? ((l + 1) as 0 | 1 | 2) : 2));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const secTimer = window.setInterval(() => {
      setTimeLeft((t) => (t <= 1 ? 0 : t - 1));
    }, 1000);

    let tick = 0;
    const loop = window.setInterval(() => {
      if (finishedRef.current) return;
      tick += 1;
      const speed = 7.4 + Math.min(2.2, scoreRef.current / 90);
      const next: RoadEntity[] = [];
      let scoreDelta = 0;
      let hitGood = false;
      let hitBad = false;
      let nearMiss = false;

      for (const e of entitiesRef.current) {
        const ny = e.y + (e.kind === 'bus' ? speed * 1.12 : e.kind === 'cng' ? speed * 1.05 : speed);
        if (ny >= 74 && ny <= 92 && e.lane === laneRef.current) {
          if (e.kind === 'coin' || e.kind === 'parcel') {
            scoreDelta += e.kind === 'parcel' ? 22 : 14;
            hitGood = true;
            continue;
          } else {
            scoreDelta -= 12;
            hitBad = true;
            continue;
          }
        }
        // Close dodge bonus!
        if (
          !e.nearMissed &&
          (e.kind === 'bus' || e.kind === 'cng') &&
          ny >= 84 &&
          Math.abs(e.lane - laneRef.current) === 1
        ) {
          e.nearMissed = true;
          scoreDelta += 6;
          nearMiss = true;
        }
        if (ny < 106) next.push({ ...e, y: ny });
      }

      if (tick % 6 === 0) {
        const lanePick = Math.floor(Math.random() * 3) as 0 | 1 | 2;
        const r = Math.random();
        const kind =
          r < 0.24 ? 'bus' : r < 0.42 ? 'cng' : r < 0.56 ? 'hole' : r < 0.8 ? 'coin' : 'parcel';
        next.push({ id: entId.current++, lane: lanePick, y: -8, kind });
      }

      entitiesRef.current = next;
      setEntities(next);

      if (hitGood) sfx.coin();
      if (nearMiss && !hitBad) {
        setCallout('চুলচেরা বাঁচা! +৬');
        window.setTimeout(() => setCallout(null), 500);
      }
      if (hitBad) {
        sfx.bad();
        setHitFlash(true);
        setCallout('ধাক্কা! -১২');
        window.setTimeout(() => {
          setHitFlash(false);
          setCallout(null);
        }, 300);
      }
      if (scoreDelta !== 0) {
        const updatedScore = Math.max(0, scoreRef.current + scoreDelta);
        scoreRef.current = updatedScore;
        setScore(updatedScore);
        onScore(updatedScore);
      }
    }, 82);

    return () => {
      window.clearInterval(secTimer);
      window.clearInterval(loop);
    };
  }, [onScore]);

  useEffect(() => {
    if (timeLeft === 0 && !finishedRef.current) {
      finishedRef.current = true;
      onDone(scoreRef.current);
    }
  }, [timeLeft, onDone]);

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="w-full flex items-center justify-between text-xs font-bold text-[#1E1B3A] tabular-nums">
        <span className="inline-flex items-center gap-1">
          <Timer className="w-4 h-4 text-[#EC1D7B]" /> {toBn(timeLeft)} সে.
        </span>
        <span className="text-emerald-700">স্কোর: {toBn(score)}</span>
        <span className="text-amber-700">{callout || 'কাছ দিয়ে কাটালে +৬!'}</span>
      </div>

      {/* Scrolling Dhaka Asphalt Road */}
      <div className="relative w-full h-[222px] rounded-2xl border-[3px] border-[#1E1B3A] overflow-hidden flex">
        {/* Left Sidewalk Curb */}
        <div
          className="w-3 h-full shrink-0 animate-road-scroll border-r-2 border-[#1E1B3A]"
          style={{
            backgroundImage: 'repeating-linear-gradient(180deg, #FACC15 0, #FACC15 28px, #1E1B3A 28px, #1E1B3A 56px)',
          }}
        />

        {/* 3 Lanes */}
        <div
          className={`relative flex-1 h-full grid grid-cols-3 transition-colors ${
            hitFlash ? 'bg-rose-900' : 'bg-[#333845]'
          }`}
        >
          {[0, 1, 2].map((l) => (
            <div
              key={l}
              onClick={() => setLane(l as 0 | 1 | 2)}
              className="relative h-full cursor-pointer"
            >
              {l < 2 && (
                <div
                  className="absolute right-0 top-0 bottom-0 w-1 animate-road-scroll"
                  style={{
                    backgroundImage:
                      'repeating-linear-gradient(180deg, rgba(253,230,138,0.8) 0, rgba(253,230,138,0.8) 26px, transparent 26px, transparent 56px)',
                  }}
                />
              )}
            </div>
          ))}

          {/* Falling Entities */}
          {entities.map((e) => (
            <div
              key={e.id}
              style={{
                left: `${e.lane * 33.333 + 16.666}%`,
                top: `${e.y}%`,
                transform: 'translate(-50%, -50%)',
              }}
              className="absolute pointer-events-none select-none flex flex-col items-center"
            >
              {(e.kind === 'bus' || e.kind === 'cng') && (
                <div className="w-10 h-4 bg-gradient-to-b from-transparent to-amber-200/40 rounded-full -mb-2 blur-[2px]" />
              )}
              <span className="text-3xl leading-none drop-shadow">
                {e.kind === 'bus'
                  ? '🚌'
                  : e.kind === 'cng'
                    ? '🚖'
                    : e.kind === 'hole'
                      ? '🕳️'
                      : e.kind === 'parcel'
                        ? '📦'
                        : '💰'}
              </span>
            </div>
          ))}

          {/* Player Vehicle */}
          <div
            style={{
              left: `${lane * 33.333 + 16.666}%`,
              top: '83%',
              transform: 'translate(-50%, -50%)',
            }}
            className="absolute pointer-events-none transition-[left] duration-100 ease-out flex flex-col items-center"
          >
            <div className="w-8 h-3 bg-emerald-300/45 rounded-full blur-[3px] -mb-1" />
            <span className="text-4xl leading-none drop-shadow-[0_4px_4px_rgba(0,0,0,0.5)]">
              {playerIcon}
            </span>
          </div>
        </div>

        {/* Right Sidewalk Curb */}
        <div
          className="w-3 h-full shrink-0 animate-road-scroll border-l-2 border-[#1E1B3A]"
          style={{
            backgroundImage: 'repeating-linear-gradient(180deg, #FACC15 0, #FACC15 28px, #1E1B3A 28px, #1E1B3A 56px)',
          }}
        />
      </div>

      {/* Lane Tap Controls */}
      <div className="grid grid-cols-3 gap-2 w-full">
        {['বাম', 'মাঝে', 'ডান'].map((label, idx) => (
          <button
            key={label}
            type="button"
            onClick={() => setLane(idx as 0 | 1 | 2)}
            className={`game-btn-press py-2 rounded-xl border-2 border-[#1E1B3A] font-bold text-sm cursor-pointer ${
              lane === idx
                ? 'bg-[#FFD43B] text-[#1E1B3A] shadow-[0_2px_0_#1E1B3A]'
                : 'bg-white text-slate-700'
            }`}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
};

/* ---------------- 5. CONTEXTUAL PRECISION TIMING (Stamp / Clap / Tandoor) ---------------- */
const TimingGame: React.FC<{
  job: JobDef;
  onDone: (score: number) => void;
  onScore: (s: number) => void;
}> = ({ job, onDone, onScore }) => {
  const TOTAL_ROUNDS = 8;
  const [round, setRound] = useState(1);
  const [score, setScore] = useState(0);
  const [pos, setPos] = useState(10); // 0..100
  const [target, setTarget] = useState(() => 25 + Math.floor(Math.random() * 50));
  const [lastResult, setLastResult] = useState<{ label: string; stamp: string; ok: boolean } | null>(null);
  const dirRef = useRef(1);
  const posRef = useRef(10);
  const scoreRef = useRef(0);
  const roundRef = useRef(1);

  const theme =
    job.id === 'fdc_clap'
      ? { badge: '🎬 ক্ল্যাপবোর্ড শট', btn: 'অ্যাকশন! ক্ল্যাপ দিন', goodStamp: 'শট ওকে!' }
      : job.id === 'old_bakarkhani'
        ? { badge: '🔥 তন্দুর তাপমাত্রা', btn: 'এখনই তুলুন!', goodStamp: 'মচমচে!' }
        : job.id === 'motijheel_stamp'
          ? { badge: '📝 সরকারি ফাইল সিল', btn: 'সিল মারুন!', goodStamp: 'অনুমোদিত' }
          : { badge: '🎯 নিখুঁত টাইমিং', btn: 'এখনই চাপুন!', goodStamp: 'পারফেক্ট!' };

  useEffect(() => {
    const speed = 2.6;
    const loop = window.setInterval(() => {
      let next = posRef.current + dirRef.current * (speed + roundRef.current * 0.34);
      if (next >= 96) {
        next = 96;
        dirRef.current = -1;
      } else if (next <= 4) {
        next = 4;
        dirRef.current = 1;
      }
      posRef.current = next;
      setPos(next);
    }, 24);
    return () => window.clearInterval(loop);
  }, []);

  const hit = () => {
    const dist = Math.abs(posRef.current - target);
    let pts = 0;
    let label = 'মিস!';
    let stamp = 'মিস!';
    let ok = false;
    if (dist <= 5) {
      pts = 24;
      label = 'একদম পারফেক্ট! +২৪';
      stamp = theme.goodStamp;
      ok = true;
      sfx.coin();
    } else if (dist <= 13) {
      pts = 14;
      label = 'চমৎকার! +১৪';
      stamp = 'ভালো!';
      ok = true;
      sfx.good();
    } else {
      pts = 0;
      label = 'একটু ফসকে গেছে!';
      stamp = 'ফসকেছে';
      sfx.bad();
    }
    scoreRef.current += pts;
    setScore(scoreRef.current);
    onScore(scoreRef.current);
    setLastResult({ label, stamp, ok });

    if (roundRef.current >= TOTAL_ROUNDS) {
      window.setTimeout(() => onDone(scoreRef.current), 320);
    } else {
      roundRef.current += 1;
      setRound(roundRef.current);
      setTarget(18 + Math.floor(Math.random() * 64));
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        hit();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target]);

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="w-full flex items-center justify-between text-xs font-bold text-[#1E1B3A] tabular-nums">
        <span>রাউন্ড: {toBn(round)}/{toBn(TOTAL_ROUNDS)}</span>
        <span className="text-emerald-700">স্কোর: {toBn(score)}</span>
      </div>

      {/* Contextual Workspace Card */}
      <div className="relative w-full rounded-2xl border-[2.5px] border-[#1E1B3A] bg-white p-3.5 flex flex-col items-center gap-2 overflow-hidden">
        <span className="text-xs font-extrabold text-[#1E1B3A]">{theme.badge}</span>
        <div className="w-full h-14 rounded-xl bg-[#FAF6EC] border-2 border-dashed border-slate-300 flex items-center justify-center relative">
          {lastResult ? (
            <span
              key={round}
              className={`animate-stamp-drop px-4 py-1 rounded-lg border-3 font-display font-extrabold text-lg ${
                lastResult.ok
                  ? 'bg-emerald-50 border-emerald-600 text-emerald-700'
                  : 'bg-rose-50 border-rose-600 text-rose-700'
              }`}
            >
              {lastResult.stamp}
            </span>
          ) : (
            <span className="text-xs font-semibold text-slate-400">সোনালী ঘরে আসতেই চাপুন</span>
          )}
        </div>

        {/* Track */}
        <div className="relative w-full h-12 rounded-xl bg-[#2B264F] border-[2.5px] border-[#1E1B3A] overflow-hidden shadow-inner">
          <div
            style={{ left: `${target - 13}%`, width: '26%' }}
            className="absolute top-0 bottom-0 bg-emerald-500/85"
          />
          <div
            style={{ left: `${target - 5}%`, width: '10%' }}
            className="absolute top-0 bottom-0 bg-[#FFD43B]"
          />
          <div
            style={{ left: `${pos}%` }}
            className="absolute top-0 bottom-0 w-2.5 -ml-[5px] bg-white border-2 border-[#EC1D7B] rounded-full shadow"
          />
        </div>
      </div>

      <div className="h-5 text-xs font-bold text-[#B9125E]">{lastResult?.label || '\u00A0'}</div>

      <button
        type="button"
        onClick={hit}
        className="game-btn-press w-full py-3.5 rounded-2xl bg-[#EC1D7B] hover:bg-pink-600 border-[3px] border-[#1E1B3A] text-white font-display font-extrabold text-lg shadow-[0_4px_0_#1E1B3A] cursor-pointer"
      >
        {theme.btn}
      </button>
    </div>
  );
};

/* ---------------- MODAL WRAPPER ---------------- */
export const MiniGameModal: React.FC<MiniGameModalProps> = ({ job, onFinish, onCancel }) => {
  const [liveScore, setLiveScore] = useState(0);
  const [countdown, setCountdown] = useState(3);
  const [popups, setPopups] = useState<{ id: number; text: string; positive: boolean }[]>([]);
  const [shaking, setShaking] = useState(false);

  const doneCalled = useRef(false);
  const prevScoreRef = useRef(0);
  const popupIdRef = useRef(1);

  const thresholds = getThresholds(job.miniGame);

  useEffect(() => {
    if (countdown <= 0) return;
    sfx.tap();
    const id = window.setTimeout(() => {
      setCountdown((c) => c - 1);
    }, 580);
    return () => window.clearTimeout(id);
  }, [countdown]);

  const onFinishRef = useRef(onFinish);
  useEffect(() => {
    onFinishRef.current = onFinish;
  }, [onFinish]);

  const handleScoreUpdate = useCallback((nextScore: number) => {
    const delta = nextScore - prevScoreRef.current;
    prevScoreRef.current = nextScore;
    setLiveScore(nextScore);
    if (delta !== 0) {
      const pid = popupIdRef.current++;
      const text = delta > 0 ? `+${toBn(delta)}` : `${toBn(delta)}`;
      const positive = delta > 0;
      setPopups((p) => [...p.slice(-3), { id: pid, text, positive }]);
      window.setTimeout(() => {
        setPopups((p) => p.filter((x) => x.id !== pid));
      }, 720);
      if (!positive) {
        setShaking(true);
        window.setTimeout(() => setShaking(false), 260);
      }
    }
  }, []);

  const handleDone = useCallback(
    (finalScore: number) => {
      if (doneCalled.current) return;
      doneCalled.current = true;
      const stars = computeStars(finalScore, getThresholds(job.miniGame));
      onFinishRef.current(stars, finalScore);
    },
    [job.miniGame]
  );

  const liveStars = computeStars(liveScore, thresholds);

  return (
    <div className="fixed inset-0 z-50 bg-[#15122B]/85 backdrop-blur-sm flex items-center justify-center p-3">
      <div
        className={`relative w-full max-w-[395px] game-card bg-[#FAF6EC] overflow-hidden animate-pop-in ${
          shaking ? 'animate-shake' : ''
        }`}
      >
        {/* Header */}
        <div className="bg-[#1E1B3A] px-4 py-2.5 flex items-center justify-between text-white">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-2xl">{job.icon}</span>
            <div className="min-w-0">
              <h3 className="font-display font-bold text-lg leading-tight truncate">{job.title}</h3>
              <p className="text-[11px] text-amber-300">{job.miniGameLabel}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="বাদ দিন"
            className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Live 3-Star Progress Bar */}
        <div className="bg-[#2B264F] px-4 py-2 flex items-center justify-between gap-2 text-xs text-white">
          <div className="flex items-center gap-1">
            {[1, 2, 3].map((s) => (
              <Star
                key={s}
                className={`w-4 h-4 transition-transform ${
                  liveStars >= s ? 'fill-[#FFD43B] text-[#FFD43B] scale-110' : 'text-slate-500'
                }`}
              />
            ))}
          </div>
          <div className="relative flex-1 h-2.5 bg-slate-800 rounded-full overflow-hidden mx-2">
            <div
              className="h-full bg-gradient-to-r from-[#FFD43B] to-[#EC1D7B] transition-[width] duration-150"
              style={{ width: `${Math.min(100, (liveScore / thresholds[2]) * 100)}%` }}
            />
            {[thresholds[0], thresholds[1]].map((tVal, i) => (
              <span
                key={i}
                style={{ left: `${(tVal / thresholds[2]) * 100}%` }}
                className="absolute top-0 bottom-0 w-0.5 bg-white/70"
              />
            ))}
          </div>
          <span className="text-[11px] text-amber-200 tabular-nums">
            ৩★: {toBn(thresholds[2])}
          </span>
        </div>

        {/* Floating Score Popups */}
        <div className="pointer-events-none absolute top-14 right-4 z-30 flex flex-col items-end gap-1">
          {popups.map((p) => (
            <span
              key={p.id}
              className={`animate-float-up font-display font-extrabold text-xl drop-shadow-[0_2px_0_rgba(30,27,58,0.85)] tabular-nums ${
                p.positive ? 'text-emerald-500' : 'text-rose-500'
              }`}
            >
              {p.text}
            </span>
          ))}
        </div>

        {/* Game Body or Countdown Overlay */}
        <div className="relative p-3.5 min-h-[290px] flex flex-col justify-center">
          {countdown > 0 ? (
            <div className="flex flex-col items-center justify-center py-8 gap-3 text-center">
              <p className="text-sm font-bold text-[#1E1B3A]">{job.miniGameLabel} শুরু হচ্ছে...</p>
              <div
                key={countdown}
                className="animate-countdown w-24 h-24 rounded-full bg-[#FFD43B] border-4 border-[#1E1B3A] shadow-[0_6px_0_#1E1B3A] flex items-center justify-center font-display font-extrabold text-6xl text-[#1E1B3A]"
              >
                {toBn(countdown)}
              </div>
              <p className="text-xs text-slate-600 font-semibold mt-1">{job.description}</p>
            </div>
          ) : (
            <>
              {job.miniGame === 'thief' && (
                <ThiefGame onDone={handleDone} onScore={handleScoreUpdate} />
              )}
              {job.miniGame === 'tea' && (
                <TeaGame onDone={handleDone} onScore={handleScoreUpdate} />
              )}
              {job.miniGame === 'math' && (
                <MathGame onDone={handleDone} onScore={handleScoreUpdate} />
              )}
              {job.miniGame === 'delivery' && (
                <DeliveryGame job={job} onDone={handleDone} onScore={handleScoreUpdate} />
              )}
              {job.miniGame === 'timing' && (
                <TimingGame job={job} onDone={handleDone} onScore={handleScoreUpdate} />
              )}
              {job.miniGame === 'scanner' && (
                <ScannerGame job={job} onDone={handleDone} onScore={handleScoreUpdate} />
              )}
              {job.miniGame === 'metro' && (
                <MetroGame job={job} onDone={handleDone} onScore={handleScoreUpdate} />
              )}
              {job.miniGame === 'sorting' && (
                <SortingGame job={job} onDone={handleDone} onScore={handleScoreUpdate} />
              )}
              {job.miniGame === 'match' && (
                <MatchGame job={job} onDone={handleDone} onScore={handleScoreUpdate} />
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
