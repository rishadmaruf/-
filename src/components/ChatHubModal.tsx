import React, { useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowLeft,
  Send,
  Search,
  UserPlus,
  Check,
  X,
  LogIn,
  Swords,
  Play,
  MessageSquare,
} from 'lucide-react';
import {
  buildDirectChatId,
  ensureDirectChatAndSend,
  listenAddaMessages,
  listenDirectChats,
  listenDirectMessages,
  listenFriendRequests,
  respondFriendRequest,
  searchPlayers,
  sendAddaMessage,
  sendFriendRequest,
  type AddaMessageDoc,
  type DirectChatDoc,
  type DirectMessageDoc,
  type FriendRequestDoc,
  type PublicProfileDoc,
} from '../firebase';
import type { GameState } from '../game/types';
import { toBn } from '../game/bn';

interface ChatHubModalProps {
  user: User | null;
  state: GameState;
  onSignIn: () => void;
  onAcceptChallenge: (msg: AddaMessageDoc) => void;
  onShowToast: (msg: string) => void;
  onClose: () => void;
}

const EMOJIS = ['😀', '😂', '😮', '🥰', '😍', '😎', '🤔', '😢', '😡', '👍', '🙏', '👏'];

type HubTab = 'chats' | 'requests' | 'sent' | 'search';

