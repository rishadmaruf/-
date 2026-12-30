import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  type User,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDocFromServer,
  serverTimestamp,
  setDoc,
  addDoc,
  updateDoc,
  collection,
  query,
  where,
  orderBy,
  limit,
  getDocs,
  onSnapshot,
  Timestamp,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import type { BadgeTier, DistrictId, MiniGameType } from './game/types';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Startup connection check (only in browser)
let testedConnection = false;
export async function testConnection() {
  if (typeof window === 'undefined' || testedConnection) return;
  testedConnection = true;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

export function subscribeAuth(cb: (user: User | null) => void) {
  return onAuthStateChanged(auth, cb);
}

export async function signInWithGoogle(): Promise<User | null> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(auth, provider);
  return cred.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

export interface PublicProfileDoc {
  uid: string;
  displayName: string;
  level: number;
  rankTitle: string;
  points: number;
  weeklyPoints: number;
  bestScore: number;
  gamesPlayed: number;
  district: DistrictId;
  badgeTier: BadgeTier;
  totalDonated: number;
  businessesCount: number;
  bossReachedDay?: number;
  updatedAt?: Timestamp | unknown;
}

export interface AddaMessageDoc {
  id: string;
  senderUid: string;
  senderName: string;
  senderLevel: number;
  kind: 'text' | 'challenge' | 'challenge_result';
  text: string;
  challengeJobId?: string;
  challengeJobTitle?: string;
  challengeJobIcon?: string;
  challengeMiniGame?: MiniGameType;
  challengeScore?: number;
  challengeStars?: number;
  challengeOpponentName?: string;
  createdAt?: Timestamp | unknown;
}

export interface FriendRequestDoc {
  id: string;
  senderUid: string;
  senderName: string;
  senderLevel: number;
  receiverUid: string;
  receiverName: string;
  status: 'pending' | 'accepted' | 'declined';
  createdAt?: Timestamp | unknown;
  updatedAt?: Timestamp | unknown;
}

export interface DirectChatDoc {
  id: string;
  participantA: string;
  participantB: string;
  participantAName: string;
  participantBName: string;
  lastText: string;
  lastSenderUid: string;
  updatedAt?: Timestamp | unknown;
}

export interface DirectMessageDoc {
  id: string;
  senderUid: string;
  senderName: string;
  text: string;
  createdAt?: Timestamp | unknown;
}

export interface DistrictHonorEntryDoc {
  uid: string;
  districtId: DistrictId;
  displayName: string;
  donated: number;
  businessesCount: number;
  score: number;
  updatedAt?: Timestamp | unknown;
}

function cleanName(name: string): string {
  return (name || 'কামলা ভাই').trim().slice(0, 32) || 'কামলা ভাই';
}

export async function syncPublicProfileAndSave(params: {
  user: User;
  displayName: string;
  level: number;
  rankTitle: string;
  points: number;
  weeklyPoints: number;
  bestScore: number;
  gamesPlayed: number;
  district: DistrictId;
  badgeTier: BadgeTier;
  totalDonated: number;
  businessesCount: number;
  bossReachedDay?: number;
  money: number;
  day: number;
  totalEarned: number;
  bestTenderScore: number;
}) {
  if (!params.user.emailVerified) return;
  const uid = params.user.uid;
  const safeName = cleanName(params.displayName);

  const profilePayload: Record<string, unknown> = {
    uid,
    displayName: safeName,
    level: Math.max(1, Math.min(999, Math.round(params.level))),
    rankTitle: (params.rankTitle || 'নতুন কামলা').slice(0, 40),
    points: Math.max(0, Math.min(1000000000, Math.round(params.points))),
    weeklyPoints: Math.max(0, Math.min(1000000000, Math.round(params.weeklyPoints))),
    bestScore: Math.max(0, Math.min(100000000, Math.round(params.bestScore))),
    gamesPlayed: Math.max(0, Math.min(1000000, Math.round(params.gamesPlayed))),
    district: params.district,
    badgeTier: params.badgeTier,
    totalDonated: Math.max(0, Math.min(1000000000, Math.round(params.totalDonated))),
    businessesCount: Math.max(0, Math.min(100, Math.round(params.businessesCount))),
    updatedAt: serverTimestamp(),
  };
  if (params.bossReachedDay && params.bossReachedDay >= 1) {
    profilePayload.bossReachedDay = Math.min(100000, Math.round(params.bossReachedDay));
  }

  try {
    await setDoc(doc(db, 'publicProfiles', uid), profilePayload, { merge: false });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `publicProfiles/${uid}`);
  }

  try {
    await setDoc(
      doc(db, 'saves', uid),
      {
        uid,
        money: Math.max(0, Math.min(10000000000, Math.round(params.money))),
        level: Math.max(1, Math.min(999, Math.round(params.level))),
        day: Math.max(1, Math.min(100000, Math.round(params.day))),
        totalEarned: Math.max(0, Math.min(10000000000, Math.round(params.totalEarned))),
        totalDonated: Math.max(0, Math.min(1000000000, Math.round(params.totalDonated))),
        bestTenderScore: Math.max(0, Math.min(1000000, Math.round(params.bestTenderScore))),
        updatedAt: serverTimestamp(),
      },
      { merge: false }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `saves/${uid}`);
  }
}

