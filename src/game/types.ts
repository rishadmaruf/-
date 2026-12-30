export type DistrictId =
  | 'uttara'
  | 'mirpur'
  | 'gulshan'
  | 'gabtoli'
  | 'karwan'
  | 'fdc'
  | 'kamalapur'
  | 'newmarket'
  | 'tsc'
  | 'motijheel'
  | 'olddhaka'
  | 'sadarghat';

export type TabId =
  | 'jobs'
  | 'market'
  | 'travel'
  | 'home'
  | 'medical'
  | 'business'
  | 'more';

export type WeatherType = 'sunny' | 'rainy' | 'cloudy';

export type BadgeTier = 'bronze' | 'silver' | 'gold' | 'diamond';

export interface AudioSettings {
  master: boolean;
  sfx: boolean;
  ambient: boolean;
  dialogue: boolean;
}

export interface TenderContract {
  id: string;
  title: string;
  icon: string;
  entryFee: number;
  maxReward: number;
  minLevel: number;
  districtId: DistrictId;
  description: string;
  miniGame: MiniGameType;
}

export interface DonationTier {
  id: string;
  label: string;
  amount: number;
  icon: string;
  moodGain: number;
  xpGain: number;
  note: string;
}

export type MiniGameType =
  | 'thief'
  | 'tea'
  | 'math'
  | 'delivery'
  | 'timing'
  | 'scanner'
  | 'metro'
  | 'sorting'
  | 'match';

export interface District {
  id: DistrictId;
  name: string;
  tagline: string;
  icon: string;
  mapX: number; // % or SVG coordinate (viewBox 0 0 400 370)
  mapY: number;
  labelOffsetY?: number;
  accent: string;
  hasMetro: boolean;
  neighbors: DistrictId[];
  skylineStyle: 'glass' | 'metro' | 'old' | 'river' | 'market' | 'campus' | 'station' | 'studio' | 'bank';
  npcDialogues: string[];
  minLevel?: number;
}

export interface JobDef {
  id: string;
  districtId: DistrictId;
  title: string;
  miniGame: MiniGameType;
  miniGameLabel: string;
  payMin: number;
  payMax: number;
  hours: number;
  energyCost: number;
  hungerCost: number;
  moodCost?: number;
  healthCost?: number;
  skillGain: number;
  xpGain: number;
  startHour: number; // 0..23
  endHour: number;   // 0..23 (if end < start, wraps midnight)
  timeLabel: string;
  description: string;
  icon: string;
  requiredSkill?: number;
  requiresGear?: string;
  requiresGearLabel?: string;
  isOutdoor?: boolean;
  injuryRisk?: boolean;
}

export interface MarketItem {
  id: string;
  name: string;
  category: 'food' | 'fun' | 'gear' | 'course';
  price: number;
  icon: string;
  description: string;
  hunger?: number;
  energy?: number;
  health?: number;
  mood?: number;
  skill?: number;
  xp?: number;
  minutes?: number;
  gearBonusText?: string;
}

export interface HomeDef {
  id: string;
  name: string;
  rentPerWeek: number;
  buyCost: number;
  sleepEnergy: number;
  sleepHealth: number;
  sleepMood: number;
  icon: string;
  description: string;
  minLevel: number;
}

export interface MedicalItem {
  id: string;
  name: string;
  price: number;
  health: number;
  energy: number;
  mood: number;
  hours: number;
  icon: string;
  description: string;
  curesCold?: boolean;
}

export interface BusinessDef {
  id: string;
  name: string;
  icon: string;
  baseCost: number;
  dailyIncome: number;
  stockCostPerDay: number;
  stockLabel: string;
  boostGameLabel: string;
  boostGameType: MiniGameType;
  tier: 'ছোট' | 'বড়' | 'বস';
  upgradeCostMultiplier: number;
  description: string;
  districtHint: DistrictId;
}

export interface OwnedBusinessState {
  cashbox: number;
  stockDays: number; // 0..7
  managerHired: boolean;
  boostedDay: number; // equals day when +50% boost active
}

export interface OfficeDef {
  id: string;
  name: string;
  subtitle: string;
  cost: number;
  incomeBonusPct: number;
}

export interface ArrivalBanner {
  districtId: DistrictId;
  transportName: string;
  transportIcon: string;
  minutes: number;
  hungerDelta: number;
  energyDelta: number;
  moodDelta: number;
}

