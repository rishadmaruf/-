import { useEffect, useState, useCallback, useRef } from 'react';
import {
  BUSINESSES,
  DISTRICT_MAP,
  HOMES,
  OFFICES,
  OUTFITS,
  RANDOM_EVENTS,
  VEHICLES,
  BADGE_META,
  createInitialState,
  getBadgeTierForLevel,
  getLevelUpReward,
  getPlayerPoints,
  getRankForLevel,
} from './game/data';
import type {
  ActiveShiftResult,
  AchievementDef,
  ArrivalBanner,
  AudioSettings,
  DonationTier,
  TenderContract,
  BusinessDef,
  DistrictId,
  GameLogEntry,
  GameState,
  HomeDef,
  JobDef,
  MarketItem,
  MedicalItem,
  OfficeDef,
  OutfitDef,
  OwnedBusinessState,
  RandomEventChoice,
  RandomEventDef,
  TabId,
  TransportOption,
  VehicleDef,
  WeatherType,
} from './game/types';
import {
  clamp,
  formatTaka,
  formatTimeBn,
  getHourPeriod,
  starsNeededForLevel,
  toBn,
  xpNeededForLevel,
} from './game/bn';
import { setAmbientWeather, setAudioSettings, setSoundMuted, sfx, unlockAudioFromGesture } from './game/sound';
import { SplashScreen } from './components/SplashScreen';
import { CityScene } from './components/CityScene';
import { DhakaMap } from './components/DhakaMap';
import { MiniGameModal } from './components/MiniGameModal';
import { ShiftResultModal } from './components/ShiftResultModal';
import type { User } from 'firebase/auth';
import {
  sendAddaMessage,
  signInWithGoogle,
  signOutUser,
  subscribeAuth,
  syncDistrictHonor,
  syncPublicProfileAndSave,
  testConnection,
  type AddaMessageDoc,
} from './firebase';
import { usePWAInstall } from './hooks/usePWAInstall';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { RandomEventModal } from './components/RandomEventModal';
import { ProfileLevelModal } from './components/ProfileLevelModal';
import { AchievementsModal } from './components/AchievementsModal';
import { DiaryModal } from './components/DiaryModal';
import { HowToPlayModal } from './components/HowToPlayModal';
import { TenderModal } from './components/TenderModal';
import { DistrictKingModal } from './components/DistrictKingModal';
import { DonateModal } from './components/DonateModal';
import { ChatHubModal } from './components/ChatHubModal';
import { LeaderboardModal, type LeaderboardTab } from './components/LeaderboardModal';
import {
  BusinessTab,
  HomeTab,
  JobsTab,
  MarketTab,
  MedicalTab,
  MoreTab,
  type BusinessSubTab,
  type MarketSubTab,
} from './components/TabViews';
import {
  MessageCircle,
  Volume2,
  VolumeX,
  Calendar,
  Landmark,
  Target,
  X,
} from 'lucide-react';

const SAVE_KEY = 'kamla_dhaka_save_v1';

function loadSavedState(): { state: GameState; hasSaved: boolean } {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return { state: createInitialState(), hasSaved: false };
    const parsed = JSON.parse(raw) as Partial<GameState>;
    const base = createInitialState();
    const businesses = parsed.businesses || {};
    const ownedBizData: Record<string, OwnedBusinessState> = { ...(parsed.ownedBizData || {}) };
    for (const [bId, lvl] of Object.entries(businesses)) {
      if ((lvl || 0) > 0 && !ownedBizData[bId]) {
        ownedBizData[bId] = {
          cashbox: 0,
          stockDays: 5,
          managerHired: false,
          boostedDay: -1,
        };
      }
    }
    return {
      state: {
        ...base,
        ...parsed,
        daily: { ...base.daily, ...(parsed.daily || {}) },
        ownedGear: Array.isArray(parsed.ownedGear) ? parsed.ownedGear : [],
        ownedOutfits: Array.isArray(parsed.ownedOutfits) ? parsed.ownedOutfits : ['casual'],
        equippedOutfit: parsed.equippedOutfit || 'casual',
        ownedVehicles: Array.isArray(parsed.ownedVehicles) ? parsed.ownedVehicles : ['none'],
        equippedVehicle: parsed.equippedVehicle || 'none',
        bankBalance: typeof parsed.bankBalance === 'number' ? parsed.bankBalance : 0,
        bankLoan: typeof parsed.bankLoan === 'number' ? parsed.bankLoan : 0,
        visitedDistricts: Array.isArray(parsed.visitedDistricts)
          ? parsed.visitedDistricts
          : [parsed.district || 'gulshan'],
        eventsSeen: typeof parsed.eventsSeen === 'number' ? parsed.eventsSeen : 0,
        officeId: parsed.officeId || 'room',
        businesses,
        ownedBizData,
        totalBizWithdrawn: typeof parsed.totalBizWithdrawn === 'number' ? parsed.totalBizWithdrawn : 0,
        jobStars: parsed.jobStars || {},
        logs: Array.isArray(parsed.logs) && parsed.logs.length > 0 ? parsed.logs : base.logs,
        audioSettings: {
          ...base.audioSettings,
          ...(parsed.audioSettings || {}),
        },
        claimedAchievements: Array.isArray(parsed.claimedAchievements) ? parsed.claimedAchievements : [],
        donationsByDistrict: parsed.donationsByDistrict || {},
        totalDonated: typeof parsed.totalDonated === 'number' ? parsed.totalDonated : 0,
        bestScore: typeof parsed.bestScore === 'number' ? parsed.bestScore : 0,
        weeklyPoints: typeof parsed.weeklyPoints === 'number' ? parsed.weeklyPoints : 0,
        bestTenderScore: typeof parsed.bestTenderScore === 'number' ? parsed.bestTenderScore : 0,
        tendersWon: typeof parsed.tendersWon === 'number' ? parsed.tendersWon : 0,
        threeStarGames: typeof parsed.threeStarGames === 'number' ? parsed.threeStarGames : 0,
        coldCuredCount: typeof parsed.coldCuredCount === 'number' ? parsed.coldCuredCount : 0,
        ridesTaken: typeof parsed.ridesTaken === 'number' ? parsed.ridesTaken : 0,
        foodsEaten: typeof parsed.foodsEaten === 'number' ? parsed.foodsEaten : 0,
        coursesCompleted: typeof parsed.coursesCompleted === 'number' ? parsed.coursesCompleted : 0,
      },
      hasSaved: true,
    };
  } catch {
    return { state: createInitialState(), hasSaved: false };
  }
}

function randomWeather(): WeatherType {
  const r = Math.random();
  if (r < 0.36) return 'rainy';
  if (r < 0.62) return 'cloudy';
  return 'sunny';
}