export async function syncDistrictHonor(params: {
  user: User;
  districtId: DistrictId;
  displayName: string;
  donated: number;
  businessesCount: number;
}) {
  if (!params.user.emailVerified) return;
  const uid = params.user.uid;
  const donated = Math.max(0, Math.min(1000000000, Math.round(params.donated)));
  const businessesCount = Math.max(0, Math.min(100, Math.round(params.businessesCount)));
  const score = Math.min(2000000000, donated + businessesCount * 15000);
  const path = `districtHonors/${params.districtId}/entries/${uid}`;
  try {
    await setDoc(doc(db, 'districtHonors', params.districtId, 'entries', uid), {
      uid,
      districtId: params.districtId,
      displayName: cleanName(params.displayName),
      donated,
      businessesCount,
      score,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchLeaderboard(orderField: 'points' | 'weeklyPoints' | 'level' = 'points', maxRows = 20): Promise<PublicProfileDoc[]> {
  try {
    const minVal = orderField === 'level' ? 1 : 0;
    const q = query(
      collection(db, 'publicProfiles'),
      where(orderField, '>=', minVal),
      orderBy(orderField, 'desc'),
      limit(maxRows)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as PublicProfileDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'publicProfiles');
  }
}

export async function fetchDistrictHonors(districtId: DistrictId, maxRows = 5): Promise<DistrictHonorEntryDoc[]> {
  const path = `districtHonors/${districtId}/entries`;
  try {
    const q = query(
      collection(db, 'districtHonors', districtId, 'entries'),
      where('score', '>=', 0),
      orderBy('score', 'desc'),
      limit(maxRows)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as DistrictHonorEntryDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function searchPlayers(searchText: string): Promise<PublicProfileDoc[]> {
  const qText = searchText.trim().toLowerCase();
  const rows = await fetchLeaderboard('points', 40);
  if (!qText) return rows.slice(0, 15);
  return rows.filter(
    (p) =>
      p.displayName.toLowerCase().includes(qText) ||
      p.rankTitle.toLowerCase().includes(qText)
  );
}

export function listenAddaMessages(onUpdate: (msgs: AddaMessageDoc[]) => void) {
  const path = 'chatRooms/adda/messages';
  const q = query(
    collection(db, path),
    where('createdAt', '>', Timestamp.fromMillis(Date.UTC(2000, 0, 1))),
    orderBy('createdAt', 'desc'),
    limit(40)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<AddaMessageDoc, 'id'>) }))
        .reverse();
      onUpdate(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function sendAddaMessage(params: {
  user: User;
  senderName: string;
  senderLevel: number;
  kind: 'text' | 'challenge' | 'challenge_result';
  text: string;
  challengeJobId?: string;
  challengeJobTitle?: string;
  challengeJobIcon?: string;
  challengeMiniGame?: MiniGameType;
  challengeScore?: number;
  challengeStars?: number;
  challengeOpponentName?: string;
}) {
  if (!params.user.emailVerified) {
    throw new Error('ইমেইল ভেরিফাই করা অ্যাকাউন্ট লাগবে।');
  }
  const path = 'chatRooms/adda/messages';
  const payload: Record<string, unknown> = {
    senderUid: params.user.uid,
    senderName: cleanName(params.senderName),
    senderLevel: Math.max(1, Math.min(999, Math.round(params.senderLevel))),
    kind: params.kind,
    text: params.text.trim().slice(0, 1000),
    createdAt: serverTimestamp(),
  };
  if (params.challengeJobId) payload.challengeJobId = params.challengeJobId.slice(0, 64);
  if (params.challengeJobTitle) payload.challengeJobTitle = params.challengeJobTitle.slice(0, 64);
  if (params.challengeJobIcon) payload.challengeJobIcon = params.challengeJobIcon.slice(0, 16);
  if (params.challengeMiniGame) payload.challengeMiniGame = params.challengeMiniGame;
  if (typeof params.challengeScore === 'number') {
    payload.challengeScore = Math.max(0, Math.min(10000, Math.round(params.challengeScore)));
  }
  if (typeof params.challengeStars === 'number') {
    payload.challengeStars = Math.max(0, Math.min(3, Math.round(params.challengeStars)));
  }
  if (params.challengeOpponentName) {
    payload.challengeOpponentName = cleanName(params.challengeOpponentName);
  }
  try {
    await addDoc(collection(db, path), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function buildDirectChatId(uidA: string, uidB: string): string {
  return [uidA, uidB].sort().join('_');
}

export async function ensureDirectChatAndSend(params: {
  user: User;
  senderName: string;
  otherUid: string;
  otherName: string;
  text: string;
}) {
  if (!params.user.emailVerified) return;
  const chatId = buildDirectChatId(params.user.uid, params.otherUid);
  const [participantA, participantB] = [params.user.uid, params.otherUid].sort();
  const participantAName = participantA === params.user.uid ? cleanName(params.senderName) : cleanName(params.otherName);
  const participantBName = participantB === params.user.uid ? cleanName(params.senderName) : cleanName(params.otherName);
  const safeText = params.text.trim().slice(0, 1000);
  try {
    await setDoc(
      doc(db, 'directChats', chatId),
      {
        participantA,
        participantB,
        participantAName,
        participantBName,
        lastText: safeText.slice(0, 240),
        lastSenderUid: params.user.uid,
        updatedAt: serverTimestamp(),
      },
      { merge: false }
    );
    await addDoc(collection(db, 'directChats', chatId, 'messages'), {
      senderUid: params.user.uid,
      senderName: cleanName(params.senderName),
      text: safeText,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `directChats/${chatId}`);
  }
}

export function listenDirectChats(uid: string, onUpdate: (chats: DirectChatDoc[]) => void) {
  const path = 'directChats';
  const qA = query(collection(db, path), where('participantA', '==', uid), limit(25));
  const qB = query(collection(db, path), where('participantB', '==', uid), limit(25));
  const mapA = new Map<string, DirectChatDoc>();
  const mapB = new Map<string, DirectChatDoc>();
  const emit = () => {
    const merged = new Map<string, DirectChatDoc>([...mapA, ...mapB]);
    onUpdate(Array.from(merged.values()));
  };
  const unsubA = onSnapshot(
    qA,
    (snap) => {
      mapA.clear();
      snap.docs.forEach((d) => mapA.set(d.id, { id: d.id, ...(d.data() as Omit<DirectChatDoc, 'id'>) }));
      emit();
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
  const unsubB = onSnapshot(
    qB,
    (snap) => {
      mapB.clear();
      snap.docs.forEach((d) => mapB.set(d.id, { id: d.id, ...(d.data() as Omit<DirectChatDoc, 'id'>) }));
      emit();
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
  return () => {
    unsubA();
    unsubB();
  };
}

export function listenDirectMessages(chatId: string, onUpdate: (msgs: DirectMessageDoc[]) => void) {
  const path = `directChats/${chatId}/messages`;
  const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(40));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<DirectMessageDoc, 'id'>) }))
        .reverse();
      onUpdate(list);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export async function sendFriendRequest(params: {
  user: User;
  senderName: string;
  senderLevel: number;
  receiverUid: string;
  receiverName: string;
}) {
  if (!params.user.emailVerified) return;
  const reqId = `${params.user.uid}_${params.receiverUid}`;
  try {
    await setDoc(doc(db, 'friendRequests', reqId), {
      senderUid: params.user.uid,
      senderName: cleanName(params.senderName),
      senderLevel: Math.max(1, Math.min(999, Math.round(params.senderLevel))),
      receiverUid: params.receiverUid,
      receiverName: cleanName(params.receiverName),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `friendRequests/${reqId}`);
  }
}

export async function respondFriendRequest(
  reqId: string,
  status: 'accepted' | 'declined',
  chatParams?: { user: User; senderName: string; otherUid: string; otherName: string }
) {
  try {
    await updateDoc(doc(db, 'friendRequests', reqId), {
      status,
      updatedAt: serverTimestamp(),
    });
    if (status === 'accepted' && chatParams) {
      await ensureDirectChatAndSend({
        ...chatParams,
        text: 'আসসালামু আলাইকুম! চ্যাটে যুক্ত হলাম 👋',
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `friendRequests/${reqId}`);
  }
}

export function listenFriendRequests(uid: string, onUpdate: (reqs: FriendRequestDoc[]) => void) {
  const path = 'friendRequests';
  const qIn = query(collection(db, path), where('receiverUid', '==', uid), limit(25));
  const qOut = query(collection(db, path), where('senderUid', '==', uid), limit(25));
  const mapIn = new Map<string, FriendRequestDoc>();
  const mapOut = new Map<string, FriendRequestDoc>();
  const emit = () => {
    const merged = new Map<string, FriendRequestDoc>([...mapIn, ...mapOut]);
    onUpdate(Array.from(merged.values()));
  };
  const unsubIn = onSnapshot(
    qIn,
    (snap) => {
      mapIn.clear();
      snap.docs.forEach((d) => mapIn.set(d.id, { id: d.id, ...(d.data() as Omit<FriendRequestDoc, 'id'>) }));
      emit();
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
  const unsubOut = onSnapshot(
    qOut,
    (snap) => {
      mapOut.clear();
      snap.docs.forEach((d) => mapOut.set(d.id, { id: d.id, ...(d.data() as Omit<FriendRequestDoc, 'id'>) }));
      emit();
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
  return () => {
    unsubIn();
    unsubOut();
  };
}
