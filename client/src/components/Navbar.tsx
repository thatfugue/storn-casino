"use client";

import React, { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import Link from 'next/link';
import { useAuthStore } from '../store/useAuthStore';
import { useUIStore } from '../store/useUIStore';
import { LoginModal } from './LoginModal';
import { WalletModal } from './WalletModal';
import { SettingsModal } from './SettingsModal';
import { Search, User as UserIcon, Bell, Menu, LogOut, ShieldAlert, UserCog, Check, AlertCircle, Info, XCircle, Wallet, History, MessageSquare, Trophy, Settings } from 'lucide-react';

export const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuthStore();
  const { setMobileMenuOpen, setChatOpen, isChatOpen, isLoginOpen, setLoginOpen } = useUIStore();
  const [isWalletOpen, setWalletOpen] = useState(false);
  const [isSettingsModalOpen, setSettingsModalOpen] = useState(false);
  const [isProfileOpen, setProfileOpen] = useState(false);
  const [isNotiOpen, setNotiOpen] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const notiRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setProfileOpen(false);
      }
      if (notiRef.current && !notiRef.current.contains(event.target as Node)) {
        setNotiOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const fetchNotifications = async () => {
    if (!isAuthenticated) return;
    try {
      const res = await axios.get(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api/user/notifications`, {
        headers: { Authorization: `Bearer ${useAuthStore.getState().token}` }
      });
      setNotifications(res.data);
    } catch (err) { }
  };

  useEffect(() => {
    if (isAuthenticated) {
      fetchNotifications();
      const interval = setInterval(fetchNotifications, 30000);
      return () => clearInterval(interval);
    }
  }, [isAuthenticated]);

  const markAsRead = async () => {
    try {
      await axios.post(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api/user/notifications/read`, {}, {
        headers: { Authorization: `Bearer ${useAuthStore.getState().token}` }
      });
      setNotifications(notifications.map(n => ({ ...n, isRead: true })));
    } catch (err) { }
  };

  const unreadCount = notifications.filter(n => !n.isRead).length;

  const getRoleColor = (role: string) => {
    switch (role) {
      case 'ADMIN': return 'text-red-500';
      case 'TESTER': return 'text-purple-500';
      case 'MODERATOR': return 'text-blue-500';
      default: return 'text-gray-400';
    }
  };

  const renderRoleBadge = (role: string) => {
    if (role === 'ADMIN') {
      return <span className="bg-red-500/20 text-red-500 border border-red-500/30 text-[10px] uppercase font-black tracking-wider px-1.5 py-0.5 rounded-sm shadow-[0_0_8px_rgba(239,68,68,0.2)]">Admin</span>;
    }
    if (role === 'TESTER') {
      return <span className="bg-purple-500/20 text-purple-500 border border-purple-500/30 text-[10px] uppercase font-black tracking-wider px-1.5 py-0.5 rounded-sm shadow-[0_0_8px_rgba(168,85,247,0.2)]">Tester</span>;
    }
    if (role === 'MODERATOR') {
      return <span className="bg-blue-500/20 text-blue-500 border border-blue-500/30 text-[10px] uppercase font-black tracking-wider px-1.5 py-0.5 rounded-sm shadow-[0_0_8px_rgba(59,130,246,0.2)]">Mod</span>;
    }
    return null;
  };

  return (
    <>
      <nav className="w-full bg-[#1a2c38] min-h-[72px] flex items-center justify-between px-2 md:px-6 shrink-0 relative z-40 shadow-[0_4px_20px_rgba(0,0,0,0.4)] border-b border-[#0f212e] safe-top py-2 md:py-0 md:h-[72px]">

        <div className="flex items-center shrink-0 gap-1 md:gap-4">
          <button onClick={() => setMobileMenuOpen(true)} className="hidden text-gray-400 hover:text-white transition p-1">
            <Menu size={24} />
          </button>
          <Link href="/" className="text-white flex items-center gap-1 hover:opacity-80 transition-opacity ml-2">
            <img src="/logo.png" alt="Storn Logo" className="h-8 md:h-12 object-contain drop-shadow-[0_0_8px_rgba(255,255,255,0.1)]" />
          </Link>
        </div>

        {isAuthenticated && user ? (
          <div className="flex-1 flex justify-center items-center shrink min-w-0 px-1 md:px-4">
            <div className="flex items-center bg-[#0f212e] rounded-md shadow-inner h-[44px] md:h-[50px] overflow-hidden border border-[#213743]">
              <div className="px-2 md:px-5 flex flex-col items-end justify-center font-mono font-bold h-full leading-tight py-1">
                <div className="text-white text-[13px] md:text-[17px]">
                  {user.balance.toLocaleString()} <span className="text-yellow-500">$</span>
                </div>
                <div className="text-[9px] md:text-[11px] text-gray-400" title="Xanax Equivalent (1x = $850k)">
                  💊 {(user.balance / 850000).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
              </div>
              <button
                onClick={() => setWalletOpen(true)}
                className="bg-[#1475e1] hover:bg-[#105fb8] text-white font-black px-3 md:px-7 h-full text-[13px] md:text-[16px] transition-colors"
              >
                Wallet
              </button>
            </div>
          </div>
        ) : null}

        <div className="flex items-center justify-end shrink-0 gap-2 md:gap-4">
          {!isAuthenticated || !user ? (
            <>
              <button className="text-white font-bold text-sm hidden md:block">Sign In</button>
              <button
                onClick={() => setLoginOpen(true)}
                className="bg-[#1475e1] hover:bg-[#105fb8] text-white font-bold py-2 px-5 rounded-md text-sm transition-colors"
              >
                Register
              </button>
            </>
          ) : (
            <div className="flex items-center gap-4">

              <div className="flex items-center gap-3">
                <div className="relative hidden md:block">
                  <Link
                    href="/vip-club"
                    className="flex items-center gap-2 bg-[#ffcc00]/10 text-[#ffcc00] border border-[#ffcc00]/20 hover:bg-[#ffcc00]/20 transition px-3 py-1.5 rounded-md font-bold text-sm shadow-[0_0_10px_rgba(255,204,0,0.15)] mr-2"
                  >
                    <Trophy size={16} /> VIP
                  </Link>
                </div>

                <div className="relative hidden md:block">
                  <button
                    onClick={() => setChatOpen(!isChatOpen)}
                    className="text-gray-400 hover:text-white transition relative p-1"
                  >
                    <MessageSquare size={20} />
                  </button>
                </div>

                <div className="relative hidden md:block" ref={notiRef}>
                  <button
                    onClick={() => setNotiOpen(!isNotiOpen)}
                    className="text-gray-400 hover:text-white transition relative p-1"
                  >
                    <Bell size={20} />
                    {unreadCount > 0 && (
                      <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center border border-[#0f212e]">
                        {unreadCount > 9 ? '9+' : unreadCount}
                      </span>
                    )}
                  </button>

                  {isNotiOpen && (
                    <div className="absolute right-0 mt-3 w-80 bg-[#0f212e] border border-[#213743] shadow-2xl rounded-xl overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200 z-50">
                      <div className="p-3 border-b border-[#213743] flex items-center justify-between bg-[#1a2c38]">
                        <h3 className="font-bold text-white text-sm">Notifications</h3>
                        {unreadCount > 0 && (
                          <button onClick={markAsRead} className="text-xs text-[#1475e1] hover:text-white font-bold transition-colors">
                            Mark all as read
                          </button>
                        )}
                      </div>

                      <div className="max-h-[320px] overflow-y-auto">
                        {notifications.length === 0 ? (
                          <div className="p-6 text-center text-gray-500 text-sm">No notifications.</div>
                        ) : (
                          notifications.map(noti => (
                            <div key={noti.id} className={`p-3 border-b border-[#213743] hover:bg-[#1a2c38]/50 transition-colors ${noti.isRead ? 'opacity-60' : 'bg-[#1a2c38]/30'}`}>
                              <div className="flex gap-3">
                                <div className="mt-0.5 shrink-0">
                                  {noti.type === 'SUCCESS' && <Check size={16} className="text-green-500" />}
                                  {noti.type === 'ERROR' && <XCircle size={16} className="text-red-500" />}
                                  {noti.type === 'WARNING' && <AlertCircle size={16} className="text-yellow-500" />}
                                  {noti.type === 'INFO' && <Info size={16} className="text-[#1475e1]" />}
                                </div>
                                <div>
                                  <h4 className={`text-sm font-bold ${!noti.isRead ? 'text-white' : 'text-gray-300'}`}>{noti.title}</h4>
                                  <p className="text-xs text-gray-400 mt-1 leading-relaxed">{noti.message}</p>
                                  <p className="text-[10px] text-gray-500 mt-2 font-mono">{new Date(noti.createdAt).toLocaleString()}</p>
                                </div>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>

                <div className="relative" ref={dropdownRef}>
                  <div
                    onClick={() => setProfileOpen(!isProfileOpen)}
                    className="flex items-center gap-0 md:gap-3 cursor-pointer bg-[#0f212e] hover:bg-[#213743] p-1.5 md:pl-4 md:pr-1.5 md:py-1.5 rounded-full transition-all border border-[#213743] shadow-[0_0_10px_rgba(0,0,0,0.2)]"
                  >
                    <div className="hidden md:flex flex-col items-end leading-none">
                      <div className={`font-black text-[15px] flex items-center gap-1.5 ${getRoleColor(user.role)}`}>
                        {renderRoleBadge(user.role)}
                        <span>{user.username}</span>
                      </div>
                    </div>

                    <div className="w-10 h-10 rounded-full bg-[#1a2c38] flex items-center justify-center border-2 border-[#1475e1] overflow-hidden shadow-[0_0_10px_rgba(20,117,225,0.3)] shrink-0">
                      {user.avatarUrl ? (
                        <img src={user.avatarUrl} alt="avatar" className="w-full h-full object-cover" />
                      ) : (
                        <UserIcon size={18} className="text-gray-400" />
                      )}
                    </div>
                  </div>

                  {isProfileOpen && (
                    <div className="absolute right-0 mt-2 w-64 bg-[#0f212e] border border-[#213743] shadow-2xl rounded-xl overflow-hidden py-2 animate-in fade-in slide-in-from-top-2 duration-200">

                      <div className="px-4 py-3 border-b border-[#213743] flex items-center gap-3">
                        <div className="w-12 h-12 rounded-full bg-[#1a2c38] flex items-center justify-center overflow-hidden shrink-0 border border-[#213743]">
                          {user.avatarUrl ? <img src={user.avatarUrl} alt="avatar" /> : <UserIcon size={24} className="text-gray-400" />}
                        </div>
                        <div className="overflow-hidden">
                          <p className={`font-bold text-base truncate flex items-center gap-2 ${getRoleColor(user.role)}`}>
                            {user.username} {renderRoleBadge(user.role)}
                          </p>
                          <p className="text-xs text-gray-500 font-mono">Torn ID: {user.tornId}</p>
                        </div>
                      </div>

                      <div className="py-2 flex flex-col">
                        <Link href={`/user/${user.id}`} onClick={() => setProfileOpen(false)} className="px-4 py-2 text-sm text-gray-300 hover:bg-[#1a2c38] hover:text-white flex items-center gap-2 transition-colors">
                          <UserCog size={16} /> My Public Profile
                        </Link>
                        <Link href="/profile?tab=transactions" onClick={() => setProfileOpen(false)} className="px-4 py-2 text-sm text-gray-300 hover:bg-[#1a2c38] hover:text-white flex items-center gap-2 transition-colors">
                          <Wallet size={16} /> Transactions
                        </Link>
                        <Link href="/profile?tab=bets" onClick={() => setProfileOpen(false)} className="px-4 py-2 text-sm text-gray-300 hover:bg-[#1a2c38] hover:text-white flex items-center gap-2 transition-colors">
                          <History size={16} /> My Bets
                        </Link>
                        <button onClick={() => { setProfileOpen(false); setSettingsModalOpen(true); }} className="w-full text-left px-4 py-2 text-sm text-gray-300 hover:bg-[#1a2c38] hover:text-white flex items-center gap-2 transition-colors">
                          <Settings size={16} /> Settings
                        </button>

                        {['ADMIN', 'MODERATOR', 'TESTER'].includes(user.role) && (
                          <Link href="/admin" onClick={() => setProfileOpen(false)} className="px-4 py-2 text-sm text-yellow-500 hover:bg-[#1a2c38] hover:text-yellow-400 flex items-center gap-2 transition-colors font-bold">
                            <ShieldAlert size={16} /> Admin Command Center
                          </Link>
                        )}
                      </div>

                      <div className="border-t border-[#213743] pt-2 mt-1">
                        <button
                          onClick={() => { logout(); setProfileOpen(false); }}
                          className="w-full px-4 py-2 text-sm text-red-400 hover:bg-red-500/10 flex items-center gap-2 transition-colors"
                        >
                          <LogOut size={16} /> Sign Out
                        </button>
                      </div>

                    </div>
                  )}

                </div>

              </div>
            </div>
          )}
        </div>
      </nav>

      <LoginModal isOpen={isLoginOpen} onClose={() => setLoginOpen(false)} />
      <WalletModal isOpen={isWalletOpen} onClose={() => setWalletOpen(false)} />
      <SettingsModal isOpen={isSettingsModalOpen} onClose={() => setSettingsModalOpen(false)} />
    </>
  );
};