export const ChatHubModal: React.FC<ChatHubModalProps> = ({
  user,
  state,
  onSignIn,
  onAcceptChallenge,
  onShowToast,
  onClose,
}) => {
  const [view, setView] = useState<'hub' | 'adda' | 'dm'>('hub');
  const [hubTab, setHubTab] = useState<HubTab>('chats');
  const [addaMsgs, setAddaMsgs] = useState<AddaMessageDoc[]>([]);
  const [directChats, setDirectChats] = useState<DirectChatDoc[]>([]);
  const [requests, setRequests] = useState<FriendRequestDoc[]>([]);
  const [activeDm, setActiveDm] = useState<{ uid: string; name: string } | null>(null);
  const [dmMsgs, setDmMsgs] = useState<DirectMessageDoc[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<PublicProfileDoc[]>([]);
  const [composer, setComposer] = useState('');
  const [sending, setSending] = useState(false);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  const uid = user?.uid || null;

  useEffect(() => {
    if (!uid) return;
    const unsubChats = listenDirectChats(uid, setDirectChats);
    const unsubReqs = listenFriendRequests(uid, setRequests);
    return () => {
      unsubChats();
      unsubReqs();
    };
  }, [uid]);

  useEffect(() => {
    if (!uid || view !== 'adda') return;
    return listenAddaMessages(setAddaMsgs);
  }, [uid, view]);

  useEffect(() => {
    if (!uid || view !== 'dm' || !activeDm) return;
    const chatId = buildDirectChatId(uid, activeDm.uid);
    return listenDirectMessages(chatId, setDmMsgs);
  }, [uid, view, activeDm]);

  useEffect(() => {
    if (view === 'adda' || view === 'dm') {
      scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [addaMsgs.length, dmMsgs.length, view]);

  useEffect(() => {
    if (hubTab !== 'search' || !uid) return;
    let active = true;
    searchPlayers(searchQuery)
      .then((rows) => {
        if (active) setSearchResults(rows.filter((r) => r.uid !== uid));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [hubTab, searchQuery, uid]);

  const handleSendAdda = async () => {
    if (!user || !composer.trim() || sending) return;
    setSending(true);
    try {
      await sendAddaMessage({
        user,
        senderName: state.playerName,
        senderLevel: state.level,
        kind: 'text',
        text: composer,
      });
      setComposer('');
    } catch {
      onShowToast('বার্তা পাঠানো যায়নি — আবার চেষ্টা করুন।');
    } finally {
      setSending(false);
    }
  };

  const handleSendDm = async () => {
    if (!user || !activeDm || !composer.trim() || sending) return;
    setSending(true);
    try {
      await ensureDirectChatAndSend({
        user,
        senderName: state.playerName,
        otherUid: activeDm.uid,
        otherName: activeDm.name,
        text: composer,
      });
      setComposer('');
    } catch {
      onShowToast('বার্তা পাঠানো যায়নি!');
    } finally {
      setSending(false);
    }
  };

  const incomingReqs = requests.filter((r) => r.receiverUid === uid && r.status === 'pending');
  const sentReqs = requests.filter((r) => r.senderUid === uid && r.status === 'pending');

  return (
    <div className="fixed inset-0 z-50 bg-[#15122B]/85 backdrop-blur-sm flex items-center justify-center p-2 sm:p-3">
      <div className="w-full max-w-[420px] h-[88dvh] max-h-[760px] rounded-[24px] border-[3px] border-[#1E1B3A] bg-[#FAF6EC] shadow-[0_14px_40px_rgba(0,0,0,0.5)] flex flex-col overflow-hidden animate-pop-in">
        {/* Header */}
        <div className="bg-[#1E1B3A] text-white px-3.5 py-3 flex items-center justify-between gap-2 shrink-0 border-b-2 border-[#FFD43B]">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => {
                if (view !== 'hub') {
                  setView('hub');
                  setComposer('');
                } else {
                  onClose();
                }
              }}
              aria-label="পিছনে"
              className="w-8 h-8 rounded-full bg-[#2B264F] border border-white/25 flex items-center justify-center cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>

            {view === 'adda' ? (
              <div className="min-w-0">
                <h2 className="font-display font-extrabold text-lg leading-tight truncate">
                  🏠 আড্ডাখানা
                </h2>
                <p className="text-[10.5px] text-emerald-300 font-bold">
                  ● সবার সাথে সরাসরি গল্প ও চ্যালেঞ্জ
                </p>
              </div>
            ) : view === 'dm' && activeDm ? (
              <div className="min-w-0">
                <h2 className="font-display font-extrabold text-lg leading-tight truncate">
                  {activeDm.name}
                </h2>
                <p className="text-[10.5px] text-indigo-200">ব্যক্তিগত চ্যাট</p>
              </div>
            ) : (
              <div className="min-w-0">
                <h2 className="font-display font-extrabold text-lg leading-tight">💬 চ্যাট</h2>
                <p className="text-[10.5px] text-indigo-200">কামলাদের সাথে গল্প-আড্ডা</p>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Auth Gate when Guest */}
        {!user ? (
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-4">
            <div className="w-20 h-20 rounded-full bg-[#FFD43B] border-[3px] border-[#1E1B3A] flex items-center justify-center text-4xl shadow-[0_4px_0_#1E1B3A]">
              💬
            </div>
            <div className="space-y-1">
              <h3 className="font-display font-extrabold text-2xl text-[#1E1B3A]">
                আড্ডাখানায় যোগ দিন!
              </h3>
              <p className="text-xs text-slate-600 max-w-[270px] leading-relaxed">
                অন্যান্য কামলাদের সাথে লাইভ চ্যাট, সরাসরি বার্তা, লিডারবোর্ড ও মিনি-গেম চ্যালেঞ্জ খেলতে গুগল দিয়ে সাইন-ইন করুন।
              </p>
            </div>
            <button
              type="button"
              onClick={onSignIn}
              className="game-btn-press inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#EC1D7B] hover:bg-pink-600 text-white border-[2.5px] border-[#1E1B3A] font-display font-extrabold text-base shadow-[0_3px_0_#1E1B3A] cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              গুগল দিয়ে লগইন করুন
            </button>
            <p className="text-[11px] text-slate-500">
              লগইন ছাড়াই আপনি সম্পূর্ণ গেম খেলতে পারবেন।
            </p>
          </div>
        ) : view === 'hub' ? (
          /* ─── CHAT HUB VIEW ─── */
          <div className="flex-1 overflow-y-auto kamla-scroll p-3.5 space-y-3">
            {/* Pink Adda Banner */}
            <button
              type="button"
              onClick={() => setView('adda')}
              className="game-btn-press w-full rounded-2xl border-[2.5px] border-[#1E1B3A] bg-gradient-to-r from-[#EC1D7B] to-[#F43F8E] p-3.5 flex items-center justify-between gap-3 text-left shadow-[0_4px_0_#1E1B3A] cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-12 h-12 rounded-full bg-white border-2 border-[#1E1B3A] flex items-center justify-center text-2xl shrink-0">
                  🏠
                </div>
                <div className="text-white min-w-0">
                  <h3 className="font-display font-extrabold text-xl leading-tight">আড্ডাখানা</h3>
                  <p className="text-xs text-pink-100 font-semibold">সবাই একসাথে গল্প করুন</p>
                </div>
              </div>
              <span className="px-3.5 py-1.5 rounded-full bg-[#FFD43B] border-2 border-[#1E1B3A] text-xs font-extrabold text-[#1E1B3A] shrink-0 whitespace-nowrap">
                ঢুকুন →
              </span>
            </button>

            {/* 4 Sub-tabs */}
            <div className="grid grid-cols-4 gap-1.5">
              {(
                [
                  ['chats', '💬', 'চ্যাট', directChats.length],
                  ['requests', '📩', 'রিকোয়েস্ট', incomingReqs.length],
                  ['sent', '📤', 'পাঠানো', sentReqs.length],
                  ['search', '🔍', 'খুঁজুন', 0],
                ] as const
              ).map(([id, icon, label, badge]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setHubTab(id)}
                  className={`relative py-2 px-1 rounded-xl border-2 text-center cursor-pointer transition-colors ${
                    hubTab === id
                      ? 'bg-[#FFD43B] border-[#1E1B3A] text-[#1E1B3A] font-extrabold shadow-[0_2px_0_#1E1B3A]'
                      : 'bg-white border-[#1E1B3A]/30 text-slate-700 font-bold'
                  }`}
                >
                  {badge > 0 && (
                    <span className="px-1.5 rounded-full bg-[#EC1D7B] text-white text-[9px] font-extrabold absolute -top-1.5 -right-1">
                      {toBn(badge)}
                    </span>
                  )}
                  <span className="block text-base leading-none">{icon}</span>
                  <span className="block text-[10.5px] mt-1 leading-none whitespace-nowrap">{label}</span>
                </button>
              ))}
            </div>

            {/* Direct Chats List */}
            {hubTab === 'chats' && (
              <div className="space-y-2">
                {directChats.length === 0 ? (
                  <div className="rounded-2xl border-2 border-dashed border-[#1E1B3A]/25 bg-white/80 p-5 text-center space-y-1">
                    <MessageSquare className="w-7 h-7 mx-auto text-slate-400" />
                    <p className="text-xs font-bold text-slate-600">
                      এখনো কোনো ব্যক্তিগত চ্যাট নেই
                    </p>
                    <p className="text-[11px] text-slate-500">
                      “খুঁজুন” ট্যাবে গিয়ে অন্য কামলাদের রিকোয়েস্ট পাঠান!
                    </p>
                  </div>
                ) : (
                  directChats.map((chat) => {
                    const otherUid = chat.participantA === uid ? chat.participantB : chat.participantA;
                    const otherName =
                      chat.participantA === uid ? chat.participantBName : chat.participantAName;
                    return (
                      <button
                        key={chat.id}
                        type="button"
                        onClick={() => {
                          setActiveDm({ uid: otherUid, name: otherName });
                          setView('dm');
                        }}
                        className="w-full game-card bg-white p-3 flex items-center gap-3 text-left cursor-pointer"
                      >
                        <div className="w-10 h-10 rounded-full bg-sky-100 border-2 border-[#1E1B3A] flex items-center justify-center text-xl shrink-0">
                          🧑
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="font-display font-extrabold text-[15px] text-[#1E1B3A] truncate">
                            {otherName}
                          </h4>
                          <p className="text-xs text-slate-600 truncate">
                            {chat.lastSenderUid === uid ? 'আপনি: ' : ''}
                            {chat.lastText}
                          </p>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            )}

            {/* Incoming Requests */}
            {hubTab === 'requests' && (
              <div className="space-y-2">
                {incomingReqs.length === 0 ? (
                  <p className="text-center text-xs text-slate-500 py-8">কোনো নতুন রিকোয়েস্ট নেই।</p>
                ) : (
                  incomingReqs.map((r) => (
                    <div key={r.id} className="game-card bg-white p-3 flex items-center gap-2.5">
                      <div className="flex-1 min-w-0">
                        <h4 className="font-display font-extrabold text-sm text-[#1E1B3A] truncate">
                          {r.senderName}
                        </h4>
                        <p className="text-[11px] text-slate-500 tabular-nums">
                          লেভেল {toBn(r.senderLevel)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          respondFriendRequest(r.id, 'accepted', {
                            user,
                            senderName: state.playerName,
                            otherUid: r.senderUid,
                            otherName: r.senderName,
                          }).then(() => onShowToast(`${r.senderName}-এর রিকোয়েস্ট গ্রহণ হয়েছে!`))
                        }
                        className="w-9 h-9 rounded-xl bg-emerald-500 text-white border-2 border-[#1E1B3A] flex items-center justify-center cursor-pointer"
                        aria-label="গ্রহণ"
                      >
                        <Check className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => respondFriendRequest(r.id, 'declined')}
                        className="w-9 h-9 rounded-xl bg-rose-100 text-rose-700 border-2 border-[#1E1B3A] flex items-center justify-center cursor-pointer"
                        aria-label="বাতিল"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* Sent Requests */}
            {hubTab === 'sent' && (
              <div className="space-y-2">
                {sentReqs.length === 0 ? (
                  <p className="text-center text-xs text-slate-500 py-8">কোনো পাঠানো রিকোয়েস্ট নেই।</p>
                ) : (
                  sentReqs.map((r) => (
                    <div key={r.id} className="game-card bg-white p-3 flex items-center justify-between">
                      <span className="font-display font-bold text-sm text-[#1E1B3A]">
                        {r.receiverName}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-amber-100 border border-amber-400 text-[10px] font-bold text-amber-900">
                        অপেক্ষমাণ
                      </span>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* Search Players */}
            {hubTab === 'search' && (
              <div className="space-y-2.5">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="খেলোয়াড়ের নাম খুঁজুন..."
                    className="w-full pl-9 pr-3 py-2 rounded-xl border-2 border-[#1E1B3A] bg-white text-xs font-bold text-[#1E1B3A] focus:outline-none focus:ring-2 focus:ring-[#FFD43B]"
                  />
                </div>
                {searchResults.length === 0 ? (
                  <p className="text-center text-xs text-slate-500 py-6">কোনো খেলোয়াড় পাওয়া যায়নি।</p>
                ) : (
                  searchResults.map((p) => {
                    const alreadyRequested = sentReqs.some((r) => r.receiverUid === p.uid);
                    return (
                      <div key={p.uid} className="game-card bg-white p-2.5 flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-full bg-amber-100 border-2 border-[#1E1B3A] flex items-center justify-center text-base shrink-0">
                          🧑‍💼
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-display font-extrabold text-sm text-[#1E1B3A] truncate">
                            {p.displayName}
                          </p>
                          <p className="text-[10.5px] text-slate-500 tabular-nums">
                            {p.rankTitle} · লেভেল {toBn(p.level)}
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={alreadyRequested}
                          onClick={() =>
                            sendFriendRequest({
                              user,
                              senderName: state.playerName,
                              senderLevel: state.level,
                              receiverUid: p.uid,
                              receiverName: p.displayName,
                            }).then(() => onShowToast(`${p.displayName}-কে রিকোয়েস্ট পাঠানো হয়েছে!`))
                          }
                          className={`px-2.5 py-1.5 rounded-xl border-2 border-[#1E1B3A] text-[10.5px] font-extrabold inline-flex items-center gap-1 shrink-0 ${
                            alreadyRequested
                              ? 'bg-slate-200 text-slate-500 cursor-default'
                              : 'bg-[#0EA5E9] text-white cursor-pointer'
                          }`}
                        >
                          <UserPlus className="w-3 h-3" />
                          {alreadyRequested ? 'পাঠানো' : 'যোগ করুন'}
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            )}

            <p className="text-[10.5px] text-slate-500 text-center pt-2 leading-snug">
              ভদ্রভাবে কথা বলুন ও খেলার আনন্দ সবার সাথে ভাগ করে নিন!
            </p>
          </div>
        ) : view === 'adda' ? (
          /* ─── GLOBAL ADDA ROOM ─── */
          <>
            <div className="flex-1 overflow-y-auto kamla-scroll p-3 space-y-2.5 bg-[#F5F1E6]">
              {addaMsgs.length === 0 ? (
                <div className="text-center py-10 text-xs text-slate-500">
                  আড্ডাখানা এখনো ফাঁকা! প্রথম কথাটা আপনিই বলুন 👋
                </div>
              ) : (
                addaMsgs.map((m) => {
                  const isMine = m.senderUid === uid;
                  return (
                    <div
                      key={m.id}
                      className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                    >
                      <div className="flex items-center gap-1.5 mb-0.5 px-1">
                        <span className="text-[11px] font-extrabold text-[#1E1B3A]">
                          {isMine ? 'আপনি' : m.senderName}
                        </span>
                        <span className="px-1.5 py-0.2 rounded-full bg-[#FDE68A] border border-[#1E1B3A]/40 text-[9px] font-extrabold text-[#1E1B3A] tabular-nums">
                          লেভেল {toBn(m.senderLevel)}
                        </span>
                      </div>

                      <div
                        className={`max-w-[88%] rounded-2xl border-2 border-[#1E1B3A] px-3 py-2 text-xs shadow-[0_2px_0_rgba(30,27,58,0.18)] ${
                          m.kind === 'challenge'
                            ? 'bg-white'
                            : isMine
                              ? 'bg-[#DCFCE7] text-[#1E1B3A]'
                              : 'bg-white text-[#1E1B3A]'
                        }`}
                      >
                        <p className="leading-snug whitespace-pre-wrap break-words">{m.text}</p>

                        {m.kind === 'challenge' && m.challengeMiniGame && (
                          <div className="mt-2 rounded-xl border-2 border-[#1E1B3A] bg-[#FAF6EC] p-2.5 text-center space-y-1.5">
                            <p className="text-[11px] font-extrabold text-[#1E1B3A] flex items-center justify-center gap-1">
                              <Swords className="w-3.5 h-3.5 text-[#EC1D7B]" />
                              চ্যালেঞ্জ · {m.challengeJobIcon || '🎮'} {m.challengeJobTitle}
                            </p>
                            <p className="font-display font-extrabold text-xl text-[#EC1D7B] tabular-nums leading-none">
                              {toBn(m.challengeScore || 0)} পয়েন্ট · {'⭐'.repeat(m.challengeStars || 0)}
                            </p>
                            <button
                              type="button"
                              onClick={() => onAcceptChallenge(m)}
                              className="game-btn-press inline-flex items-center gap-1 px-4 py-1.5 rounded-xl bg-[#FFD43B] hover:bg-amber-300 border-2 border-[#1E1B3A] text-xs font-extrabold text-[#1E1B3A] shadow-[0_2px_0_#1E1B3A] cursor-pointer"
                            >
                              <Play className="w-3.5 h-3.5 fill-[#1E1B3A]" />
                              খেলুন
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={scrollEndRef} />
            </div>

            {/* Emoji Bar + Composer */}
            <div className="bg-white border-t-2 border-[#1E1B3A] p-2 space-y-1.5 shrink-0">
              <div className="flex items-center justify-between gap-0.5 overflow-x-auto pb-0.5">
                {EMOJIS.map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => setComposer((prev) => (prev + em).slice(0, 1000))}
                    className="text-lg hover:scale-115 transition-transform px-1 cursor-pointer shrink-0"
                  >
                    {em}
                  </button>
                ))}
              </div>
              <div className="flex items-end gap-2">
                <div className="flex-1">
                  <textarea
                    rows={1}
                    maxLength={1000}
                    value={composer}
                    onChange={(e) => setComposer(e.target.value)}
                    placeholder="সবার সাথে কিছু বলুন..."
                    className="w-full px-3 py-2 rounded-xl border-2 border-[#1E1B3A] bg-[#FAF6EC] text-xs font-semibold text-[#1E1B3A] resize-none focus:outline-none focus:ring-2 focus:ring-[#FFD43B]"
                  />
                  <div className="flex justify-between text-[9.5px] text-slate-500 px-1 tabular-nums">
                    <span>শুধু লেখা আর ইমোজি</span>
                    <span>{toBn(composer.length)}/১০০০</span>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={!composer.trim() || sending}
                  onClick={handleSendAdda}
                  aria-label="পাঠান"
                  className="game-btn-press w-11 h-11 rounded-xl bg-[#16A34A] disabled:bg-slate-300 text-white border-2 border-[#1E1B3A] flex items-center justify-center shrink-0 mb-3 cursor-pointer disabled:cursor-not-allowed shadow-[0_2px_0_#1E1B3A]"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </div>
          </>
        ) : (
          /* ─── 1:1 DIRECT MESSAGE THREAD ─── */
          <>
            <div className="flex-1 overflow-y-auto kamla-scroll p-3 space-y-2 bg-[#F5F1E6]">
              {dmMsgs.map((m) => {
                const isMine = m.senderUid === uid;
                return (
                  <div key={m.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                    <div
                      className={`max-w-[82%] rounded-2xl border-2 border-[#1E1B3A] px-3 py-2 text-xs ${
                        isMine ? 'bg-[#DCFCE7]' : 'bg-white'
                      }`}
                    >
                      <p className="leading-snug break-words">{m.text}</p>
                    </div>
                  </div>
                );
              })}
              <div ref={scrollEndRef} />
            </div>

            <div className="bg-white border-t-2 border-[#1E1B3A] p-2.5 flex items-center gap-2 shrink-0">
              <input
                type="text"
                maxLength={1000}
                value={composer}
                onChange={(e) => setComposer(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSendDm();
                }}
                placeholder="বার্তা লিখুন..."
                className="flex-1 px-3 py-2 rounded-xl border-2 border-[#1E1B3A] bg-[#FAF6EC] text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#FFD43B]"
              />
              <button
                type="button"
                disabled={!composer.trim() || sending}
                onClick={handleSendDm}
                className="game-btn-press w-10 h-10 rounded-xl bg-[#16A34A] disabled:bg-slate-300 text-white border-2 border-[#1E1B3A] flex items-center justify-center shrink-0 cursor-pointer"
                aria-label="পাঠান"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
