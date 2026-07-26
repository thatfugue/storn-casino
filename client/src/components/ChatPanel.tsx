import React, { useState, useEffect, useRef } from 'react';
import io, { Socket } from 'socket.io-client';
import { useAuthStore } from '../store/useAuthStore';
import { useUIStore } from '../store/useUIStore';
import { X, Send, Trash2, MicOff, Ban, MoreVertical, MessageSquare, AlertCircle, Unlock, Lock, Eraser, ShieldCheck } from 'lucide-react';
import axios from 'axios';
import Link from 'next/link';
import { parseMedal } from '@/utils/medals';

let socket: Socket | null = null;

export const ChatPanel = () => {
  const { user, token, updateChatPunishment } = useAuthStore();
  const { isChatOpen, setChatOpen, showToast } = useUIStore();
  const [messages, setMessages] = useState<any[]>([]);
  const [input, setInput] = useState('');
  const [activeTab, setActiveTab] = useState<'general' | 'staff'>('general');
  const [selectedMsgId, setSelectedMsgId] = useState<string | null>(null);
  
  const [miniProfile, setMiniProfile] = useState<any | null>(null);
  const [cooldownLeft, setCooldownLeft] = useState(0);
  const [modModal, setModModal] = useState<{type: 'mute' | 'ban', userId: string, username: string, msgId: string} | null>(null);
  const [modReason, setModReason] = useState('Spamming / Toxicity');
  const [modDuration, setModDuration] = useState(5);

  const [isChatLocked, setIsChatLocked] = useState(false);
  const [globalConfirm, setGlobalConfirm] = useState<'lock' | 'clear' | null>(null);

  const [targetUserStatus, setTargetUserStatus] = useState<{ chatBanned: boolean, muteExpiresAt: Date | null } | null>(null);
  const [loadingModMenu, setLoadingModMenu] = useState(false);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const isStaff = user?.role === 'MODERATOR' || user?.role === 'ADMIN' || user?.role === 'TESTER';

  const [muteTimeLeft, setMuteTimeLeft] = useState<string>('');

  useEffect(() => {
    if (!user?.muteExpiresAt) return;
    
    const interval = setInterval(() => {
      const diff = new Date(user.muteExpiresAt!).getTime() - new Date().getTime();
      if (diff <= 0) {
        updateChatPunishment(false, null, null);
        setMuteTimeLeft('');
        clearInterval(interval);
      } else {
        const minutes = Math.floor(diff / 60000);
        const seconds = Math.floor((diff % 60000) / 1000);
        setMuteTimeLeft(`${minutes}m ${seconds}s`);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [user?.muteExpiresAt, updateChatPunishment]);

  useEffect(() => {
    if (!isChatOpen) return;

    axios.get(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api/chat/history?room=${activeTab}`, {
      headers: { Authorization: `Bearer ${token}` }
    }).then(res => setMessages(res.data)).catch(err => {
      if (err.response?.status === 403 && err.response?.data?.chatBanned) {
        updateChatPunishment(true, null, null);
      }
      console.error(err);
    });

    if (!socket && token) {
      socket = io(process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000', {
        auth: { token }
      });

      socket.on('new_message', (msg) => {
        setMessages(prev => {
          if (prev.find(m => m.id === msg.id)) return prev;
          return [...prev, msg];
        });
      });

      socket.on('message_deleted', ({ messageId }) => {
        setMessages(prev => prev.filter(m => m.id !== messageId));
      });

      socket.on('chat_punishment', (data) => {
        if (data.type === 'ban') {
          updateChatPunishment(true, null, data.reason);
        } else if (data.type === 'mute') {
          updateChatPunishment(false, data.expiresAt, data.reason);
        } else if (data.type === 'unban' || data.type === 'unmute') {
          updateChatPunishment(false, null, null);
        }
      });

      socket.on('chat_error', ({ message }) => {
        showToast(message);
      });

      socket.on('chat_initial_state', ({ isChatLocked }) => {
        setIsChatLocked(isChatLocked);
      });

      socket.on('chat_locked', () => setIsChatLocked(true));
      socket.on('chat_unlocked', () => setIsChatLocked(false));
      socket.on('chat_cleared', () => setMessages([]));

      socket.on('connect_error', (err) => {
        if (err.message.includes('Banned from chat')) {
          updateChatPunishment(true, null, null);
        }
      });
    }

    return () => {
      if (socket && !isChatOpen) {
        socket.disconnect();
        socket = null;
      }
    };
  }, [isChatOpen, activeTab, token, updateChatPunishment, showToast]);

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  const sendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || !socket || user?.chatBanned || (user?.muteExpiresAt && new Date(user.muteExpiresAt) > new Date())) return;
    if (cooldownLeft > 0 && user?.role === 'USER') {
      showToast(`Please wait ${cooldownLeft}s before sending another message.`);
      return;
    }

    socket.emit('send_message', { room: activeTab, content: input });
    setInput('');
    
    if (user?.role === 'USER') {
      setCooldownLeft(3);
      const interval = setInterval(() => {
        setCooldownLeft((prev) => {
          if (prev <= 1) {
            clearInterval(interval);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
  };

  const executePunishment = () => {
    if (!socket || !modModal) return;
    
    if (modModal.type === 'mute') {
      socket.emit('mute_user', { targetUserId: modModal.userId, durationMinutes: modDuration, reason: modReason });
    } else if (modModal.type === 'ban') {
      socket.emit('ban_user', { targetUserId: modModal.userId, reason: modReason });
    }
    
    setModModal(null);
  };

  const handleSimpleModeration = (action: string, targetUserId: string, msgId: string) => {
    if (!socket) return;
    if (action === 'delete') {
      socket.emit('delete_message', { messageId: msgId, room: activeTab });
    } else if (action === 'unmute') {
      socket.emit('unmute_user', { targetUserId });
    } else if (action === 'unban') {
      socket.emit('unban_user', { targetUserId });
    }
    setSelectedMsgId(null);
    setTargetUserStatus(null);
  };

  const openModMenu = async (msgId: string, targetUserId: string) => {
    if (selectedMsgId === msgId) {
      setSelectedMsgId(null);
      setTargetUserStatus(null);
      return;
    }
    setSelectedMsgId(msgId);
    setLoadingModMenu(true);
    try {
      const res = await axios.get(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api/chat/user-status/${targetUserId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setTargetUserStatus(res.data);
    } catch (err) {
      console.error(err);
      setTargetUserStatus({ chatBanned: false, muteExpiresAt: null });
    } finally {
      setLoadingModMenu(false);
    }
  };

  const openMiniProfile = async (targetUserId: string, msgId: string) => {
    if (miniProfile?.msgId === msgId) {
      setMiniProfile(null);
      return;
    }
    
    setMiniProfile({ id: targetUserId, msgId, loading: true });
    try {
      const res = await axios.get(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api/user/profile/${targetUserId}`);
      setMiniProfile({ ...res.data, msgId, loading: false });
    } catch (err) {
      console.error(err);
      setMiniProfile(null);
    }
  };

  const handleGlobalAction = () => {
    if (!socket || !globalConfirm) return;
    if (globalConfirm === 'lock') {
      socket.emit('toggle_chat_lock');
    } else if (globalConfirm === 'clear') {
      socket.emit('clear_chat');
    }
    setGlobalConfirm(null);
  };

  if (!isChatOpen) return null;

  return (
    <>
      <div className="fixed inset-0 bg-black/40 z-[190] md:hidden backdrop-blur-sm transition-opacity" onClick={() => setChatOpen(false)} />

      <div className="fixed bottom-0 left-0 right-0 md:left-auto md:bottom-6 md:right-6 w-full md:w-[360px] h-[65vh] md:h-[550px] bg-[#0f212e] shadow-2xl border-t md:border border-[#213743] rounded-t-3xl md:rounded-2xl z-[200] flex flex-col animate-in slide-in-from-bottom-8 md:slide-in-from-right-8 duration-300 overflow-hidden">
        
        {modModal && (
          <div className="absolute inset-0 bg-black/80 z-[210] flex items-center justify-center p-4">
            <div className="bg-[#1a2c38] w-full rounded-xl border border-[#2f4553] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
              <div className="p-4 border-b border-[#2f4553] flex items-center justify-between">
                <h3 className="text-white font-bold text-sm">
                  {modModal.type === 'mute' ? 'Mute User' : 'Ban User'}: <span className="text-[#1475e1]">{modModal.username}</span>
                </h3>
                <button onClick={() => setModModal(null)} className="text-gray-400 hover:text-white"><X size={16} /></button>
              </div>
              <div className="p-4 space-y-4">
                {modModal.type === 'mute' && (
                  <div>
                    <label className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-1 block">Duration (Minutes)</label>
                    <input 
                      type="number" 
                      value={modDuration} 
                      onChange={(e) => setModDuration(Number(e.target.value))} 
                      className="w-full bg-[#0f212e] text-white rounded px-3 py-2 border border-[#2f4553] focus:border-[#1475e1] focus:outline-none"
                    />
                  </div>
                )}
                <div>
                  <label className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-1 block">Reason</label>
                  <input 
                    type="text" 
                    value={modReason} 
                    onChange={(e) => setModReason(e.target.value)} 
                    className="w-full bg-[#0f212e] text-white rounded px-3 py-2 border border-[#2f4553] focus:border-[#1475e1] focus:outline-none"
                    placeholder="e.g. Spamming, Toxicity"
                  />
                </div>
              </div>
              <div className="p-4 border-t border-[#2f4553] flex gap-2">
                <button onClick={() => setModModal(null)} className="flex-1 py-2 rounded font-bold text-sm text-gray-300 hover:bg-[#2f4553] transition">Cancel</button>
                <button onClick={executePunishment} className={`flex-1 py-2 rounded font-bold text-sm text-white transition ${modModal.type === 'ban' ? 'bg-red-500 hover:bg-red-600' : 'bg-yellow-600 hover:bg-yellow-500'}`}>
                  Confirm
                </button>
              </div>
            </div>
          </div>
        )}

        {globalConfirm && (
          <div className="absolute inset-0 bg-black/80 z-[220] flex items-center justify-center p-4">
            <div className="bg-[#1a2c38] w-full rounded-xl border border-[#2f4553] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
              <div className="p-4 border-b border-[#2f4553] flex items-center justify-between">
                <h3 className="text-white font-bold text-sm">
                  {globalConfirm === 'lock' ? 'Toggle Chat Lock' : 'Clear Chat History'}
                </h3>
              </div>
              <div className="p-6 text-center text-gray-300 text-sm">
                Are you sure you want to {globalConfirm === 'lock' ? (isChatLocked ? 'UNPAUSE' : 'PAUSE') : 'CLEAR'} the global chat?
                {globalConfirm === 'clear' && <p className="text-red-500 font-bold mt-2">This action is irreversible for all connected users.</p>}
              </div>
              <div className="p-4 border-t border-[#2f4553] flex gap-2">
                <button onClick={() => setGlobalConfirm(null)} className="flex-1 py-2 rounded font-bold text-sm text-gray-300 hover:bg-[#2f4553] transition">Cancel</button>
                <button onClick={handleGlobalAction} className={`flex-1 py-2 rounded font-bold text-sm text-white transition ${globalConfirm === 'clear' ? 'bg-red-500 hover:bg-red-600' : 'bg-[#1475e1] hover:bg-[#4392f1]'}`}>
                  Confirm
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between p-4 border-b border-[#213743] bg-[#1a2c38]">
          <div className="flex items-center gap-2 font-bold text-white">
            <MessageSquare size={18} className="text-[#1475e1]" />
            Live Chat
          </div>
          <div className="flex items-center gap-3">
            {['ADMIN', 'TESTER'].includes(user?.role || '') && (
              <>
                <button onClick={() => setGlobalConfirm('clear')} className="text-gray-400 hover:text-red-400 transition tooltip" title="Clear All Chat">
                  <Eraser size={18} />
                </button>
                <button onClick={() => setGlobalConfirm('lock')} className={`transition tooltip ${isChatLocked ? 'text-red-500 hover:text-red-400' : 'text-gray-400 hover:text-white'}`} title={isChatLocked ? "Unlock Chat" : "Lock Chat"}>
                  {isChatLocked ? <Lock size={18} /> : <Unlock size={18} />}
                </button>
                <div className="w-px h-4 bg-[#2f4553] mx-1"></div>
              </>
            )}
            <button onClick={() => setChatOpen(false)} className="text-gray-400 hover:text-white transition">
              <X size={20} />
            </button>
          </div>
        </div>

        {user?.chatBanned ? (
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
            <div className="w-16 h-16 rounded-full bg-red-500/10 flex items-center justify-center mb-4">
              <Ban size={32} className="text-red-500" />
            </div>
            <h3 className="text-red-500 font-bold text-lg mb-2 uppercase tracking-wide">Account Banned</h3>
            <p className="text-gray-400 text-sm leading-relaxed mb-4">
              You have been permanently banned from the chat.
            </p>
            {user.chatPenaltyReason && (
              <div className="bg-[#1a2c38] border border-[#2f4553] rounded-lg p-3 w-full text-left">
                <span className="text-xs text-gray-500 uppercase font-bold block mb-1">Reason for Ban</span>
                <span className="text-sm text-white">{user.chatPenaltyReason}</span>
              </div>
            )}
          </div>
        ) : (
          <>
            {isStaff && (
              <div className="flex border-b border-[#213743]">
                <button 
                  onClick={() => setActiveTab('general')}
                  className={`flex-1 py-3 text-sm font-bold transition-colors ${activeTab === 'general' ? 'text-white border-b-2 border-[#1475e1]' : 'text-gray-500 hover:text-gray-300'}`}
                >
                  General
                </button>
                <button 
                  onClick={() => setActiveTab('staff')}
                  className={`flex-1 py-3 text-sm font-bold transition-colors flex items-center justify-center gap-2 ${activeTab === 'staff' ? 'text-white border-b-2 border-[#1475e1]' : 'text-gray-500 hover:text-gray-300'}`}
                >
                  <AlertCircle size={14} className={activeTab === 'staff' ? 'text-[#1475e1]' : ''} /> Staff
                </button>
              </div>
            )}

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.filter(m => m.room === activeTab && !m.isDeleted).map((msg) => {
                const displayName = msg.user.username;
                const isClickable = true;

                return (
                <div key={msg.id} className="relative group text-sm">
                  <div className="flex items-baseline gap-2">
                    <span className="font-bold flex items-center gap-1">
                      {['ADMIN', 'TESTER'].includes(msg.user.role) && <span className={msg.user.role === 'ADMIN' ? "bg-red-500/20 text-red-500 px-1 rounded text-[10px] leading-none py-0.5" : "bg-purple-500/20 text-purple-500 px-1 rounded text-[10px] leading-none py-0.5"}>{msg.user.role}</span>}
                      {msg.user.role === 'MODERATOR' && <span className="bg-green-500/20 text-green-500 px-1 rounded text-[10px] leading-none py-0.5">MOD</span>}
                      <span className={msg.user.role === 'ADMIN' ? 'text-red-400' : msg.user.role === 'TESTER' ? 'text-purple-400' : msg.user.role === 'MODERATOR' ? 'text-green-400' : 'text-gray-300'}>
                        {isClickable ? (
                          <button onClick={() => openMiniProfile(msg.userId, msg.id)} className="hover:underline text-left">
                            {displayName}
                          </button>
                        ) : (
                          <span className="text-left cursor-default">{displayName}</span>
                        )}
                      </span>
                    </span>
                    <span className="text-gray-500 text-[11px]">
                      {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                    
                    {isStaff && msg.user.id !== 'system' && msg.userId !== user?.id && !(user?.role === 'MODERATOR' && ['ADMIN', 'TESTER'].includes(msg.user.role)) && (
                      <button 
                        onClick={() => openModMenu(msg.id, msg.userId)}
                        className="opacity-0 group-hover:opacity-100 text-gray-500 hover:text-white transition ml-auto"
                      >
                        <MoreVertical size={14} />
                      </button>
                    )}
                  </div>
                  <div className="text-gray-200 mt-1 break-words leading-relaxed">{msg.content}</div>

                  {miniProfile && miniProfile.msgId === msg.id && (
                    <>
                      <div className="fixed inset-0 z-10" onClick={() => setMiniProfile(null)} />
                      <div className="absolute left-0 top-6 bg-[#1a2c38] border border-[#2f4553] rounded-xl shadow-2xl p-4 z-20 w-64 animate-in fade-in zoom-in-95 duration-100">
                        {miniProfile.loading ? (
                          <div className="text-center text-sm text-gray-400 py-4">Loading...</div>
                        ) : (
                          <div className="space-y-3">
                            <div className="flex items-center gap-3 border-b border-[#2f4553] pb-3">
                              <div className="w-10 h-10 rounded-full bg-[#0f212e] border border-[#2f4553] flex items-center justify-center overflow-hidden shrink-0">
                                {miniProfile.avatarUrl ? <img src={miniProfile.avatarUrl} alt="avatar" /> : <span className="text-xl font-bold text-gray-500">{miniProfile.username?.charAt(0)}</span>}
                              </div>
                              <div>
                                <h4 className="font-bold text-white text-sm truncate flex items-center gap-1">
                                  {miniProfile.username}
                                  {['ADMIN', 'MODERATOR', 'TESTER'].includes(miniProfile.role) && <ShieldCheck size={14} className="text-[#1475e1]" />}
                                </h4>
                                <div className="flex flex-col gap-0.5">
                                  <p className="text-xs text-gray-500">Torn ID: {miniProfile.tornId}</p>
                                  {miniProfile.vipTier && miniProfile.vipTier !== 'None' && (
                                    <p className="text-[10px] font-bold uppercase tracking-wider" style={{ color: miniProfile.vipTierColor }}>
                                      VIP: {miniProfile.vipTier}
                                    </p>
                                  )}
                                </div>
                              </div>
                            </div>
                            
                            <div>
                              <span className="text-xs text-gray-500 uppercase font-bold">Medals</span>
                              {miniProfile.medals && miniProfile.medals.length > 0 ? (
                                <div className="flex flex-wrap gap-1 mt-1">
                                  {miniProfile.medals.map((mStr: string, idx: number) => {
                                    const m = parseMedal(mStr);
                                    return (
                                    <span key={idx} style={{ color: m.color, borderColor: `${m.color}30`, backgroundColor: `${m.color}15` }} className="px-2 py-0.5 rounded text-[10px] font-bold border">
                                      {m.name}
                                    </span>
                                    );
                                  })}
                                </div>
                              ) : (
                                <div className="text-xs text-gray-400 mt-1 italic">No medals</div>
                              )}
                            </div>

                            <a href={`/user/${miniProfile.id}`} onClick={() => setChatOpen(false)} className="w-full mt-2 bg-[#1475e1] hover:bg-[#105fb8] text-white text-xs font-bold py-2 rounded flex justify-center transition-colors">
                              View Profile
                            </a>
                          </div>
                        )}
                      </div>
                    </>
                  )}

                  {selectedMsgId === msg.id && (
                    <>
                      <div className="fixed inset-0 z-10" onClick={() => { setSelectedMsgId(null); setTargetUserStatus(null); }} />
                      <div className="absolute right-0 top-6 bg-[#1a2c38] border border-[#2f4553] rounded-xl shadow-2xl p-2 z-20 w-48 animate-in fade-in zoom-in-95 duration-100">
                        <div className="text-xs font-bold text-gray-400 px-2 pb-2 mb-1 border-b border-[#2f4553] uppercase tracking-wider">
                          Moderation
                        </div>
                        
                        {loadingModMenu ? (
                          <div className="px-3 py-2 text-sm text-gray-400 flex items-center justify-center">Loading...</div>
                        ) : (
                          <>
                            <button onClick={() => handleSimpleModeration('delete', msg.userId, msg.id)} className="w-full text-left px-3 py-2 text-sm text-gray-300 hover:text-white hover:bg-[#2f4553] rounded-lg flex items-center gap-3 transition-colors">
                              <Trash2 size={14} className="text-gray-400"/> Delete Message
                            </button>
                            
                            <div className="my-1 border-t border-[#2f4553]"></div>
                            
                            {!targetUserStatus?.chatBanned && (
                              <>
                                {targetUserStatus?.muteExpiresAt && new Date(targetUserStatus.muteExpiresAt) > new Date() ? (
                                  <button onClick={() => handleSimpleModeration('unmute', msg.userId, msg.id)} className="w-full text-left px-3 py-2 text-sm text-gray-300 hover:text-white hover:bg-green-500/20 rounded-lg flex items-center gap-3 transition-colors">
                                    <Unlock size={14} className="text-green-500"/> Unmute User
                                  </button>
                                ) : (
                                  <button onClick={() => { setModModal({type: 'mute', userId: msg.userId, username: msg.user.username, msgId: msg.id}); setSelectedMsgId(null); setTargetUserStatus(null); }} className="w-full text-left px-3 py-2 text-sm text-gray-300 hover:text-white hover:bg-yellow-500/20 rounded-lg flex items-center gap-3 transition-colors">
                                    <MicOff size={14} className="text-yellow-500"/> Mute User...
                                  </button>
                                )}
                                <div className="my-1 border-t border-[#2f4553]"></div>
                              </>
                            )}

                            {targetUserStatus?.chatBanned ? (
                              <button onClick={() => handleSimpleModeration('unban', msg.userId, msg.id)} className="w-full text-left px-3 py-2 text-sm text-gray-300 hover:text-white hover:bg-green-500/20 rounded-lg flex items-center gap-3 transition-colors">
                                <Unlock size={14} className="text-green-500"/> Unban User
                              </button>
                            ) : (
                              <button onClick={() => { setModModal({type: 'ban', userId: msg.userId, username: msg.user.username, msgId: msg.id}); setSelectedMsgId(null); setTargetUserStatus(null); }} className="w-full text-left px-3 py-2 text-sm text-gray-300 hover:text-white hover:bg-red-500/20 rounded-lg flex items-center gap-3 transition-colors">
                                <Ban size={14} className="text-red-500"/> Ban User...
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </>
                  )}
                </div>
              );
            })}
              <div ref={messagesEndRef} />
            </div>

            <div className="p-4 bg-[#1a2c38] border-t border-[#213743]">
              {isChatLocked && user?.role === 'USER' ? (
                <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-3 text-center flex items-center justify-center gap-2">
                  <Lock size={16} className="text-red-500" />
                  <span className="text-sm font-bold text-red-500">
                    Chat is paused by an administrator.
                  </span>
                </div>
              ) : user?.muteExpiresAt ? (
                <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-lg p-3 flex flex-col gap-1 text-center">
                  <div className="flex items-center justify-center gap-2">
                    <AlertCircle size={16} className="text-yellow-500" />
                    <span className="text-sm font-bold text-yellow-500 uppercase tracking-wide">
                      Account Restricted
                    </span>
                  </div>
                  <span className="text-xs text-gray-300 mt-1">
                    {user.chatPenaltyReason ? `Reason: ${user.chatPenaltyReason}` : 'You have been muted.'}
                  </span>
                  <span className="text-xs font-bold text-yellow-600 mt-0.5">
                    Expires in {muteTimeLeft}
                  </span>
                </div>
              ) : (
                <form onSubmit={sendMessage} className="relative">
                  <input 
                    type="text" 
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder={cooldownLeft > 0 && user?.role === 'USER' ? `Wait ${cooldownLeft}s...` : "Say something..."}
                    disabled={cooldownLeft > 0 && user?.role === 'USER'}
                    maxLength={200}
                    className="w-full bg-[#0f212e] text-white border border-[#2f4553] rounded-full py-3 pl-5 pr-12 text-sm focus:outline-none focus:border-[#1475e1] transition-colors disabled:opacity-50"
                  />
                  <button type="submit" disabled={!input.trim() || (cooldownLeft > 0 && user?.role === 'USER')} className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-[#1475e1] text-white rounded-full disabled:opacity-50 disabled:bg-gray-600 hover:bg-[#4392f1] transition-colors shadow-lg">
                    <Send size={16} className="-ml-0.5" />
                  </button>
                </form>
              )}
            </div>
          </>
        )}
      </div>
    </>
  );
};
