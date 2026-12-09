'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { Message } from '../../types';
import GlassCard from '../ui/GlassCard';
import UserAvatar from '../ui/UserAvatar';
import {
  Send,
  Image as ImageIcon,
  CheckCheck,
  ChevronLeft,
  Lock,
  ShieldCheck,
  Sparkles,
  Clock,
} from 'lucide-react';

interface ChatModuleProps {
  activeChatId?: string;
  onSelectChat: (chatId: string) => void;
}

export default function ChatModule({ activeChatId, onSelectChat }: ChatModuleProps) {
  const { currentUser } = useAuth();
  const {
    chats,
    requests,
    subscribeToChatMessages,
    sendMessage,
    markMessagesRead,
    setTypingStatus,
    compressImage,
  } = useData();

  const [messageInput, setMessageInput] = useState('');
  const [messagesList, setMessagesList] = useState<Message[]>([]);
  const [uploading, setUploading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const typingTimerRef = useRef<NodeJS.Timeout | null>(null);

  const userChats = useMemo(() => {
    if (!currentUser) return [];
    return chats.filter(
      (c) => c.donorId === currentUser.uid || c.receiverId === currentUser.uid
    );
  }, [chats, currentUser]);

  const pendingLockedRequests = useMemo(() => {
    if (!currentUser) return [];
    return requests.filter(
      (r) =>
        r.status === 'pending' &&
        (r.donorId === currentUser.uid || r.receiverId === currentUser.uid)
    );
  }, [requests, currentUser]);

  const selectedChat = useMemo(() => {
    return chats.find((c) => c.id === activeChatId);
  }, [chats, activeChatId]);

  const otherUserTyping = useMemo(() => {
    if (!selectedChat || !currentUser || !selectedChat.typingUserIds) return false;
    return selectedChat.typingUserIds.some((id) => id !== currentUser.uid);
  }, [selectedChat, currentUser]);

  useEffect(() => {
    if (!activeChatId || activeChatId.startsWith('locked:')) {
      setMessagesList([]);
      return;
    }
    const unsub = subscribeToChatMessages(activeChatId, (msgs) => {
      setMessagesList(msgs);
      markMessagesRead(activeChatId).catch(() => {});
      setTimeout(() => {
        scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    });
    return () => unsub();
  }, [activeChatId, subscribeToChatMessages, markMessagesRead]);

  const handleInputChange = (val: string) => {
    setMessageInput(val);
    if (!activeChatId) return;
    setTypingStatus(activeChatId, val.trim().length > 0).catch(() => {});
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => {
      setTypingStatus(activeChatId, false).catch(() => {});
    }, 2000);
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageInput.trim() || !activeChatId) return;

    const textToSend = messageInput.trim();
    setMessageInput('');
    setTypingStatus(activeChatId, false).catch(() => {});

    await sendMessage(activeChatId, textToSend);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeChatId) return;
    setUploading(true);
    try {
      const base64Url = await compressImage(file);
      await sendMessage(activeChatId, base64Url, 'image');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const recipientName = useMemo(() => {
    if (!selectedChat || !currentUser) return 'Chat Member';
    const isDonor = selectedChat.donorId === currentUser.uid;
    return isDonor ? selectedChat.receiverName : selectedChat.donorName;
  }, [selectedChat, currentUser]);

  const formatTime = (iso?: string) => {
    if (!iso) return '';
    return new Date(iso).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="h-[calc(100vh-140px)] md:h-[calc(100vh-180px)] flex md:space-x-6">
      {/* 1. CHAT LIST SIDEBAR */}
      <GlassCard
        className={`w-full md:w-80 flex flex-col overflow-hidden h-full border border-neutral-200/50 dark:border-emerald-500/10 ${
          activeChatId ? 'hidden md:flex' : 'flex'
        }`}
      >
        <div className="p-4 border-b border-neutral-200/50 dark:border-neutral-850">
          <h2 className="text-base font-black">Conversations</h2>
          <p className="text-[10px] text-gray-500 font-semibold mt-1">
            Unlocked automatically after donor approval
          </p>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-neutral-200/30 dark:divide-neutral-800/30">
          {userChats.map((chat) => {
            const isDonor = chat.donorId === currentUser?.uid;
            const name = isDonor ? chat.receiverName : chat.donorName;

            return (
              <div
                key={chat.id}
                onClick={() => onSelectChat(chat.id)}
                className={`flex items-center space-x-3 p-4 cursor-pointer transition-colors ${
                  activeChatId === chat.id
                    ? 'bg-emerald-500/10'
                    : 'hover:bg-neutral-50 dark:hover:bg-neutral-900/50'
                }`}
              >
                <UserAvatar name={name} className="w-10 h-10" />
                <div className="min-w-0 flex-1">
                  <div className="flex justify-between items-baseline">
                    <span className="text-xs font-extrabold text-neutral-900 dark:text-white truncate">
                      {name}
                    </span>
                    <span className="text-[8px] text-gray-400">
                      {formatTime(chat.lastMessageTimestamp)}
                    </span>
                  </div>
                  <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold truncate">
                    {chat.donationTitle}
                  </p>
                  <p className="text-[10px] text-gray-500 truncate mt-0.5">
                    {chat.lastMessage || 'Open chat thread'}
                  </p>
                </div>
              </div>
            );
          })}

          {pendingLockedRequests.map((req) => (
            <div
              key={req.id}
              onClick={() => onSelectChat(`locked:${req.id}`)}
              className={`flex items-center space-x-3 p-4 cursor-pointer opacity-75 ${
                activeChatId === `locked:${req.id}`
                  ? 'bg-amber-500/10'
                  : 'hover:bg-neutral-50 dark:hover:bg-neutral-900/40'
              }`}
            >
              <div className="w-10 h-10 rounded-full bg-amber-500/10 text-amber-500 flex items-center justify-center shrink-0">
                <Lock className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex justify-between items-baseline">
                  <span className="text-xs font-extrabold truncate">{req.donationTitle}</span>
                  <span className="text-[9px] text-amber-500 font-bold uppercase">Locked</span>
                </div>
                <p className="text-[10px] text-gray-500 truncate mt-0.5">
                  Waiting for donor approval...
                </p>
              </div>
            </div>
          ))}

          {userChats.length === 0 && pendingLockedRequests.length === 0 && (
            <div className="p-8 text-center text-xs text-neutral-500">
              No chats yet. Request an item or approve an incoming request to start chatting.
            </div>
          )}
        </div>
      </GlassCard>

      {/* 2. CHAT VIEW WINDOW OR WAITING SCREEN */}
      <GlassCard
        className={`flex-1 flex flex-col overflow-hidden h-full border border-neutral-200/50 dark:border-emerald-500/10 ${
          !activeChatId ? 'hidden md:flex justify-center items-center text-neutral-500' : 'flex'
        }`}
      >
        {activeChatId?.startsWith('locked:') ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-4">
            <button
              onClick={() => onSelectChat('')}
              className="md:hidden self-start p-2 bg-neutral-100 dark:bg-neutral-800 rounded-xl"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="p-5 rounded-3xl bg-amber-500/10 text-amber-500">
              <Clock className="w-10 h-10 animate-pulse" />
            </div>
            <h3 className="text-base font-black text-neutral-900 dark:text-white">
              Waiting for Donor Approval
            </h3>
            <p className="text-xs text-neutral-500 max-w-sm leading-relaxed">
              Chat is disabled before approval to protect user privacy. Once the donor accepts this
              request, messaging, contact info, and live location sharing will unlock automatically.
            </p>
          </div>
        ) : activeChatId && selectedChat ? (
          <>
            <div className="p-4 border-b border-neutral-200/50 dark:border-neutral-850 flex items-center justify-between">
              <div className="flex items-center space-x-3 min-w-0">
                <button
                  onClick={() => onSelectChat('')}
                  className="md:hidden p-1.5 bg-neutral-100 dark:bg-neutral-800 rounded-lg hover:bg-neutral-200"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <UserAvatar name={recipientName} className="w-10 h-10" />
                <div className="min-w-0">
                  <h3 className="text-xs font-black truncate">{recipientName}</h3>
                  <div className="flex items-center space-x-1.5 text-[9px] text-emerald-500 font-bold uppercase tracking-wider mt-0.5">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Approved Chat</span>
                  </div>
                </div>
              </div>

              <div className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 px-3 py-1 rounded-xl text-[10px] font-bold truncate max-w-[180px]">
                {selectedChat.donationTitle}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messagesList.map((msg) => {
                const isMe = msg.senderId === currentUser?.uid;
                const isSystem = msg.senderId === 'system';

                if (isSystem) {
                  return (
                    <div key={msg.id} className="flex justify-center">
                      <div className="bg-neutral-100 dark:bg-neutral-900 border border-neutral-200/50 dark:border-neutral-800/50 px-4 py-2 rounded-2xl text-[10px] font-bold text-gray-500 flex items-center space-x-1.5 max-w-sm text-center">
                        <Sparkles className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                        <span>{msg.content}</span>
                      </div>
                    </div>
                  );
                }

                return (
                  <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                    <div
                      className={`max-w-[75%] p-3.5 rounded-2xl text-xs leading-relaxed ${
                        isMe
                          ? 'bg-emerald-500 text-white rounded-tr-none'
                          : 'bg-neutral-100 dark:bg-neutral-850 rounded-tl-none border border-neutral-200/20'
                      }`}
                    >
                      {msg.type === 'image' ? (
                        <img
                          src={msg.content}
                          alt="shared asset"
                          className="rounded-xl max-h-48 object-cover"
                        />
                      ) : (
                        <span>{msg.content}</span>
                      )}

                      <div
                        className={`flex items-center space-x-1.5 text-[8px] mt-1.5 font-bold ${
                          isMe ? 'text-white/75 justify-end' : 'text-gray-400 justify-start'
                        }`}
                      >
                        <span>{formatTime(msg.timestamp)}</span>
                        {isMe && (
                          <CheckCheck
                            className={`w-3.5 h-3.5 ${
                              msg.read ? 'text-blue-200' : 'text-white/60'
                            }`}
                          />
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}

              {otherUserTyping && (
                <div className="flex justify-start">
                  <div className="p-3 bg-neutral-100 dark:bg-neutral-850 rounded-2xl rounded-tl-none flex space-x-1">
                    <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" />
                    <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce [animation-delay:0.2s]" />
                    <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce [animation-delay:0.4s]" />
                  </div>
                </div>
              )}

              <div ref={scrollRef} />
            </div>

            <form
              onSubmit={handleSend}
              className="p-4 border-t border-neutral-200/50 dark:border-neutral-850 flex items-center space-x-3 bg-white/50 dark:bg-darkCard/50"
            >
              <label className="p-3 bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-500 dark:text-neutral-400 rounded-2xl transition-colors shrink-0 cursor-pointer">
                <ImageIcon className="w-4 h-4" />
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  disabled={uploading}
                  className="hidden"
                />
              </label>

              <input
                type="text"
                value={messageInput}
                onChange={(e) => handleInputChange(e.target.value)}
                placeholder={
                  uploading ? 'Compressing image...' : 'Write a message to coordinate pickup...'
                }
                className="flex-1 bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl px-4 py-3 text-xs focus:outline-none focus:border-emerald-500"
              />

              <button
                type="submit"
                className="p-3 bg-emerald-500 hover:bg-emerald-600 text-white rounded-2xl shadow-md shadow-emerald-500/10 active:scale-95 transition-all shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </>
        ) : (
          <div className="text-center p-8">
            <Lock className="w-8 h-8 text-neutral-400 mx-auto mb-2" />
            <p className="text-xs font-bold font-sans">Select a Conversation</p>
            <p className="text-[10px] text-gray-500 mt-1 max-w-[220px] mx-auto">
              Approved requests unlock real-time messaging here.
            </p>
          </div>
        )}
      </GlassCard>
    </div>
  );
}