export interface RankStep {
  step: number;
  title: string;
  minLevel: number;
}

export interface GameLogEntry {
  id: string;
  day: number;
  timeText: string;
  title?: string;
  text: string;
  amountDelta?: number;
  tone: 'info' | 'money' | 'warn' | 'good';
}

export interface DailyQuestState {
  day: number;
  worked: boolean;
  threeStar: boolean;
  rested: boolean;
  claimedBonus: boolean;
}

export interface ActiveShiftResult {
  job: JobDef;
  stars: 0 | 1 | 2 | 3;
  score: number;
  basePay: number;
  bonusPay: number;
  totalPay: number;
  xpGained: number;
  skillGained: number;
  leveledUpTo?: number;
  skipped: boolean;
  coldCaught?: boolean;
}

export interface GameState {
  playerName: string;
  money: number;
  level: number;
  xp: number;
  totalStars: number;
  district: DistrictId;
  day: number;
  minuteOfDay: number; // 0..1439
  weather: WeatherType;
  hunger: number; // 0..100 (পেট ভরা)
  energy: number; // 0..100 (এনার্জি)
  health: number; // 0..100 (স্বাস্থ্য)
  mood: number;   // 0..100 (মন)
  skill: number;  // 0..100 (দক্ষতা)
  hasCold: boolean;
  ownedGear: string[];
  ownedOutfits: string[];
  equippedOutfit: string;
  ownedVehicles: string[];
  equippedVehicle: string;
  bankBalance: number;
  bankLoan: number;
  visitedDistricts: DistrictId[];
  eventsSeen: number;
  homeId: string;
  officeId: string;
  businesses: Record<string, number>; // businessId -> level (0 if unowned)
  ownedBizData: Record<string, OwnedBusinessState>;
  totalBizWithdrawn: number;
  pendingBusinessIncome: number;
  lastCollectedDay: number;
  jobStars: Record<string, number>; // jobId -> best stars (0..3)
  totalJobsDone: number;
  totalEarned: number;
  streak: number;
  daily: DailyQuestState;
  lastRentDay: number;
  logs: GameLogEntry[];
  unreadLogs: number;
  muted: boolean;
  audioSettings: AudioSettings;
  claimedAchievements: string[];
  donationsByDistrict: Partial<Record<DistrictId, number>>;
  totalDonated: number;
  bestScore: number;
  weeklyPoints: number;
  bestTenderScore: number;
  tendersWon: number;
  bossReachedDay?: number;
  threeStarGames: number;
  coldCuredCount: number;
  ridesTaken: number;
  foodsEaten: number;
  coursesCompleted: number;
}

export interface OutfitDef {
  id: string;
  name: string;
  icon: string;
  price: number;
  shirtColor: string;
  scarfColor: string;
  hasSunglasses?: boolean;
  moodBonus: number;
  payBonusPct: number;
  description: string;
}

export interface VehicleDef {
  id: string;
  name: string;
  icon: string;
  price: number;
  travelSpeedBonus: number; // reduces travel minutes %
  energySave: number;
  description: string;
}

export interface RandomEventChoice {
  label: string;
  sublabel: string;
  moneyDelta?: number;
  energyDelta?: number;
  hungerDelta?: number;
  healthDelta?: number;
  moodDelta?: number;
  skillDelta?: number;
  xpDelta?: number;
  resultText: string;
  tone: 'good' | 'warn' | 'money' | 'info';
}

export interface RandomEventDef {
  id: string;
  title: string;
  icon: string;
  description: string;
  choices: [RandomEventChoice, RandomEventChoice];
}

export interface AchievementDef {
  id: string;
  title: string;
  icon: string;
  description: string;
  rewardTaka: number;
  check: (s: GameState) => boolean;
}

export interface TransportOption {
  id: 'walk' | 'own_vehicle' | 'rickshaw' | 'cng' | 'bus' | 'metro' | 'bike_ride';
  name: string;
  icon: string;
  cost: number;
  minutes: number;
  energyCost: number;
  moodDelta: number;
  note: string;
  metroOnly?: boolean;
  trafficRisk?: boolean;
  rainSurge?: boolean;
  isCheapest?: boolean;
  isFastest?: boolean;
}