function PlayerAvatarSvg() {
  return (
    <svg viewBox="0 0 64 64" className="w-full h-full">
      <circle cx="32" cy="32" r="32" fill="#DCECFB" />
      {/* Shirt */}
      <path d="M12 62 C14 46, 50 46, 52 62 Z" fill="#2563EB" stroke="#1E1B3A" strokeWidth="2.5" />
      {/* Red/White Gamchha scarf accent */}
      <path d="M22 48 L32 60 L42 48" fill="#EC1D7B" stroke="#1E1B3A" strokeWidth="2" />
      {/* Neck */}
      <rect x="27" y="38" width="10" height="10" fill="#C68658" />
      {/* Head */}
      <circle cx="32" cy="28" r="14" fill="#D2956B" stroke="#1E1B3A" strokeWidth="2.5" />
      {/* Hair */}
      <path
        d="M18 26 C18 11, 46 11, 46 26 C42 20, 26 19, 18 26 Z"
        fill="#1E1B3A"
      />
      {/* Ears */}
      <circle cx="17.5" cy="29" r="3" fill="#C68658" stroke="#1E1B3A" strokeWidth="1.5" />
      <circle cx="46.5" cy="29" r="3" fill="#C68658" stroke="#1E1B3A" strokeWidth="1.5" />
      {/* Eyes */}
      <circle cx="27" cy="28" r="2" fill="#1E1B3A" />
      <circle cx="37" cy="28" r="2" fill="#1E1B3A" />
      <circle cx="27.6" cy="27.3" r="0.7" fill="#FFFFFF" />
      <circle cx="37.6" cy="27.3" r="0.7" fill="#FFFFFF" />
      {/* Smile */}
      <path
        d="M26 34 Q32 39 38 34"
        fill="none"
        stroke="#1E1B3A"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

const NAV_ITEMS: { id: TabId; label: string; icon: string }[] = [
  { id: 'jobs', label: 'কাজ', icon: '💼' },
  { id: 'market', label: 'বাজার', icon: '🍛' },
  { id: 'travel', label: 'যাতায়াত', icon: '🛺' },
  { id: 'home', label: 'বাসা', icon: '🏠' },
  { id: 'medical', label: 'চিকিৎসা', icon: '🏥' },
  { id: 'business', label: 'ব্যবসা', icon: '🏪' },
  { id: 'more', label: 'আরও', icon: '☰' },
];

export default function App() {
  const initialRef = useRef<{ state: GameState; hasSaved: boolean } | null>(null);
  if (initialRef.current === null) {
    initialRef.current = loadSavedState();
  }

  const [started, setStarted] = useState(false);
  const [state, setState] = useState<GameState>(initialRef.current.state);
  const [activeTab, setActiveTab] = useState<TabId>('travel');
  const [selectedMapDistrict, setSelectedMapDistrict] = useState<DistrictId | null>(null);
  const [dialogueIndex, setDialogueIndex] = useState(0);
  const [activeJob, setActiveJob] = useState<JobDef | null>(null);
  const [activeBoostBiz, setActiveBoostBiz] = useState<BusinessDef | null>(null);
  const [shiftResult, setShiftResult] = useState<ActiveShiftResult | null>(null);
  const [showLogs, setShowLogs] = useState(false);
  const [transitBanner, setTransitBanner] = useState<{ icon: string; text: string } | null>(null);
  const [arrivalBanner, setArrivalBanner] = useState<ArrivalBanner | null>(null);
  const [marketSubTab, setMarketSubTab] = useState<MarketSubTab>('food');
  const [bizSubTab, setBizSubTab] = useState<BusinessSubTab>('owned');
  const [activeEvent, setActiveEvent] = useState<RandomEventDef | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [showLevelModal, setShowLevelModal] = useState(false);
  const [showAchievements, setShowAchievements] = useState(false);
  const [showHowToPlay, setShowHowToPlay] = useState(false);
  const [showTender, setShowTender] = useState(false);
  const [activeTender, setActiveTender] = useState<TenderContract | null>(null);
  const [showDistrictKing, setShowDistrictKing] = useState(false);
  const [showDonate, setShowDonate] = useState(false);
  const [donateDistrict, setDonateDistrict] = useState<DistrictId | undefined>(undefined);
  const [showChat, setShowChat] = useState(false);
  const [activeChallenge, setActiveChallenge] = useState<AddaMessageDoc | null>(null);
  const [leaderboardTab, setLeaderboardTab] = useState<LeaderboardTab | null>(null);
  const pwa = usePWAInstall();
  const isOnline = useOnlineStatus();

  const toastTimerRef = useRef<number | null>(null);
  const stateRef = useRef<GameState>(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    setAudioSettings(state.audioSettings, state.weather);
  }, [state.audioSettings, state.weather]);

  useEffect(() => {
    setAmbientWeather(state.weather);
  }, [state.weather]);

  useEffect(() => {
    testConnection();
    return subscribeAuth((u) => setUser(u));
  }, []);

  // Debounced public profile & cloud save sync when signed in
  const syncKey = `${state.playerName}|${state.level}|${state.totalEarned}|${state.totalDonated}|${state.district}|${state.totalJobsDone}|${state.bestTenderScore}`;
  useEffect(() => {
    if (!user || !user.emailVerified || !isOnline) return;
    const t = window.setTimeout(() => {
      const s = stateRef.current;
      const bizCount = Object.values(s.businesses).filter((l) => l > 0).length;
      syncPublicProfileAndSave({
        user,
        displayName: s.playerName,
        level: s.level,
        rankTitle: getRankForLevel(s.level).title,
        points: getPlayerPoints(s),
        weeklyPoints: s.weeklyPoints || Math.round(getPlayerPoints(s) * 0.25),
        bestScore: s.bestScore,
        gamesPlayed: s.totalJobsDone,
        district: s.district,
        badgeTier: getBadgeTierForLevel(s.level),
        totalDonated: s.totalDonated,
        businessesCount: bizCount,
        bossReachedDay: s.bossReachedDay,
        money: s.money,
        day: s.day,
        totalEarned: s.totalEarned,
        bestTenderScore: s.bestTenderScore,
      }).catch(() => {});
    }, 1800);
    return () => window.clearTimeout(t);
  }, [user, isOnline, syncKey]);

  // Auto-save to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2400);
  }, []);

  const appendLog = useCallback(
    (
      prev: GameState,
      text: string,
      tone: GameLogEntry['tone'] = 'info',
      title?: string,
      amountDelta?: number
    ): GameLogEntry[] => {
      const entry: GameLogEntry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        day: prev.day,
        timeText: formatTimeBn(prev.minuteOfDay),
        title,
        text,
        amountDelta,
        tone,
      };
      return [entry, ...prev.logs].slice(0, 60);
    },
    []
  );

  // Advance clock cleanly with new-day rollover, weather shift, passive business income, & weekly rent
  const advanceTime = useCallback(
    (prev: GameState, addMinutes: number): GameState => {
      let totalMin = prev.minuteOfDay + addMinutes;
      let daysPassed = 0;
      while (totalMin >= 1440) {
        totalMin -= 1440;
        daysPassed += 1;
      }
      if (daysPassed === 0) {
        return { ...prev, minuteOfDay: totalMin };
      }

      const newDay = prev.day + daysPassed;
      const office = OFFICES.find((o) => o.id === prev.officeId) || OFFICES[0];
      const nextOwnedBizData: Record<string, OwnedBusinessState> = { ...prev.ownedBizData };
      let earnedPassive = 0;

      let nextMoney = prev.money;
      let nextLogs = prev.logs;
      let nextUnread = prev.unreadLogs;
      let nextLastRentDay = prev.lastRentDay;

      for (const b of BUSINESSES) {
        const lvl = prev.businesses[b.id] || 0;
        if (lvl <= 0) continue;
        const curBiz = nextOwnedBizData[b.id]
          ? { ...nextOwnedBizData[b.id] }
          : { cashbox: 0, stockDays: 5, managerHired: false, boostedDay: -1 };

        for (let d = 0; d < daysPassed; d++) {
          let activeDay = curBiz.stockDays > 0;
          if (!activeDay && curBiz.managerHired && nextMoney >= b.stockCostPerDay) {
            nextMoney -= b.stockCostPerDay;
            curBiz.stockDays += 1;
            activeDay = true;
          }
          if (activeDay) {
            const isBoosted = d === 0 && curBiz.boostedDay === prev.day;
            const gross =
              b.dailyIncome *
              (1 + office.incomeBonusPct / 100) *
              (isBoosted ? 1.5 : 1);
            const net = Math.round(gross * (curBiz.managerHired ? 0.92 : 1));
            curBiz.cashbox += net;
            curBiz.stockDays = Math.max(0, curBiz.stockDays - 1);
            earnedPassive += net;
          }
        }
        nextOwnedBizData[b.id] = curBiz;
      }

      if (earnedPassive > 0) {
        nextLogs = [
          {
            id: `biz-${Date.now()}`,
            day: newDay,
            timeText: formatTimeBn(totalMin),
            text: `ব্যবসার ক্যাশবাক্সে ${formatTaka(earnedPassive)} জমা হয়েছে!`,
            tone: 'money' as const,
          },
          ...nextLogs,
        ].slice(0, 35);
        nextUnread += 1;
      }

      // Weekly rent check every 7 days
      const home = HOMES.find((h) => h.id === prev.homeId) || HOMES[0];
      if (newDay - prev.lastRentDay >= 7) {
        nextMoney = Math.max(0, nextMoney - home.rentPerWeek);
        nextLastRentDay = newDay;
        nextLogs = [
          {
            id: `rent-${Date.now()}`,
            day: newDay,
            timeText: formatTimeBn(totalMin),
            text: `${home.name}-এর সাপ্তাহিক ভাড়া ${formatTaka(home.rentPerWeek)} পরিশোধ করা হয়েছে।`,
            tone: 'warn' as const,
          },
          ...nextLogs,
        ].slice(0, 35);
        nextUnread += 1;
      }

      const streakContinues =
        prev.daily.worked && prev.daily.threeStar && prev.daily.rested
          ? prev.streak + 1
          : prev.streak;

      // Daily Motijheel Bank savings interest (+5%) & loan interest (+3%)
      let nextBankBalance = prev.bankBalance;
      let nextBankLoan = prev.bankLoan;
      if (nextBankBalance > 0) {
        const interest = Math.round(nextBankBalance * (Math.pow(1.05, daysPassed) - 1));
        if (interest > 0) {
          nextBankBalance += interest;
          nextLogs = [
            {
              id: `bank-${Date.now()}`,
              day: newDay,
              timeText: formatTimeBn(totalMin),
              text: `মতিঝিল ব্যাংক থেকে ${formatTaka(interest)} সুদ জমা হয়েছে!`,
              tone: 'good' as const,
            },
            ...nextLogs,
          ].slice(0, 35);
          nextUnread += 1;
        }
      }
      if (nextBankLoan > 0) {
        nextBankLoan = Math.round(nextBankLoan * Math.pow(1.03, daysPassed));
      }

      return {
        ...prev,
        day: newDay,
        minuteOfDay: totalMin,
        weather: randomWeather(),
        money: nextMoney,
        bankBalance: nextBankBalance,
        bankLoan: nextBankLoan,
        ownedBizData: nextOwnedBizData,
        lastRentDay: nextLastRentDay,
        streak: streakContinues,
        daily: {
          day: newDay,
          worked: false,
          threeStar: false,
          rested: false,
          claimedBonus: false,
        },
        logs: nextLogs,
        unreadLogs: nextUnread,
      };
    },
    []
  );

  // Start Game from Splash Screen
  const handleStart = (startMuted: boolean) => {
    const nextAudio: AudioSettings = {
      ...state.audioSettings,
      master: !startMuted,
    };
    setAudioSettings(nextAudio, state.weather);
    setSoundMuted(startMuted);
    setState((prev) => ({ ...prev, muted: startMuted, audioSettings: nextAudio }));
    if (!startMuted) {
      unlockAudioFromGesture();
      sfx.rickshawBell();
    }
    setStarted(true);
  };

  // Toggle Mute
  const handleToggleMute = () => {
    setState((prev) => {
      const nextMuted = !prev.muted;
      const nextAudio = { ...prev.audioSettings, master: !nextMuted };
      setAudioSettings(nextAudio, prev.weather);
      if (!nextMuted) unlockAudioFromGesture();
      return { ...prev, muted: nextMuted, audioSettings: nextAudio };
    });
  };

  const handleUpdateAudio = (nextAudio: AudioSettings) => {
    setAudioSettings(nextAudio, state.weather);
    if (nextAudio.master) unlockAudioFromGesture();
    setState((prev) => ({
      ...prev,
      muted: !nextAudio.master,
      audioSettings: nextAudio,
    }));
  };

  const handleSignIn = async () => {
    try {
      const signedIn = await signInWithGoogle();
      if (signedIn) {
        sfx.win();
        showToast(`স্বাগতম, ${signedIn.displayName || state.playerName}!`);
      }
    } catch {
      sfx.bad();
      showToast('লগইন করা যায়নি — পপআপ চালু আছে কিনা দেখুন।');
    }
  };

  const handleSignOut = async () => {
    try {
      await signOutUser();
      showToast('সাইন-আউট সম্পন্ন হয়েছে।');
    } catch {
      showToast('সাইন-আউট করা যায়নি।');
    }
  };

  const handleClaimAchievement = (ach: AchievementDef) => {
    if (state.claimedAchievements.includes(ach.id)) return;
    sfx.win();
    setState((prev) => ({
      ...prev,
      money: prev.money + ach.rewardTaka,
      totalEarned: prev.totalEarned + ach.rewardTaka,
      claimedAchievements: [...prev.claimedAchievements, ach.id],
      logs: appendLog(
        prev,
        `অর্জন "${ach.title}"-এর উপহার ${formatTaka(ach.rewardTaka)} নিয়েছেন!`,
        'money',
        `${ach.icon} অর্জন উপহার`,
        ach.rewardTaka
      ),
    }));
    showToast(`🎁 +${formatTaka(ach.rewardTaka)} উপহার পেয়েছেন!`);
  };

  const handleShareAchievement = async (ach: AchievementDef) => {
    const shareText = `কামলা গেমে আমি "${ach.title}" অর্জন আনলক করেছি! ${ach.icon} (${ach.description}) — লেভেল ${toBn(state.level)}, মোট আয় ${formatTaka(state.totalEarned)}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: 'কামলা অর্জন', text: shareText });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareText);
      }
      sfx.good();
      showToast('শেয়ার কার্ড কপি হয়েছে! 📋');
    } catch {
      showToast('শেয়ার কার্ড কপি হয়েছে! 📋');
    }
  };

  const handleDonate = (districtId: DistrictId, tier: DonationTier) => {
    if (state.money < tier.amount) {
      sfx.bad();
      showToast('দান করার মতো টাকা নেই!');
      return;
    }
    sfx.win();
    const dName = DISTRICT_MAP[districtId].name;
    const newDistrictDonated = (state.donationsByDistrict[districtId] || 0) + tier.amount;
    setState((prev) => ({
      ...prev,
      money: prev.money - tier.amount,
      totalDonated: prev.totalDonated + tier.amount,
      donationsByDistrict: {
        ...prev.donationsByDistrict,
        [districtId]: newDistrictDonated,
      },
      mood: clamp(prev.mood + tier.moodGain),
      xp: prev.xp + tier.xpGain,
      logs: appendLog(
        prev,
        `${dName}-এ "${tier.label}"-এর জন্য ${formatTaka(tier.amount)} দান করেছেন।`,
        'good',
        '🫶 দান করেছেন',
        -tier.amount
      ),
    }));
    if (user && user.emailVerified) {
      const bizCount = BUSINESSES.filter(
        (b) => b.districtHint === districtId && (state.businesses[b.id] || 0) > 0
      ).length;
      syncDistrictHonor({
        user,
        districtId,
        displayName: state.playerName,
        donated: newDistrictDonated,
        businessesCount: bizCount,
      }).catch(() => {});
    }
    showToast(`🫶 ${dName}-এ দান সম্পন্ন! ঋণ সীমা ও সম্মান বাড়ল!`);
  };

  const handleStartTender = (contract: TenderContract) => {
    if (state.money < contract.entryFee) {
      sfx.bad();
      showToast('জামানতের টাকা নেই!');
      return;
    }
    sfx.tap();
    setState((prev) => ({
      ...prev,
      money: prev.money - contract.entryFee,
      logs: appendLog(
        prev,
        `"${contract.title}" টেন্ডারে জামানত ${formatTaka(contract.entryFee)} জমা দিয়েছেন।`,
        'warn',
        '📜 টেন্ডার জামানত',
        -contract.entryFee
      ),
    }));
    setShowTender(false);
    setActiveTender(contract);
  };

  const handleSendShiftChallenge = async (res: ActiveShiftResult) => {
    if (!user) {
      setShowChat(true);
      return;
    }
    try {
      await sendAddaMessage({
        user,
        senderName: state.playerName,
        senderLevel: state.level,
        kind: 'challenge',
        text: `⚔️ চ্যালেঞ্জ! ${res.job.icon} "${res.job.title}" খেলায় আমি পেয়েছি ${toBn(res.score)} পয়েন্ট (${'⭐'.repeat(res.stars)}) — হারাতে পারবেন?`,
        challengeJobId: res.job.id,
        challengeJobTitle: res.job.title,
        challengeJobIcon: res.job.icon,
        challengeMiniGame: res.job.miniGame,
        challengeScore: res.score,
        challengeStars: res.stars,
      });
      sfx.win();
      setShiftResult(null);
      setShowChat(true);
      showToast('⚔️ আড্ডাখানায় চ্যালেঞ্জ পাঠানো হয়েছে!');
    } catch {
      showToast('চ্যালেঞ্জ পাঠানো যায়নি!');
    }
  };

  // Travel between Dhaka neighborhoods
  const handleTravel = (to: DistrictId, option: TransportOption) => {
    if (state.money < option.cost) {
      sfx.bad();
      showToast('যথেষ্ট টাকা নেই!');
      return;
    }
    if (state.energy < option.energyCost) {
      sfx.bad();
      showToast('এনার্জি কম! আগে বিশ্রাম নিন বা খান।');
      return;
    }

    if (option.id === 'rickshaw') sfx.rickshawBell();
    else sfx.good();

    const dest = DISTRICT_MAP[to];
    setSelectedMapDistrict(null);
    setTransitBanner({
      icon: option.icon,
      text: `${option.name}-এ করে ${dest.name} যাচ্ছেন...`,
    });

    window.setTimeout(() => {
      const cur = stateRef.current;
      const veh = VEHICLES.find((v) => v.id === cur.equippedVehicle) || VEHICLES[0];
      const adjustedMin = option.id === 'own_vehicle'
        ? option.minutes
        : Math.max(5, Math.round(option.minutes * (1 - veh.travelSpeedBonus / 100)));
      const adjustedEnergy = option.id === 'own_vehicle'
        ? option.energyCost
        : Math.max(0, option.energyCost - veh.energySave);
      const rainPenalty =
        cur.weather === 'rainy' &&
        !cur.ownedGear.includes('umbrella') &&
        cur.equippedVehicle !== 'car' &&
        option.id !== 'metro' &&
        option.id !== 'cng'
          ? 4
          : 0;
      const hungerCost = Math.max(1, Math.round(adjustedMin / 15));
      const moodDelta = option.moodDelta - rainPenalty;

      setState((prev) => {
        const progressed = advanceTime(prev, adjustedMin);
        const visited = prev.visitedDistricts.includes(to)
          ? prev.visitedDistricts
          : [...prev.visitedDistricts, to];
        const text = `${option.name}-এ করে ${dest.name} পৌঁছেছেন${
          option.cost > 0 ? ` (${formatTaka(option.cost)})` : ''
        }।`;
        return {
          ...progressed,
          district: to,
          visitedDistricts: visited,
          money: progressed.money - option.cost,
          hunger: clamp(progressed.hunger - hungerCost),
          energy: clamp(progressed.energy - adjustedEnergy),
          mood: clamp(progressed.mood + moodDelta),
          health: clamp(progressed.health - (rainPenalty > 0 ? 3 : 0)),
          logs: appendLog(progressed, text, 'info'),
        };
      });
      setDialogueIndex(0);
      setTransitBanner(null);
      setArrivalBanner({
        districtId: to,
        transportName: option.name,
        transportIcon: option.icon,
        minutes: adjustedMin,
        hungerDelta: -hungerCost,
        energyDelta: -adjustedEnergy,
        moodDelta,
      });
      setActiveTab('jobs');

      // 35% chance for a lively Dhaka street encounter!
      if (Math.random() < 0.35) {
        const pick = RANDOM_EVENTS[Math.floor(Math.random() * RANDOM_EVENTS.length)];
        window.setTimeout(() => setActiveEvent(pick), 380);
      }
    }, 650);
  };

  // Apply Job Shift Outcome (played or skipped)
  const applyJobOutcome = useCallback(
    (job: JobDef, stars: 0 | 1 | 2 | 3, score: number, skipped: boolean) => {
      const prev = stateRef.current;
      const outfit = OUTFITS.find((o) => o.id === prev.equippedOutfit) || OUTFITS[0];
      const gearBonusMult =
        1 +
        (prev.ownedGear.includes('powerbank') ? 0.1 : 0) +
        (prev.ownedGear.includes('laptop') ? 0.2 : 0) +
        outfit.payBonusPct / 100 +
        Math.min(0.35, prev.skill * 0.005);

      const basePay = Math.round(job.payMin * gearBonusMult);
      const maxBonus = Math.max(0, Math.round(job.payMax * gearBonusMult) - basePay);
      const bonusFraction = skipped ? 0.1 : stars === 3 ? 1 : stars === 2 ? 0.6 : stars === 1 ? 0.25 : 0;
      const bonusPay = Math.round(maxBonus * bonusFraction);
      const totalPay = basePay + bonusPay;

      const extraSkill = prev.ownedGear.includes('laptop') ? 1 : 0;
      const skillGained = job.skillGain + extraSkill + (stars === 3 ? 1 : 0);
      const xpGained = Math.round(job.xpGain * (skipped ? 0.65 : 0.75 + stars * 0.25));

      const coldExtraEnergy = prev.hasCold ? 5 : 0;
      const caughtCold =
        prev.weather === 'rainy' &&
        !prev.ownedGear.includes('umbrella') &&
        !prev.hasCold &&
        Math.random() < 0.28;

      const progressed = advanceTime(prev, job.hours * 60);
      const newTotalStars =
        prev.totalStars + (stars > (prev.jobStars[job.id] || 0) ? stars - (prev.jobStars[job.id] || 0) : 0);
      const newJobStars = {
        ...prev.jobStars,
        [job.id]: Math.max(prev.jobStars[job.id] || 0, stars),
      };

      let nextLevel = prev.level;
      let nextXp = prev.xp + xpGained;
      let leveledUpTo: number | undefined;
      let levelBonusTaka = 0;
      let levelBonusEnergy = 0;
      while (
        nextXp >= xpNeededForLevel(nextLevel) &&
        (newTotalStars >= starsNeededForLevel(nextLevel) || nextLevel < 3)
      ) {
        nextXp -= xpNeededForLevel(nextLevel);
        nextLevel += 1;
        leveledUpTo = nextLevel;
        const r = getLevelUpReward(nextLevel);
        levelBonusTaka += r.taka;
        levelBonusEnergy += r.energy;
        if (nextLevel === 15 || nextLevel === 40 || nextLevel === 65) {
          const tier = getBadgeTierForLevel(nextLevel);
          levelBonusTaka += BADGE_META[tier].bonusTaka;
          levelBonusEnergy += BADGE_META[tier].bonusEnergy;
        }
      }

      const nextState: GameState = {
        ...progressed,
        money: progressed.money + totalPay + levelBonusTaka,
        totalEarned: prev.totalEarned + totalPay + levelBonusTaka,
        totalJobsDone: prev.totalJobsDone + 1,
        bestScore: Math.max(prev.bestScore, score),
        weeklyPoints: prev.weeklyPoints + Math.max(10, score * 2 + stars * 30),
        threeStarGames: prev.threeStarGames + (stars === 3 ? 1 : 0),
        bossReachedDay: prev.bossReachedDay || (nextLevel >= 30 ? progressed.day : undefined),
        xp: nextXp,
        level: nextLevel,
        totalStars: newTotalStars,
        jobStars: newJobStars,
        skill: clamp(prev.skill + skillGained, 0, 100),
        energy: clamp(prev.energy - job.energyCost - coldExtraEnergy + levelBonusEnergy),
        hunger: clamp(prev.hunger - job.hungerCost),
        mood: clamp(prev.mood + (stars === 3 ? 6 : stars === 0 ? -4 : 1)),
        hasCold: prev.hasCold || caughtCold,
        daily: {
          ...progressed.daily,
          worked: true,
          threeStar: progressed.daily.threeStar || stars === 3,
        },
        logs: appendLog(
          progressed,
          `${job.title} করে আয় হয়েছে ${formatTaka(totalPay)}${stars > 0 ? ` (${toBn(stars)}★)` : ''}${levelBonusTaka > 0 ? ` · লেভেল আপ বোনাস +${formatTaka(levelBonusTaka)}` : ''}।`,
          'money',
          `${job.icon} ${job.title}`,
          totalPay + levelBonusTaka
        ),
        unreadLogs: leveledUpTo ? progressed.unreadLogs + 1 : progressed.unreadLogs,
      };

      const resultObj: ActiveShiftResult = {
        job,
        stars,
        score,
        basePay,
        bonusPay,
        totalPay,
        xpGained,
        skillGained,
        leveledUpTo,
        skipped,
        coldCaught: caughtCold,
      };

      stateRef.current = nextState;
      setState(nextState);
      setShiftResult(resultObj);
      if (leveledUpTo) sfx.levelUp();
      else if (stars >= 2) sfx.win();
      else sfx.coin();
    },
    [advanceTime, appendLog]
  );

  // Market Buy (Food, Fun, Gear, Courses)
  const handleBuyItem = (item: MarketItem) => {
    if (state.money < item.price) {
      sfx.bad();
      showToast('টাকা কম আছে!');
      return;
    }
    if (item.category === 'gear') sfx.win();
    else if (item.category === 'course') sfx.levelUp();
    else sfx.eat();

    setState((prev) => {
      if (item.category === 'gear') {
        if (prev.ownedGear.includes(item.id)) return prev;
        return {
          ...prev,
          money: prev.money - item.price,
          ownedGear: [...prev.ownedGear, item.id],
          mood: clamp(prev.mood + 10),
          logs: appendLog(prev, `${item.name} কিনেছেন! ${item.gearBonusText || ''}`, 'good'),
        };
      }
      const progressed = item.minutes ? advanceTime(prev, item.minutes) : prev;
      let nextXp = progressed.xp + (item.xp || 0);
      let nextLevel = progressed.level;
      while (
        nextXp >= xpNeededForLevel(nextLevel) &&
        (progressed.totalStars >= starsNeededForLevel(nextLevel) || nextLevel < 3)
      ) {
        nextXp -= xpNeededForLevel(nextLevel);
        nextLevel += 1;
      }
      const verb =
        item.category === 'fun'
          ? 'উপভোগ করেছেন'
          : item.category === 'course'
            ? 'সম্পন্ন করেছেন'
            : 'খেয়েছেন';
      return {
        ...progressed,
        money: progressed.money - item.price,
        hunger: clamp(progressed.hunger + (item.hunger || 0)),
        energy: clamp(progressed.energy + (item.energy || 0)),
        health: clamp(progressed.health + (item.health || 0)),
        mood: clamp(progressed.mood + (item.mood || 0)),
        skill: clamp(progressed.skill + (item.skill || 0), 0, 100),
        xp: nextXp,
        level: nextLevel,
        logs: appendLog(progressed, `${item.name} ${verb} (${formatTaka(item.price)})।`, 'good'),
      };
    });
    showToast(`${item.icon} ${item.name} নেওয়া হয়েছে!`);
  };

  // Home Rest & Sleep
  const handleRestNap = () => {
    sfx.sleep();
    setState((prev) => {
      const progressed = advanceTime(prev, 120);
      return {
        ...progressed,
        energy: clamp(prev.energy + 25),
        mood: clamp(prev.mood + 8),
        hunger: clamp(prev.hunger - 5),
        logs: appendLog(progressed, '২ ঘণ্টা হালকা বিশ্রাম নিয়েছেন। এনার্জি +২৫!', 'info'),
      };
    });
    showToast('😴 ২ ঘণ্টা বিশ্রাম সম্পন্ন!');
  };

  const handleSleepFull = () => {
    sfx.sleep();
    setState((prev) => {
      const home = HOMES.find((h) => h.id === prev.homeId) || HOMES[0];
      // Advance to next morning 7:30 AM
      const minToNextMorning = (1440 - prev.minuteOfDay) + 7 * 60 + 30;
      const progressed = advanceTime(prev, minToNextMorning);
      return {
        ...progressed,
        energy: clamp(prev.energy + home.sleepEnergy),
        health: clamp(prev.health + home.sleepHealth - (prev.hunger < 15 ? 8 : 0)),
        mood: clamp(prev.mood + home.sleepMood),
        hunger: clamp(prev.hunger - 14),
        daily: { ...progressed.daily, rested: true },
        logs: appendLog(progressed, `শুভ সকাল! ${home.name}-এ দারুণ ঘুম হয়েছে।`, 'good'),
      };
    });
    showToast('🌅 শুভ সকাল! নতুন দিন শুরু!');
  };

  const handleUpgradeHome = (home: HomeDef) => {
    if (state.money < home.buyCost) {
      sfx.bad();
      showToast('টাকা কম আছে!');
      return;
    }
    sfx.levelUp();
    setState((prev) => ({
      ...prev,
      money: prev.money - home.buyCost,
      homeId: home.id,
      mood: clamp(prev.mood + 25),
      lastRentDay: prev.day,
      logs: appendLog(prev, `অভিনন্দন! নতুন বাসা "${home.name}" নিয়েছেন!`, 'good'),
    }));
    showToast(`🏠 ${home.name}-এ উঠে গেছেন!`);
  };

  // Medical Buy
  const handleBuyMedical = (item: MedicalItem) => {
    if (state.money < item.price) {
      sfx.bad();
      showToast('টাকা কম আছে!');
      return;
    }
    sfx.heal();
    setState((prev) => {
      const progressed = advanceTime(prev, Math.round(item.hours * 60));
      return {
        ...progressed,
        money: progressed.money - item.price,
        health: clamp(prev.health + item.health),
        energy: clamp(prev.energy + item.energy),
        mood: clamp(prev.mood + item.mood),
        hasCold: item.curesCold ? false : prev.hasCold,
        logs: appendLog(
          progressed,
          `${item.name} নিয়েছেন — স্বাস্থ্য +${toBn(item.health)}।`,
          'good'
        ),
      };
    });
    showToast(`${item.icon} অনেকটা সুস্থ লাগছে!`);
  };

  // Business Management Handlers
  const handleBuyBusiness = (biz: BusinessDef) => {
    if (state.district !== biz.districtHint) {
      setSelectedMapDistrict(biz.districtHint);
      setActiveTab('travel');
      return;
    }
    if (state.money < biz.baseCost) {
      sfx.bad();
      showToast('টাকা কম আছে!');
      return;
    }
    sfx.levelUp();
    setState((prev) => ({
      ...prev,
      money: prev.money - biz.baseCost,
      businesses: { ...prev.businesses, [biz.id]: 1 },
      ownedBizData: {
        ...prev.ownedBizData,
        [biz.id]: {
          cashbox: 0,
          stockDays: 7,
          managerHired: false,
          boostedDay: -1,
        },
      },
      mood: clamp(prev.mood + 20),
      logs: appendLog(prev, `অভিনন্দন! নতুন "${biz.name}" কিনেছেন!`, 'money'),
    }));
    setBizSubTab('owned');
    showToast(`${biz.icon} ${biz.name} এখন আপনার!`);
  };

  const handleCollectBizCashbox = (bizId: string) => {
    const cur = state.ownedBizData[bizId];
    if (!cur || cur.cashbox <= 0) return;
    const amt = cur.cashbox;
    sfx.coin();
    setState((prev) => ({
      ...prev,
      money: prev.money + amt,
      totalEarned: prev.totalEarned + amt,
      totalBizWithdrawn: prev.totalBizWithdrawn + amt,
      ownedBizData: {
        ...prev.ownedBizData,
        [bizId]: { ...prev.ownedBizData[bizId], cashbox: 0 },
      },
      logs: appendLog(prev, `ক্যাশবাক্স থেকে ${formatTaka(amt)} তুলেছেন!`, 'money'),
    }));
    showToast(`+${formatTaka(amt)} ক্যাশবাক্স থেকে তোলা হলো!`);
  };

  const handleCollectAllBizCashboxes = () => {
    const boxTotal = Object.values(state.ownedBizData).reduce((s, d) => s + (d?.cashbox || 0), 0);
    const total = boxTotal + state.pendingBusinessIncome;
    if (total <= 0) return;
    sfx.coin();
    setState((prev) => {
      const cleared: Record<string, OwnedBusinessState> = {};
      for (const [k, v] of Object.entries(prev.ownedBizData)) {
        cleared[k] = { ...v, cashbox: 0 };
      }
      return {
        ...prev,
        money: prev.money + total,
        totalEarned: prev.totalEarned + total,
        totalBizWithdrawn: prev.totalBizWithdrawn + total,
        pendingBusinessIncome: 0,
        ownedBizData: cleared,
        logs: appendLog(prev, `সব ব্যবসার ক্যাশবাক্স থেকে ${formatTaka(total)} তুলেছেন!`, 'money'),
      };
    });
    showToast(`+${formatTaka(total)} সংগ্রহ হয়েছে!`);
  };

  const handleRestockBusiness = (biz: BusinessDef) => {
    const cur = state.ownedBizData[biz.id];
    const fillDays = Math.max(0, 7 - (cur?.stockDays || 0));
    const cost = fillDays * biz.stockCostPerDay;
    if (fillDays === 0) return;
    if (state.money < cost) {
      sfx.bad();
      showToast('মাল তোলার মতো টাকা নেই!');
      return;
    }
    sfx.good();
    setState((prev) => ({
      ...prev,
      money: prev.money - cost,
      ownedBizData: {
        ...prev.ownedBizData,
        [biz.id]: { ...(prev.ownedBizData[biz.id] || { cashbox: 0, managerHired: false, boostedDay: -1 }), stockDays: 7 },
      },
      logs: appendLog(prev, `${biz.name}-এ ৭ দিনের মাল তুলেছেন (${formatTaka(cost)})।`, 'info'),
    }));
    showToast(`📦 ${biz.name}-এর স্টক ৭ দিন পূর্ণ!`);
  };

  const handleToggleManager = (biz: BusinessDef) => {
    const cur = state.ownedBizData[biz.id] || { cashbox: 0, stockDays: 5, managerHired: false, boostedDay: -1 };
    sfx.tap();
    const hiring = !cur.managerHired;
    setState((prev) => ({
      ...prev,
      ownedBizData: {
        ...prev.ownedBizData,
        [biz.id]: { ...cur, managerHired: hiring },
      },
      logs: appendLog(
        prev,
        `${biz.name}-এ ম্যানেজার ${hiring ? 'নিয়োগ দিয়েছেন (বেতন ৮%)' : 'বিদায় দিয়েছেন'}।`,
        'info'
      ),
    }));
    showToast(hiring ? '🧑‍💼 ম্যানেজার নিয়োগ সম্পন্ন!' : 'ম্যানেজার বিদায় দেওয়া হয়েছে');
  };

  const handleSellBusiness = (biz: BusinessDef) => {
    const cur = state.ownedBizData[biz.id];
    const refund = Math.round(biz.baseCost * 0.7) + (cur?.cashbox || 0);
    sfx.coin();
    setState((prev) => {
      const nextBiz = { ...prev.businesses };
      delete nextBiz[biz.id];
      const nextData = { ...prev.ownedBizData };
      delete nextData[biz.id];
      return {
        ...prev,
        money: prev.money + refund,
        businesses: nextBiz,
        ownedBizData: nextData,
        logs: appendLog(prev, `${biz.name} বিক্রি করেছেন (${formatTaka(refund)})।`, 'warn'),
      };
    });
    showToast(`${biz.icon} বিক্রি সম্পন্ন: +${formatTaka(refund)}`);
  };

  const handleUpgradeOffice = (office: OfficeDef) => {
    if (state.money < office.cost) {
      sfx.bad();
      showToast('অফিস আপগ্রেডের টাকা নেই!');
      return;
    }
    sfx.levelUp();
    setState((prev) => ({
      ...prev,
      money: prev.money - office.cost,
      officeId: office.id,
      mood: clamp(prev.mood + 22),
      logs: appendLog(prev, `নতুন হেডঅফিস "${office.name}" চালু করেছেন (+${toBn(office.incomeBonusPct)}% আয়)!`, 'good'),
    }));
    showToast(`🏢 ${office.name} চালু হয়েছে!`);
  };

  const handleGoToDistrict = (districtId: DistrictId) => {
    sfx.tap();
    setSelectedMapDistrict(districtId);
    setActiveTab('travel');
  };

  // Outfits & Vehicles
  const handleBuyOrEquipOutfit = (outfit: OutfitDef) => {
    if (state.ownedOutfits.includes(outfit.id)) {
      sfx.tap();
      setState((prev) => ({ ...prev, equippedOutfit: outfit.id }));
      showToast(`${outfit.icon} ${outfit.name} পরেছেন!`);
      return;
    }
    if (state.money < outfit.price) {
      sfx.bad();
      showToast('টাকা কম আছে!');
      return;
    }
    sfx.win();
    setState((prev) => ({
      ...prev,
      money: prev.money - outfit.price,
      ownedOutfits: [...prev.ownedOutfits, outfit.id],
      equippedOutfit: outfit.id,
      mood: clamp(prev.mood + outfit.moodBonus),
      logs: appendLog(prev, `নতুন পোশাক "${outfit.name}" কিনে পরেছেন!`, 'good'),
    }));
    showToast(`${outfit.icon} ${outfit.name} কেনা হয়েছে!`);
  };

  const handleBuyOrEquipVehicle = (v: VehicleDef) => {
    if (state.ownedVehicles.includes(v.id)) {
      sfx.tap();
      setState((prev) => ({ ...prev, equippedVehicle: v.id }));
      showToast(`${v.icon} ${v.name} চালু!`);
      return;
    }
    if (state.money < v.price) {
      sfx.bad();
      showToast('টাকা কম আছে!');
      return;
    }
    sfx.levelUp();
    setState((prev) => ({
      ...prev,
      money: prev.money - v.price,
      ownedVehicles: [...prev.ownedVehicles, v.id],
      equippedVehicle: v.id,
      mood: clamp(prev.mood + 18),
      logs: appendLog(prev, `অভিনন্দন! নতুন "${v.name}" কিনেছেন!`, 'good'),
    }));
    showToast(`${v.icon} ${v.name} কেনা সম্পন্ন!`);
  };

  // Motijheel Bank handlers
  const handleBankDeposit = (amount: number) => {
    if (state.money < amount) {
      sfx.bad();
      showToast('হাতে যথেষ্ট টাকা নেই!');
      return;
    }
    sfx.coin();
    setState((prev) => ({
      ...prev,
      money: prev.money - amount,
      bankBalance: prev.bankBalance + amount,
      logs: appendLog(prev, `মতিঝিল ব্যাংকে ${formatTaka(amount)} জমা রেখেছেন।`, 'good'),
    }));
    showToast(`🏛️ ${formatTaka(amount)} ব্যাংকে জমা!`);
  };

  const handleBankWithdraw = (amount: number) => {
    const take = Math.min(amount, state.bankBalance);
    if (take <= 0) return;
    sfx.coin();
    setState((prev) => ({
      ...prev,
      money: prev.money + take,
      bankBalance: prev.bankBalance - take,
      logs: appendLog(prev, `ব্যাংক থেকে ${formatTaka(take)} তুলেছেন।`, 'money'),
    }));
    showToast(`+${formatTaka(take)} হাতে এসেছে!`);
  };

  const handleBankLoan = (amount: number) => {
    if (state.bankLoan > 0 || amount <= 0) return;
    const repay = Math.round(amount * 1.05);
    sfx.coin();
    setState((prev) => ({
      ...prev,
      money: prev.money + amount,
      bankLoan: repay,
      logs: appendLog(
        prev,
        `ব্যাংক থেকে ${formatTaka(amount)} ঋণ নিয়েছেন (শোধযোগ্য ${formatTaka(repay)})।`,
        'warn',
        '🏛️ ব্যাংক ঋণ',
        amount
      ),
    }));
    showToast(`🏛️ ${formatTaka(amount)} ঋণ পেয়েছেন!`);
  };

  const handleBankRepay = () => {
    if (state.bankLoan <= 0 || state.money < state.bankLoan) {
      sfx.bad();
      showToast('ঋণ শোধ করার মতো টাকা নেই!');
      return;
    }
    sfx.win();
    const due = state.bankLoan;
    setState((prev) => ({
      ...prev,
      money: prev.money - due,
      bankLoan: 0,
      mood: clamp(prev.mood + 12),
      logs: appendLog(prev, `ব্যাংকের ঋণ ${formatTaka(due)} পুরোপুরি শোধ!`, 'good'),
    }));
    showToast('✅ ঋণ পুরো শোধ হয়েছে!');
  };

  // Random Event choice handler
  const handleEventChoice = (choice: RandomEventChoice) => {
    if (choice.tone === 'warn') sfx.bad();
    else if (choice.tone === 'money') sfx.coin();
    else sfx.good();

    const evTitle = activeEvent?.title || 'রাস্তার ঘটনা';
    setActiveEvent(null);
    setState((prev) => ({
      ...prev,
      money: Math.max(0, prev.money + (choice.moneyDelta || 0)),
      energy: clamp(prev.energy + (choice.energyDelta || 0)),
      hunger: clamp(prev.hunger + (choice.hungerDelta || 0)),
      health: clamp(prev.health + (choice.healthDelta || 0)),
      mood: clamp(prev.mood + (choice.moodDelta || 0)),
      skill: clamp(prev.skill + (choice.skillDelta || 0), 0, 100),
      xp: prev.xp + (choice.xpDelta || 0),
      eventsSeen: prev.eventsSeen + 1,
      logs: appendLog(prev, `${evTitle}: ${choice.resultText}`, choice.tone),
    }));
    showToast(choice.resultText);
  };

  const handleWaitUntilOpen = (targetHour: number) => {
    const curHour = Math.floor(state.minuteOfDay / 60);
    let diffHours = targetHour - curHour;
    if (diffHours <= 0) diffHours += 24;
    sfx.tap();
    setState((prev) => {
      const progressed = advanceTime(prev, diffHours * 60 - (prev.minuteOfDay % 60));
      return {
        ...progressed,
        hunger: clamp(prev.hunger - Math.min(10, diffHours * 2)),
      };
    });
    showToast(`🕒 ${toBn(diffHours)} ঘণ্টা এগিয়ে দেওয়া হলো`);
  };

  const handleClaimDaily = () => {
    sfx.win();
    setState((prev) => ({
      ...prev,
      money: prev.money + 250,
      totalEarned: prev.totalEarned + 250,
      xp: prev.xp + 25,
      daily: { ...prev.daily, claimedBonus: true },
      logs: appendLog(prev, 'দৈনিক সব কাজ শেষ! বোনাস ৳২৫০ পেয়েছেন!', 'money'),
    }));
    showToast('🎁 দৈনিক বোনাস +৳২৫০!');
  };

  const handleOpenLogs = () => {
    sfx.tap();
    setShowLogs(true);
    setState((prev) => ({ ...prev, unreadLogs: 0 }));
  };

  const handleResetGame = () => {
    localStorage.removeItem(SAVE_KEY);
    setState(createInitialState());
    setActiveTab('travel');
    setSelectedMapDistrict(null);
    setArrivalBanner(null);
    setActiveBoostBiz(null);
    showToast('নতুন গেম শুরু হয়েছে!');
  };

  // Splash Screen
  if (!started) {
    return (
      <div className="h-[100dvh] w-full bg-kamla-dots flex items-center justify-center sm:p-4">
        <div className="w-full max-w-[440px] h-full sm:h-[94dvh] sm:max-h-[860px] sm:rounded-[28px] overflow-hidden sm:border-[3px] sm:border-[#FFD43B]/35 sm:shadow-[0_24px_80px_rgba(0,0,0,0.65)]">
          <SplashScreen
            hasSavedGame={initialRef.current.hasSaved}
            savedMoney={state.money}
            savedDay={state.day}
            savedLevel={state.level}
            onStart={handleStart}
          />
        </div>
      </div>
    );
  }

  const rank = getRankForLevel(state.level);
  const district = DISTRICT_MAP[state.district];
  const xpNeed = xpNeededForLevel(state.level);
  const starNeed = starsNeededForLevel(state.level);
  const timePeriod = getHourPeriod(Math.floor(state.minuteOfDay / 60));

  const meters: {
    label: string;
    icon: string;
    val: number;
    stripe: string;
  }[] = [
    { label: 'পেট ভরা', icon: '🍛', val: state.hunger, stripe: 'stat-stripe-orange' },
    { label: 'এনার্জি', icon: '⚡', val: state.energy, stripe: 'stat-stripe-yellow' },
    { label: 'স্বাস্থ্য', icon: '❤️', val: state.health, stripe: 'stat-stripe-red' },
    { label: 'মন', icon: '😊', val: state.mood, stripe: 'stat-stripe-blue' },
    { label: 'দক্ষতা', icon: '🎓', val: state.skill, stripe: 'stat-stripe-green' },
  ];

  return (
    <div className="h-[100dvh] w-full bg-kamla-dots flex items-center justify-center sm:p-3">
      {/* Main Portrait Game Container */}
      <div className="relative w-full max-w-[440px] h-full sm:h-[95dvh] sm:max-h-[880px] sm:rounded-[28px] overflow-hidden sm:border-[3px] sm:border-[#FFD43B]/40 sm:shadow-[0_24px_80px_rgba(0,0,0,0.7)] flex flex-col bg-[#F5F1E6]">
        {/* ================= TOP HUD (Matching Screenshots 1 & 2) ================= */}
        <header className="bg-[#1E1B3A] text-white px-2.5 pt-2.5 pb-2 space-y-2 shrink-0">
          {/* Row 1: Avatar + Name/Rank + Chat + Mute + Money Pill */}
          <div className="flex items-center justify-between gap-1.5">
            <button
              type="button"
              onClick={() => setActiveTab('more')}
              className="flex items-center gap-2 min-w-0 text-left cursor-pointer focus-visible:outline-none"
            >
              <div className="w-11 h-11 rounded-full border-[2.5px] border-[#EC1D7B] ring-2 ring-white/80 overflow-hidden shrink-0 bg-sky-100">
                <PlayerAvatarSvg />
              </div>
              <div className="min-w-0 leading-tight">
                <p className="font-display font-extrabold text-[15px] text-white truncate">
                  {state.playerName}
                </p>
                <p className="text-[11px] font-bold text-[#FFD43B] whitespace-nowrap">
                  {rank.title} · ধাপ {toBn(rank.step)}/৭
                </p>
              </div>
            </button>

            <div className="flex items-center gap-1.5 shrink-0">
              {/* Event Log Chat Bubble */}
              <button
                type="button"
                onClick={() => {
                  sfx.tap();
                  setShowChat(true);
                }}
                aria-label="চ্যাট ও আড্ডাখানা"
                className="relative w-9 h-9 rounded-full bg-[#2B264F] border-2 border-[#EC1D7B] flex items-center justify-center cursor-pointer active:scale-95 transition-transform"
              >
                <MessageCircle className="w-4 h-4 text-[#FFD43B]" />
                {state.unreadLogs > 0 && (
                  <span className="w-3 h-3 rounded-full bg-rose-500 border-2 border-[#1E1B3A] absolute -top-0.5 -right-0.5" />
                )}
              </button>

              {/* Mute Button */}
              <button
                type="button"
                onClick={handleToggleMute}
                aria-label={state.muted ? 'শব্দ চালু করুন' : 'শব্দ বন্ধ করুন'}
                className="w-9 h-9 rounded-full bg-[#2B264F] border-2 border-slate-400/70 flex items-center justify-center cursor-pointer active:scale-95 transition-transform"
              >
                {state.muted ? (
                  <VolumeX className="w-4 h-4 text-[#EC1D7B]" />
                ) : (
                  <Volume2 className="w-4 h-4 text-emerald-400" />
                )}
              </button>

              {/* Money Capsule */}
              <div className="px-3 py-1 rounded-full bg-gradient-to-b from-[#FFE066] to-[#F5B700] border-[2.5px] border-[#16A34A] shadow-[0_2px_0_#0D5E2B] text-[#1E1B3A] font-display font-extrabold text-[17px] leading-none tabular-nums whitespace-nowrap">
                {formatTaka(state.money)}
              </div>
            </div>
          </div>

          {/* Row 2: Level Pill + Day + Time + Bonus Ticket */}
          <div className="flex items-center justify-between gap-1.5 text-[11px] font-bold">
            <button
              type="button"
              onClick={() => {
                sfx.tap();
                setShowLevelModal(true);
              }}
              className="flex items-center gap-1.5 bg-[#2B264F] border border-indigo-400/50 rounded-full pr-2 pl-0.5 py-0.5 cursor-pointer"
            >
              <span className="px-2 py-0.5 rounded-full bg-white text-[#1E1B3A] text-[10.5px] font-extrabold whitespace-nowrap">
                লেভেল {toBn(state.level)}
              </span>
              <div className="w-10 h-2 rounded-full bg-[#15122B] overflow-hidden">
                <div
                  className="h-full bg-[#FFD43B] transition-[width] duration-200"
                  style={{ width: `${Math.min(100, (state.xp / xpNeed) * 100)}%` }}
                />
              </div>
            </button>

            <div className="flex items-center gap-1 px-2 py-1 rounded-full bg-[#2B264F] border border-indigo-400/40 whitespace-nowrap tabular-nums">
              <Calendar className="w-3 h-3 text-rose-400" />
              দিন {toBn(state.day)}
            </div>

            <div className="flex items-center gap-1 px-2 py-1 rounded-full bg-[#2B264F] border border-indigo-400/40 whitespace-nowrap tabular-nums">
              <span>{timePeriod.isNight ? '🌙' : '☀️'}</span>
              {formatTimeBn(state.minuteOfDay)}
            </div>

            <div className="flex items-center gap-1 px-1.5 py-1 rounded-full bg-[#2B264F] border border-sky-400/40 text-[10px] whitespace-nowrap">
              <span>{state.weather === 'rainy' ? '🌧️' : state.weather === 'cloudy' ? '☁️' : '☀️'}</span>
              <span className="hidden xs:inline">
                {state.weather === 'rainy' ? 'বৃষ্টি' : state.weather === 'cloudy' ? 'মেঘ' : 'রোদ'}
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                sfx.tap();
                setBizSubTab('bank');
                setActiveTab('business');
              }}
              title="মতিঝিল ব্যাংক"
              className="px-2 py-1 rounded-full bg-[#EC1D7B] hover:bg-pink-600 border border-white/80 flex items-center gap-1 shrink-0 cursor-pointer text-[10px] font-extrabold text-white whitespace-nowrap"
            >
              <Landmark className="w-3 h-3 text-[#FFD43B]" />
              ব্যাংক
            </button>
          </div>

          {/* Row 3: 5 Core Stat Bars */}
          <div className="grid grid-cols-5 gap-1.5">
            {meters.map((m) => (
              <div key={m.label} className="flex flex-col">
                <div className="flex items-center justify-between text-[11px] font-extrabold leading-none mb-0.5 tabular-nums">
                  <span className="text-[11px]">{m.icon}</span>
                  <span className={m.val < 25 ? 'text-rose-400' : 'text-white'}>
                    {toBn(m.val)}
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-[#15122B] border border-white/40 overflow-hidden p-[1px]">
                  <div
                    className={`h-full rounded-full ${m.stripe} transition-[width] duration-300`}
                    style={{ width: `${Math.max(4, m.val)}%` }}
                  />
                </div>
                <span className="text-[9.5px] font-semibold text-indigo-100/90 leading-tight mt-0.5 whitespace-nowrap">
                  {m.label}
                </span>
              </div>
            ))}
          </div>

          {/* Row 4: Next Level Goal Strip */}
          <div className="bg-[#342B61] border border-indigo-300/45 rounded-xl px-2.5 py-1 flex items-center justify-between gap-2 text-[11px] font-bold tabular-nums">
            <span className="flex items-center gap-1 text-[#FFD43B] whitespace-nowrap">
              <Target className="w-3.5 h-3.5 text-rose-400" />
              লেভেল {toBn(state.level + 1)}:
            </span>
            <span className="text-white whitespace-nowrap">
              ✨ অভিজ্ঞতা {toBn(state.xp)}/{toBn(xpNeed)}
            </span>
            <span className="text-amber-300 whitespace-nowrap">
              ⭐ মোট তারা {toBn(state.totalStars)}/{toBn(starNeed)}
            </span>
          </div>
        </header>

        {/* ================= ANIMATED DHAKA STREET SCENE ================= */}
        <CityScene
          district={district}
          minuteOfDay={state.minuteOfDay}
          weather={state.weather}
          hasUmbrella={state.ownedGear.includes('umbrella')}
          outfitId={state.equippedOutfit}
          vehicleId={state.equippedVehicle}
          dialogueIndex={dialogueIndex}
          onNextDialogue={() => {
            sfx.dialogue();
            setDialogueIndex((i) => i + 1);
          }}
        />

        {/* ================= ACTIVE TAB CONTENT ================= */}
        <main className="relative flex-1 min-h-0 overflow-hidden bg-[#F4F0E3]">
          {activeTab === 'travel' ? (
            <DhakaMap
              currentDistrict={state.district}
              selectedDistrict={selectedMapDistrict}
              money={state.money}
              energy={state.energy}
              minuteOfDay={state.minuteOfDay}
              weather={state.weather}
              hasCycle={state.ownedGear.includes('cycle') || state.ownedVehicles.includes('cycle')}
              equippedVehicleId={state.equippedVehicle}
              jobStars={state.jobStars}
              donationsByDistrict={state.donationsByDistrict}
              onSelectDistrict={(id) => {
                sfx.tap();
                setSelectedMapDistrict(id);
              }}
              onTravel={handleTravel}
            />
          ) : (
            <div className="h-full overflow-y-auto kamla-scroll">
              {activeTab === 'jobs' && (
                <JobsTab
                  state={state}
                  onPlayJob={(job) => {
                    sfx.tap();
                    setActiveJob(job);
                  }}
                  onSkipJob={(job) => applyJobOutcome(job, 1, 20, true)}
                  onWaitUntilOpen={handleWaitUntilOpen}
                  onClaimDaily={handleClaimDaily}
                  onOpenMarketGear={() => {
                    sfx.tap();
                    setMarketSubTab('gear');
                    setActiveTab('market');
                  }}
                  onGoToTravel={() => {
                    sfx.tap();
                    setActiveTab('travel');
                  }}
                />
              )}
              {activeTab === 'market' && (
                <MarketTab
                  state={state}
                  initialSubTab={marketSubTab}
                  onBuyItem={handleBuyItem}
                  onBuyOrEquipOutfit={handleBuyOrEquipOutfit}
                  onBuyOrEquipVehicle={handleBuyOrEquipVehicle}
                  onGoToHome={() => {
                    sfx.tap();
                    setActiveTab('home');
                  }}
                />
              )}
              {activeTab === 'home' && (
                <HomeTab
                  state={state}
                  onRestNap={handleRestNap}
                  onSleepFull={handleSleepFull}
                  onUpgradeHome={handleUpgradeHome}
                />
              )}
              {activeTab === 'medical' && (
                <MedicalTab state={state} onBuyMedical={handleBuyMedical} />
              )}
              {activeTab === 'business' && (
                <BusinessTab
                  state={state}
                  initialSubTab={bizSubTab}
                  onBuyBusiness={handleBuyBusiness}
                  onCollectBizCashbox={handleCollectBizCashbox}
                  onCollectAllBizCashboxes={handleCollectAllBizCashboxes}
                  onRestockBusiness={handleRestockBusiness}
                  onToggleManager={handleToggleManager}
                  onPlayBizBoost={(biz) => {
                    sfx.tap();
                    setActiveBoostBiz(biz);
                  }}
                  onSellBusiness={handleSellBusiness}
                  onUpgradeOffice={handleUpgradeOffice}
                  onGoToDistrict={handleGoToDistrict}
                  onBankDeposit={handleBankDeposit}
                  onBankWithdraw={handleBankWithdraw}
                  onBankLoan={handleBankLoan}
                  onBankRepay={handleBankRepay}
                  onOpenTender={() => {
                    sfx.tap();
                    setShowTender(true);
                  }}
                  onOpenDistrictKing={() => {
                    sfx.tap();
                    setShowDistrictKing(true);
                  }}
                />
              )}
              {activeTab === 'more' && (
                <MoreTab
                  state={state}
                  userEmail={user?.email || null}
                  pwaInstallable={pwa.isInstallable}
                  pwaInstalled={pwa.isInstalled}
                  pwaIsIOS={pwa.isIOS}
                  onInstallPWA={() => {
                    pwa.install().then((ok) => {
                      if (ok) showToast('হোম স্ক্রিনে যোগ করা হয়েছে! 🎉');
                    });
                  }}
                  onSignIn={handleSignIn}
                  onSignOut={handleSignOut}
                  onRename={(name) => {
                    sfx.good();
                    setState((prev) => ({ ...prev, playerName: name }));
                    showToast('নাম পরিবর্তন হয়েছে!');
                  }}
                  onUpdateAudio={handleUpdateAudio}
                  onChangeWeather={(w) => {
                    sfx.tap();
                    setState((prev) => ({ ...prev, weather: w }));
                  }}
                  onOpenLevelModal={() => {
                    sfx.tap();
                    setShowLevelModal(true);
                  }}
                  onOpenAchievements={() => {
                    sfx.tap();
                    setShowAchievements(true);
                  }}
                  onOpenDiary={handleOpenLogs}
                  onOpenHowToPlay={() => {
                    sfx.tap();
                    setShowHowToPlay(true);
                  }}
                  onOpenDonate={() => {
                    sfx.tap();
                    setDonateDistrict(state.district);
                    setShowDonate(true);
                  }}
                  onOpenChat={() => {
                    sfx.tap();
                    setShowChat(true);
                  }}
                  onOpenBank={() => {
                    sfx.tap();
                    setBizSubTab('bank');
                    setActiveTab('business');
                  }}
                  onOpenLeaderboard={(t) => {
                    sfx.tap();
                    setLeaderboardTab(t);
                  }}
                  onResetGame={handleResetGame}
                  onExitGame={() => {
                    sfx.tap();
                    setStarted(false);
                  }}
                />
              )}
            </div>
          )}

          {/* Dismissible Arrival Card Banner (matching Screenshots 7 & 8) */}
          {arrivalBanner && (
            <div className="absolute inset-x-2.5 bottom-2.5 z-30 game-card bg-white p-3 animate-pop-in shadow-[0_6px_20px_rgba(30,27,58,0.28)]">
              <button
                type="button"
                onClick={() => setArrivalBanner(null)}
                aria-label="বন্ধ করুন"
                className="w-6 h-6 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center cursor-pointer absolute top-2 right-2"
              >
                <X className="w-3.5 h-3.5 text-[#1E1B3A]" />
              </button>
              <div className="flex items-start gap-2.5 pr-6">
                <span className="text-2xl leading-none mt-0.5">
                  {DISTRICT_MAP[arrivalBanner.districtId].icon}
                </span>
                <div className="min-w-0">
                  <p className="font-display font-extrabold text-[15px] text-[#1E1B3A] leading-tight">
                    {DISTRICT_MAP[arrivalBanner.districtId].name} পৌঁছালেন!
                  </p>
                  <p className="text-[11px] text-slate-600 mt-0.5 tabular-nums">
                    {arrivalBanner.transportIcon} {arrivalBanner.transportName}-এ {toBn(arrivalBanner.minutes)} মিনিট লাগল।
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5 text-[10px] font-extrabold tabular-nums">
                    <span className="px-2 py-0.5 rounded-full bg-orange-100 border border-orange-400 text-orange-900">
                      পেট {toBn(arrivalBanner.hungerDelta)}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-amber-100 border border-amber-400 text-amber-900">
                      এনার্জি {toBn(arrivalBanner.energyDelta)}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full border ${
                        arrivalBanner.moodDelta >= 0
                          ? 'bg-emerald-100 border-emerald-500 text-emerald-900'
                          : 'bg-rose-100 border-rose-400 text-rose-800'
                      }`}
                    >
                      মন {arrivalBanner.moodDelta >= 0 ? `+${toBn(arrivalBanner.moodDelta)}` : toBn(arrivalBanner.moodDelta)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Transit Animation Banner */}
          {transitBanner && (
            <div className="absolute inset-0 z-40 bg-[#1E1B3A]/85 flex flex-col items-center justify-center gap-2 text-white animate-pop-in">
              <span className="text-6xl animate-bob">{transitBanner.icon}</span>
              <p className="font-display font-bold text-xl text-[#FFD43B]">{transitBanner.text}</p>
            </div>
          )}

          {/* Floating Toast Feedback */}
          {toast && (
            <div className="pointer-events-none fixed sm:absolute top-3 left-1/2 -translate-x-1/2 z-50 bg-[#1E1B3A] border-2 border-[#FFD43B] text-white px-4 py-1.5 rounded-full text-xs font-bold shadow-lg whitespace-nowrap animate-pop-in">
              {toast}
            </div>
          )}
        </main>

        {/* ================= BOTTOM 7-TAB NAVIGATION (Matches Screenshots 1 & 2) ================= */}
        <nav className="bg-[#1E1B3A] px-1.5 pt-1.5 pb-2 grid grid-cols-7 gap-0.5 shrink-0 border-t-2 border-indigo-400/30">
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            const showBizDot =
              item.id === 'business' &&
              (state.pendingBusinessIncome > 0 ||
                Object.values(state.ownedBizData).some((d) => (d?.cashbox || 0) > 0));
            const showMedDot = item.id === 'medical' && state.hasCold;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  sfx.tap();
                  setActiveTab(item.id);
                }}
                className={`relative flex flex-col items-center justify-center py-1.5 rounded-xl transition-all cursor-pointer ${
                  active
                    ? 'bg-gradient-to-b from-[#FFE066] to-[#F5B700] text-[#1E1B3A] border-2 border-white shadow-[0_2px_8px_rgba(255,212,59,0.4)] -translate-y-1'
                    : 'text-indigo-100/90 hover:text-white'
                }`}
              >
                {(showBizDot || showMedDot) && (
                  <span
                    className={`w-2.5 h-2.5 rounded-full border border-[#1E1B3A] absolute top-0.5 right-1 ${
                      showMedDot ? 'bg-rose-500' : 'bg-emerald-400'
                    }`}
                  />
                )}
                <span className="text-[19px] leading-none">{item.icon}</span>
                <span
                  className={`text-[10px] mt-1 leading-none whitespace-nowrap ${
                    active ? 'font-extrabold text-[#1E1B3A]' : 'font-semibold'
                  }`}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </nav>

        {/* ================= MINI-GAME MODAL (Jobs) ================= */}
        {activeJob && (
          <MiniGameModal
            job={activeJob}
            onCancel={() => setActiveJob(null)}
            onFinish={(stars, score) => {
              const job = activeJob;
              setActiveJob(null);
              applyJobOutcome(job, stars, score, false);
            }}
          />
        )}

        {/* ================= MINI-GAME MODAL (Business +50% Boost) ================= */}
        {activeBoostBiz && (
          <MiniGameModal
            job={{
              id: `boost_${activeBoostBiz.id}`,
              districtId: activeBoostBiz.districtHint,
              title: activeBoostBiz.boostGameLabel,
              miniGame: activeBoostBiz.boostGameType,
              miniGameLabel: '+৫০% সেল বুস্ট',
              payMin: 0,
              payMax: 0,
              hours: 0,
              energyCost: 0,
              hungerCost: 0,
              skillGain: 0,
              xpGain: 0,
              startHour: 0,
              endHour: 24,
              timeLabel: 'বুস্ট খেলা',
              description: activeBoostBiz.name,
              icon: activeBoostBiz.icon,
            }}
            onCancel={() => setActiveBoostBiz(null)}
            onFinish={(stars) => {
              const biz = activeBoostBiz;
              setActiveBoostBiz(null);
              if (stars >= 1) {
                sfx.win();
                setState((prev) => ({
                  ...prev,
                  ownedBizData: {
                    ...prev.ownedBizData,
                    [biz.id]: {
                      ...(prev.ownedBizData[biz.id] || {
                        cashbox: 0,
                        stockDays: 5,
                        managerHired: false,
                        boostedDay: -1,
                      }),
                      boostedDay: prev.day,
                    },
                  },
                  xp: prev.xp + 20,
                  logs: appendLog(prev, `${biz.name}-এ আজ +৫০% সেল বুস্ট চালু হয়েছে!`, 'good'),
                }));
                showToast(`🚀 ${biz.name}-এ আজ +৫০% বিক্রি বুস্ট চালু!`);
              } else {
                sfx.bad();
                showToast('আরেকবার চেষ্টা করুন!');
              }
            }}
          />
        )}

        {/* ================= SHIFT RESULT MODAL ================= */}
        {shiftResult && (
          <ShiftResultModal
            result={shiftResult}
            canChallenge={Boolean(user)}
            onSendChallenge={handleSendShiftChallenge}
            onClose={() => {
              setShiftResult(null);
              if (Math.random() < 0.28) {
                const pick = RANDOM_EVENTS[Math.floor(Math.random() * RANDOM_EVENTS.length)];
                window.setTimeout(() => setActiveEvent(pick), 280);
              }
            }}
          />
        )}

        {/* ================= RANDOM DHAKA EVENT MODAL ================= */}
        {activeEvent && (
          <RandomEventModal event={activeEvent} onChoose={handleEventChoice} />
        )}

        {/* ================= OFFLINE INDICATOR ================= */}
        {!isOnline && (
          <div className="fixed bottom-16 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-full bg-amber-600 border-2 border-[#1E1B3A] px-3 py-1 text-[11px] font-extrabold text-white shadow-lg whitespace-nowrap">
            <span className="h-2 w-2 rounded-full bg-white animate-pulse" />
            অফলাইন মোড — লোকালে খেলা চলছে
          </div>
        )}

        {/* ================= DIARY MODAL (আমার ডায়েরি) ================= */}
        {showLogs && (
          <DiaryModal logs={state.logs} onClose={() => setShowLogs(false)} />
        )}

        {/* ================= LEVEL MODAL (আমার লেভেল) ================= */}
        {showLevelModal && (
          <ProfileLevelModal state={state} onClose={() => setShowLevelModal(false)} />
        )}

        {/* ================= ACHIEVEMENTS MODAL (৩২ অর্জন) ================= */}
        {showAchievements && (
          <AchievementsModal
            state={state}
            onClaimReward={handleClaimAchievement}
            onShareAchievement={handleShareAchievement}
            onClose={() => setShowAchievements(false)}
          />
        )}

        {/* ================= HOW TO PLAY MODAL ================= */}
        {showHowToPlay && (
          <HowToPlayModal onClose={() => setShowHowToPlay(false)} />
        )}

        {/* ================= GOVERNMENT TENDER MODAL ================= */}
        {showTender && (
          <TenderModal
            state={state}
            onStartTender={handleStartTender}
            onClose={() => setShowTender(false)}
          />
        )}

        {/* ================= ACTIVE TENDER MINI-GAME ================= */}
        {activeTender && (
          <MiniGameModal
            job={{
              id: `tender_${activeTender.id}`,
              districtId: activeTender.districtId,
              title: activeTender.title,
              miniGame: activeTender.miniGame,
              miniGameLabel: 'সরকারি টেন্ডার',
              payMin: 0,
              payMax: activeTender.maxReward,
              hours: 0,
              energyCost: 0,
              hungerCost: 0,
              skillGain: 0,
              xpGain: 0,
              startHour: 0,
              endHour: 24,
              timeLabel: 'টেন্ডার চ্যালেঞ্জ',
              description: activeTender.description,
              icon: activeTender.icon,
            }}
            onCancel={() => setActiveTender(null)}
            onFinish={(stars, score) => {
              const t = activeTender;
              setActiveTender(null);
              const payout =
                stars === 3
                  ? t.maxReward
                  : stars === 2
                    ? Math.round(t.maxReward * 0.72)
                    : stars === 1
                      ? Math.round(t.entryFee * 0.9)
                      : 0;
              const won = stars >= 2;
              if (won) sfx.win();
              else sfx.bad();
              setState((prev) => ({
                ...prev,
                money: prev.money + payout,
                totalEarned: prev.totalEarned + payout,
                tendersWon: prev.tendersWon + (won ? 1 : 0),
                bestTenderScore: Math.max(prev.bestTenderScore, score),
                xp: prev.xp + (won ? 45 : 10),
                logs: appendLog(
                  prev,
                  won
                    ? `"${t.title}" টেন্ডার জিতে ${formatTaka(payout)} পেয়েছেন!`
                    : `"${t.title}" টেন্ডারে মাত্র ${toBn(stars)}★ পেলেন — ফেরত ${formatTaka(payout)}।`,
                  won ? 'money' : 'warn',
                  won ? '📜 টেন্ডার জয়!' : '📜 টেন্ডার ব্যর্থ',
                  payout
                ),
              }));
              showToast(
                won
                  ? `🏆 টেন্ডার জয়! +${formatTaka(payout)}`
                  : `টেন্ডারে ফেরত: ${formatTaka(payout)}`
              );
            }}
          />
        )}

        {/* ================= ACTIVE ADDA CHALLENGE MINI-GAME ================= */}
        {activeChallenge && activeChallenge.challengeMiniGame && (
          <MiniGameModal
            job={{
              id: `challenge_${activeChallenge.id}`,
              districtId: state.district,
              title: activeChallenge.challengeJobTitle || 'বন্ধুর চ্যালেঞ্জ',
              miniGame: activeChallenge.challengeMiniGame,
              miniGameLabel: '⚔️ চ্যালেঞ্জ',
              payMin: 0,
              payMax: 0,
              hours: 0,
              energyCost: 0,
              hungerCost: 0,
              skillGain: 0,
              xpGain: 0,
              startHour: 0,
              endHour: 24,
              timeLabel: 'চ্যালেঞ্জ',
              description: `${activeChallenge.senderName}-এর সাথে মুখোমুখি!`,
              icon: activeChallenge.challengeJobIcon || '⚔️',
            }}
            onCancel={() => setActiveChallenge(null)}
            onFinish={(stars, score) => {
              const ch = activeChallenge;
              setActiveChallenge(null);
              const target = ch.challengeScore || 0;
              const verdict =
                score > target
                  ? 'আমি জিতে গেছি! 🎉'
                  : score === target
                    ? 'একদম ড্র! 🤝'
                    : 'ভালো খেলেছেন, পরেরবার দেখব! 💪';
              if (user) {
                sendAddaMessage({
                  user,
                  senderName: state.playerName,
                  senderLevel: state.level,
                  kind: 'challenge_result',
                  text: `⚔️ চ্যালেঞ্জের ফল: ${ch.challengeJobIcon || '🎮'} "${ch.challengeJobTitle}" — আমি ${toBn(score)}, ${ch.senderName} ${toBn(target)} — ${verdict}`,
                  challengeScore: score,
                  challengeStars: stars,
                  challengeOpponentName: ch.senderName,
                }).catch(() => {});
              }
              setState((prev) => ({
                ...prev,
                xp: prev.xp + (score >= target ? 30 : 10),
                logs: appendLog(
                  prev,
                  `${ch.senderName}-এর সাথে চ্যালেঞ্জে স্কোর ${toBn(score)} বনাম ${toBn(target)}!`,
                  score >= target ? 'good' : 'info',
                  '⚔️ চ্যালেঞ্জ ফলাফল'
                ),
              }));
              sfx.win();
              setShowChat(true);
              showToast(`⚔️ চ্যালেঞ্জ শেষ: ${verdict}`);
            }}
          />
        )}

        {/* ================= DISTRICT KING MODAL ================= */}
        {showDistrictKing && (
          <DistrictKingModal
            state={state}
            currentUid={user?.uid || null}
            onDonateDistrict={(dId) => {
              setShowDistrictKing(false);
              setDonateDistrict(dId);
              setShowDonate(true);
            }}
            onClose={() => setShowDistrictKing(false)}
          />
        )}

        {/* ================= DONATE MODAL ================= */}
        {showDonate && (
          <DonateModal
            state={state}
            initialDistrict={donateDistrict}
            onDonate={handleDonate}
            onClose={() => setShowDonate(false)}
          />
        )}

        {/* ================= CHAT HUB & ADDA ROOM MODAL ================= */}
        {showChat && (
          <ChatHubModal
            user={user}
            state={state}
            onSignIn={handleSignIn}
            onAcceptChallenge={(msg) => {
              setShowChat(false);
              setActiveChallenge(msg);
            }}
            onShowToast={showToast}
            onClose={() => setShowChat(false)}
          />
        )}

        {/* ================= LEADERBOARD / WEEKLY / HOF MODAL ================= */}
        {leaderboardTab && (
          <LeaderboardModal
            state={state}
            currentUid={user?.uid || null}
            initialTab={leaderboardTab}
            onClose={() => setLeaderboardTab(null)}
          />
        )}
      </div>
    </div>
  );
}
