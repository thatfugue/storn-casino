"use client";

import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuthStore, User } from '@/store/useAuthStore';
import { 
  ShieldAlert, Activity, Users as UsersIcon, Wallet, 
  Settings, FileText, CheckCircle, XCircle, Loader2, Edit2, Ban, ShieldCheck,
  Bell, Megaphone, Hammer, Search, X, ArrowDownCircle, MessageSquare
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { ConfirmModal } from '@/components/ConfirmModal';
import { parseMedal, Medal } from '@/utils/medals';
import { VIP_TIERS } from '@/utils/vip';

export default function AdminPage() {
  const { user, token, updateBalance, updateUser } = useAuthStore();
  const router = useRouter();
  
  const [activeTab, setActiveTab] = useState<'DASHBOARD' | 'USERS' | 'CHAT_MOD' | 'CASHIER' | 'DEPOSITS' | 'LOGS' | 'SETTINGS' | 'NOTIFICATIONS'>('DASHBOARD');
  const [loading, setLoading] = useState(true);

  const [stats, setStats] = useState({ users: 0, wagered: 0, payouts: 0, deposits: 0, liability: 0, casinoProfit: 0 });
  const [liveFeed, setLiveFeed] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [chatPenalties, setChatPenalties] = useState<any[]>([]);
  const [withdrawals, setWithdrawals] = useState<any[]>([]);
  const [deposits, setDeposits] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [sysSettings, setSysSettings] = useState<any>(null);

  const [editUser, setEditUser] = useState<any>(null);
  const [editAmount, setEditAmount] = useState('');
  const [editReason, setEditReason] = useState('');

  const [confirmData, setConfirmData] = useState<{ isOpen: boolean, title: string, message: string, onConfirm: () => void } | null>(null);

  const [notiTargetType, setNotiTargetType] = useState<'ALL' | 'SPECIFIC'>('ALL');
  const [notiTarget, setNotiTarget] = useState('');
  const [notiType, setNotiType] = useState('INFO');
  const [notiTitle, setNotiTitle] = useState('');
  const [notiMessage, setNotiMessage] = useState('');
  const [sendingNoti, setSendingNoti] = useState(false);

  const [logActionFilter, setLogActionFilter] = useState('');
  const [logActorFilter, setLogActorFilter] = useState('');
  const [logStartDate, setLogStartDate] = useState('');
  const [logEndDate, setLogEndDate] = useState('');
  const [adminUsers, setAdminUsers] = useState<any[]>([]);

  const [accessData, setAccessData] = useState<{ isOpen: boolean, user: any, mode: 'ROLE' | 'PENALTY', role: string, status: string, duration: number, reason: string } | null>(null);

  const [profileData, setProfileData] = useState<{ isOpen: boolean, user: any, medals: Medal[], vipOverride: string } | null>(null);
  const [newMedalName, setNewMedalName] = useState('');
  const [newMedalColor, setNewMedalColor] = useState('#1475e1');

  const [chatPenaltyData, setChatPenaltyData] = useState<{ isOpen: boolean, user: any, action: 'mute' | 'unmute' | 'ban' | 'unban', duration: number, reason: string } | null>(null);

  const [withdrawalConfirmData, setWithdrawalConfirmData] = useState<{ isOpen: boolean, txId: string, action: 'approve' | 'reject', reason: string, tx: any } | null>(null);
  const [processingWithdrawal, setProcessingWithdrawal] = useState(false);

  const [toast, setToast] = useState<{ message: string, type: 'success' | 'error' } | null>(null);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const triggerConfirm = (title: string, message: string, onConfirm: () => void) => {
    setConfirmData({ isOpen: true, title, message, onConfirm });
  };

  useEffect(() => {
    if (user && !['ADMIN', 'MODERATOR', 'TESTER'].includes(user.role)) {
      router.push('/');
      return;
    }
    if (user && token) {
      fetchData();
    }
  }, [user, token, activeTab, logActionFilter, logActorFilter, logStartDate, logEndDate]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const headers = { Authorization: `Bearer ${token}` };
      
      if (activeTab === 'DASHBOARD') {
        const [sRes, lRes] = await Promise.all([
          axios.get(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api/admin/stats`, { headers }),
          axios.get(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api/admin/live-feed`, { headers })
        ]);
        setStats(sRes.data);
        setLiveFeed(lRes.data);
      } 
      else if (activeTab === 'USERS') {
        const uRes = await axios.get(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api/admin/users`, { headers });
        setUsers(uRes.data);
      } else if (activeTab === 'CHAT_MOD') {
        const res = await axios.get(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api/admin/chat-penalties`, { headers });
        setChatPenalties(res.data);
      }
      else if (activeTab === 'CASHIER') {
        const wRes = await axios.get(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api/admin/withdrawals`, { headers });
        setWithdrawals(wRes.data);
      }
      else if (activeTab === 'DEPOSITS') {
        const dRes = await axios.get(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api/admin/deposits`, { headers });
        setDeposits(dRes.data);
      }
      else if (activeTab === 'LOGS') {
        const logRes = await axios.get(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api/admin/logs?actionType=${logActionFilter}&actorId=${logActorFilter}&startDate=${logStartDate}&endDate=${logEndDate}`, { headers });
        setLogs(logRes.data);
        if (adminUsers.length === 0) {
          const uRes = await axios.get(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api/admin/users`, { headers });
          const staff = uRes.data.filter((u: any) => ['ADMIN', 'MODERATOR', 'TESTER'].includes(u.role));
          setAdminUsers(staff);
        }
      }
      else if (activeTab === 'SETTINGS' && ['ADMIN', 'TESTER'].includes(user?.role || '')) {
        const setRes = await axios.get(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api/admin/settings`, { headers });
        setSysSettings(setRes.data);
      }
    } catch (err) {
      console.error('Fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleWithdrawalAction = (txId: string, action: 'approve' | 'reject', tx: any) => {
    setWithdrawalConfirmData({ isOpen: true, txId, action, reason: '', tx });
  };

  const processWithdrawal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!withdrawalConfirmData) return;
    const { txId, action, reason } = withdrawalConfirmData;
    
    if (action === 'reject' && !reason.trim()) {
      showToast('You must provide a reason for rejection.', 'error');
      return;
    }

    setProcessingWithdrawal(true);
    try {
      await axios.post(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api/admin/withdrawals/approve`, { 
        txId, 
        action, 
        rejectReason: reason 
      }, { headers: { Authorization: `Bearer ${token}` } });
      
      setWithdrawals(withdrawals.map(w => w.id === txId ? { 
        ...w, 
        status: action === 'approve' ? 'APPROVED' : 'REJECTED',
        processedBy: user,
        rejectReason: reason
      } : w));
      showToast(`Withdrawal ${action}d successfully`, 'success');
      setWithdrawalConfirmData(null);
    } catch (error: any) { 
      showToast(error.response?.data?.error || 'Failed to process withdrawal', 'error'); 
    } finally {
      setProcessingWithdrawal(false);
    }
  };

  const handleEditBalance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editUser || !['ADMIN', 'TESTER'].includes(user?.role || '')) return;

    triggerConfirm(
      'Confirm Balance Update',
      `Are you sure you want to change ${editUser.username}'s balance to $${Number(editAmount).toLocaleString()}? This action requires your confirmation.`,
      async () => {
        try {
          const res = await axios.post(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api/admin/users/balance`, {
            targetUserId: editUser.id,
            amount: Number(editAmount),
            reason: editReason
          }, { headers: { Authorization: `Bearer ${token}` } });
          
          setUsers(users.map(u => u.id === editUser.id ? { ...u, balance: res.data.newBalance } : u));
          if (user && editUser.id === user.id) {
            updateBalance(res.data.newBalance);
          }
          setEditUser(null);
          setEditAmount('');
          setEditReason('');
          setConfirmData(null);
          showToast('Balance updated successfully', 'success');
        } catch (err: any) { 
          setConfirmData(null);
          showToast(err.response?.data?.error || 'Failed to update balance', 'error'); 
        }
      }
    );
  };

  const handleManageAccessSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessData) return;
    try {
      await axios.post(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api/admin/users/access`, {
        targetUserId: accessData.user.id,
        role: accessData.role,
        status: accessData.status,
        durationHours: accessData.duration,
        reason: accessData.reason
      }, { headers: { Authorization: `Bearer ${token}` } });
      fetchData();
      setAccessData(null);
      showToast('Action logged successfully', 'success');
      fetchData();
    } catch (error: any) {
      showToast(error.response?.data?.error || 'Failed to manage access', 'error');
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profileData) return;
    try {
      const medalsArray = profileData.medals.map(m => JSON.stringify(m));
      await axios.post(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api/admin/user/${profileData.user.id}/profile`, {
        medals: medalsArray,
        vipLevelOverride: profileData.vipOverride
      }, { headers: { Authorization: `Bearer ${token}` } });
      
      if (user && user.id === profileData.user.id) {
        updateUser({
          medals: medalsArray,
          vipLevelOverride: profileData.vipOverride === '' ? null : profileData.vipOverride
        });
      }
      
      setProfileData(null);
      showToast('Profile updated', 'success');
      fetchData();
    } catch (error: any) {
      showToast(error.response?.data?.error || 'Failed to update profile', 'error');
    }
  };

  const handleChatPenaltySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatPenaltyData) return;
    try {
      await axios.post(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api/admin/users/chat-penalty`, {
        targetUserId: chatPenaltyData.user.id || chatPenaltyData.user.userId,
        action: chatPenaltyData.action,
        durationHours: chatPenaltyData.duration,
        reason: chatPenaltyData.reason
      }, { headers: { Authorization: `Bearer ${token}` } });
      
      showToast(`Chat penalty updated successfully!`, 'success');
      setChatPenaltyData(null);
      fetchData();
    } catch (error) {
      showToast('Failed to update chat penalty', 'error');
    }
  };

  const toggleSetting = (key: string, value: boolean) => {
    if (!['ADMIN', 'TESTER'].includes(user?.role || '')) return;
    const actionName = value ? 'ENABLE' : 'DISABLE';
    triggerConfirm('Emergency Settings', `Are you sure you want to ${actionName} ${key}? This will affect all users.`, async () => {
      try {
        await axios.post(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api/admin/settings`, { [key]: value }, { headers: { Authorization: `Bearer ${token}` } });
        setSysSettings({ ...sysSettings, [key]: value });
        setConfirmData(null);
        showToast('Settings updated successfully', 'success');
      } catch (err) { showToast('Failed to update setting', 'error'); setConfirmData(null); }
    });
  };

  const handleSendNotification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (notiTargetType === 'SPECIFIC' && !notiTarget.trim()) {
      showToast('Please enter a target User ID.', 'error');
      return;
    }
    setSendingNoti(true);
    try {
      await axios.post(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api/admin/notification`, {
        targetUserId: notiTargetType === 'ALL' ? 'all' : notiTarget.trim(),
        title: notiTitle,
        message: notiMessage,
        type: notiType
      }, { headers: { Authorization: `Bearer ${token}` } });
      showToast('Notification sent successfully!', 'success');
      setNotiTitle('');
      setNotiMessage('');
      setNotiTarget('');
    } catch (error) {
      showToast('Failed to send notification.', 'error');
    } finally {
      setSendingNoti(false);
    }
  };

  if (!user || !['ADMIN', 'MODERATOR', 'TESTER'].includes(user.role)) {
    return <div className="text-center py-20 text-red-400 font-bold">Unauthorized Area.</div>;
  }

  const TabButton = ({ id, icon: Icon, label }: any) => (
    <button 
      onClick={() => setActiveTab(id)}
      className={`flex items-center justify-center gap-2 px-4 md:px-6 py-3 md:py-4 font-bold border-b-2 transition-colors whitespace-nowrap shrink-0 ${activeTab === id ? 'border-[#1475e1] text-white bg-[#1a2c38]' : 'border-transparent text-gray-400 hover:text-white hover:bg-[#1a2c38]/50'}`}
    >
      <Icon size={18} /> {label}
    </button>
  );

  return (
    <div className="w-full max-w-7xl mx-auto flex flex-col h-full bg-[#0f212e] rounded-xl border border-[#213743] shadow-2xl overflow-hidden">
      
      <div className="bg-[#1a2c38] border-b border-[#213743] p-6 flex justify-between items-center">
        <div className="flex items-center gap-3">
          <ShieldAlert size={32} className={user.role === 'ADMIN' ? 'text-red-500' : user.role === 'TESTER' ? 'text-purple-500' : 'text-blue-500'} />
          <div>
            <h1 className="text-2xl font-black text-white">Casino Command Center</h1>
            <p className="text-sm text-gray-400 font-mono">Logged in as {user.role}</p>
          </div>
        </div>
      </div>

      <div className="flex border-b border-[#213743] shrink-0 bg-[#1a2c38] overflow-x-auto scrollbar-hide">
        <TabButton id="DASHBOARD" icon={Activity} label="Dashboard" />
        <TabButton id="USERS" icon={UsersIcon} label="Users" />
        <TabButton id="CHAT_MOD" icon={MessageSquare} label="Chat Mod" />
        <TabButton id="CASHIER" icon={Wallet} label="Withdrawals" />
        <TabButton id="DEPOSITS" icon={ArrowDownCircle} label="Deposits" />
        <TabButton id="LOGS" icon={FileText} label="Audit Logs" />
        {['ADMIN', 'TESTER'].includes(user.role) && <TabButton id="NOTIFICATIONS" icon={Megaphone} label="Notifications" />}
        {['ADMIN', 'TESTER'].includes(user.role) && <TabButton id="SETTINGS" icon={Settings} label="Settings" />}
      </div>

      <div className="flex-1 overflow-y-auto p-6 relative">
        {loading && <div className="absolute inset-0 bg-[#0f212e]/50 backdrop-blur-sm z-10 flex items-center justify-center"><Loader2 className="animate-spin text-[#1475e1]" size={48} /></div>}

        {activeTab === 'DASHBOARD' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-[#1a2c38] p-5 rounded-lg border border-[#213743]">
                <p className="text-gray-400 text-xs font-bold uppercase">Casino Liability</p>
                <p className="text-2xl font-mono text-yellow-500 font-bold">${stats.liability.toLocaleString()}</p>
              </div>
              <div className="bg-[#1a2c38] p-5 rounded-lg border border-[#213743]">
                <p className="text-gray-400 text-xs font-bold uppercase">Net Profit (PNL)</p>
                <p className={`text-2xl font-mono font-bold ${stats.casinoProfit >= 0 ? 'text-green-400' : 'text-red-500'}`}>${stats.casinoProfit.toLocaleString()}</p>
              </div>
              <div className="bg-[#1a2c38] p-5 rounded-lg border border-[#213743]">
                <p className="text-gray-400 text-xs font-bold uppercase">Total Wagered</p>
                <p className="text-2xl font-mono text-white font-bold">${stats.wagered.toLocaleString()}</p>
              </div>
              <div className="bg-[#1a2c38] p-5 rounded-lg border border-[#213743]">
                <p className="text-gray-400 text-xs font-bold uppercase">Total Users</p>
                <p className="text-2xl font-mono text-[#1475e1] font-bold">{stats.users.toLocaleString()}</p>
              </div>
            </div>

            <h3 className="text-lg font-bold text-white mt-8 mb-4 border-b border-[#213743] pb-2">Live Feed (God View)</h3>
            <div className="space-y-2">
              {liveFeed.map((item, i) => (
                <div key={i} className="bg-[#1a2c38] p-3 rounded grid grid-cols-2 sm:grid-cols-[minmax(180px,250px)_140px_180px_1fr] items-center gap-y-2 gap-x-4 text-sm border border-[#213743]/50">
                  
                  <div className="flex items-center gap-3 col-span-1">
                    <span className={`px-2 py-0.5 rounded text-xs font-bold ${item.feedType === 'GAME' ? 'bg-purple-500/20 text-purple-400' : 'bg-green-500/20 text-green-400'}`}>
                      {item.feedType === 'GAME' ? item.game : item.type}
                    </span>
                    <span className="font-bold text-white truncate">{item.user.username}</span>
                  </div>

                  <div className="text-right text-xs text-gray-500 sm:hidden">
                    {new Date(item.createdAt).toLocaleTimeString()}
                  </div>

                  {item.feedType === 'GAME' ? (
                    <>
                      <span className="text-left text-gray-400 text-xs sm:text-sm col-span-1">Bet: ${item.betAmount.toLocaleString()}</span>
                      <span className={`text-right sm:text-left font-mono font-bold text-xs sm:text-sm col-span-1 ${item.isWin ? 'text-green-400' : 'text-gray-500'}`}>
                        {item.isWin ? `WON $${item.payout.toLocaleString()}` : 'LOST'}
                      </span>
                    </>
                  ) : (
                    <span className="text-left font-mono font-bold text-green-400 text-xs sm:text-sm col-span-2 sm:col-span-2">
                      ${item.amount.toLocaleString()}
                    </span>
                  )}

                  <div className="hidden sm:block text-right text-xs text-gray-500 whitespace-nowrap">
                    {new Date(item.createdAt).toLocaleTimeString()}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'USERS' && (
          <div className="overflow-x-auto w-full">
            <table className="w-full text-left min-w-[700px]">
              <thead className="bg-[#1a2c38] text-gray-400 text-xs uppercase tracking-wider">
                <tr>
                  <th className="p-4">User</th>
                  <th className="p-4">Balance</th>
                  <th className="p-4">Wagered</th>
                  <th className="p-4">Role</th>
                  <th className="p-4">Status</th>
                  {['ADMIN', 'TESTER'].includes(user.role) && <th className="p-4 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#213743]">
                {users.map(u => (
                  <tr key={u.id} className="hover:bg-[#1a2c38]/50 transition-colors">
                      <td className="p-4">
                        <a href={`/user/${u.id}`} target="_blank" rel="noopener noreferrer" className="font-bold text-white hover:text-[#1475e1] hover:underline transition-colors block">
                          {u.username}
                        </a>
                        <p className="text-xs text-gray-500 font-mono">{u.tornId}</p>
                      </td>
                    <td className="p-4 font-mono font-bold text-green-400">${u.balance.toLocaleString()}</td>
                    <td className="p-4 font-mono text-gray-400">${u.totalWagered.toLocaleString()}</td>
                    <td className="p-4">
                      <span className="text-xs font-bold text-gray-300">{u.role}</span>
                    </td>
                    <td className="p-4">
                      <span className={`text-xs font-bold px-2 py-1 rounded ${u.status === 'ACTIVE' ? 'bg-green-500/10 text-green-400' : u.status === 'BANNED' ? 'bg-red-500/10 text-red-500' : 'bg-orange-500/10 text-orange-400'}`}>{u.status}</span>
                    </td>
                    {['ADMIN', 'TESTER'].includes(user.role) && (
                      <td className="p-4 text-right">
                        <div className="flex justify-end gap-2">
                          <button 
                            onClick={() => setEditUser(u)}
                            className="bg-[#1475e1]/20 text-[#1475e1] hover:bg-[#1475e1] hover:text-white p-2 rounded transition"
                            title="Edit Balance"
                          >
                            <Edit2 size={16} />
                          </button>
                          <button 
                            onClick={() => setAccessData({ isOpen: true, user: u, mode: 'ROLE', role: u.role, status: u.status, duration: 0, reason: '' })}
                            className="bg-purple-500/20 text-purple-400 hover:bg-purple-500 hover:text-white p-2 rounded transition"
                            title="Manage Role"
                          >
                            <ShieldCheck size={16} />
                          </button>
                          <button 
                            onClick={() => {
                              const parsedMedals = (u.medals || []).map((m: string) => parseMedal(m));
                              setProfileData({ isOpen: true, user: u, medals: parsedMedals, vipOverride: u.vipLevelOverride || '' });
                            }}
                            className="text-gray-400 hover:text-white transition"
                            title="Edit Profile & Medals"
                          >
                            <FileText size={16} />
                          </button>
                          <button 
                            onClick={() => setAccessData({ isOpen: true, user: u, mode: 'PENALTY', role: u.role, status: u.status, duration: 0, reason: '' })}
                            className="bg-red-500/20 text-red-500 hover:bg-red-500 hover:text-white p-2 rounded transition"
                            title="Manage Penalty / Ban"
                          >
                            <Ban size={16} />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'CHAT_MOD' && (
          <div className="overflow-x-auto w-full">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-white font-bold text-lg">Chat Penalties History</h3>
            </div>
            <table className="w-full text-left min-w-[700px]">
              <thead className="bg-[#1a2c38] text-gray-400 text-xs uppercase tracking-wider">
                <tr>
                  <th className="p-4">User</th>
                  <th className="p-4">Penalty</th>
                  <th className="p-4">Reason</th>
                  <th className="p-4">Status & Details</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#213743]">
                {chatPenalties.map(p => {
                  const isExpired = p.expiresAt && new Date(p.expiresAt) <= new Date();
                  const isActive = p.status === 'ACTIVE' && !isExpired;
                  
                  return (
                    <tr key={p.id} className={`transition-colors ${isActive ? 'bg-[#1a2c38] hover:bg-[#213743]' : 'opacity-50 hover:opacity-75 bg-[#0f212e]'}`}>
                      <td className="p-4">
                        <a href={`/user/${p.user?.id}`} target="_blank" rel="noopener noreferrer" className="font-bold text-white hover:text-[#1475e1] hover:underline transition-colors block">
                          {p.user?.username || 'Unknown User'}
                        </a>
                        <p className="text-xs text-gray-500 font-mono">{p.user?.tornId}</p>
                      </td>
                      <td className="p-4">
                        {p.type === 'BAN' ? (
                          <span className={`px-2 py-1 rounded text-xs font-bold flex items-center w-max gap-1 ${isActive ? 'bg-red-500/20 text-red-500' : 'bg-gray-500/20 text-gray-500'}`}>
                            <Ban size={12}/> {isActive ? 'BANNED' : 'WAS BANNED'}
                          </span>
                        ) : (
                          <span className={`px-2 py-1 rounded text-xs font-bold flex items-center w-max gap-1 ${isActive ? 'bg-yellow-500/20 text-yellow-500' : 'bg-gray-500/20 text-gray-500'}`}>
                            <MessageSquare size={12}/> {isActive ? 'MUTED' : 'WAS MUTED'}
                          </span>
                        )}
                      </td>
                      <td className="p-4 text-gray-300 text-sm">{p.reason || 'N/A'}</td>
                      <td className="p-4 text-gray-400 text-sm">
                        <div className="flex flex-col gap-1">
                          {isActive && <span className="text-green-500 font-bold">ACTIVE</span>}
                          {!isActive && p.status === 'REMOVED' && <span className="text-gray-500 font-bold">REMOVED by {p.remover?.username}</span>}
                          {!isActive && p.status !== 'REMOVED' && isExpired && <span className="text-gray-500 font-bold">EXPIRED</span>}
                          
                          <span className="text-xs">
                            Issued: {new Date(p.issuedAt).toLocaleString()} by {p.issuer?.username}
                          </span>
                          {p.expiresAt && <span className="text-xs">Exp: {new Date(p.expiresAt).toLocaleString()}</span>}
                        </div>
                      </td>
                      <td className="p-4 text-right">
                        {isActive && (
                          <button 
                            onClick={() => setChatPenaltyData({ isOpen: true, user: p.user, action: p.type === 'BAN' ? 'unban' : 'unmute', duration: 0, reason: '' })}
                            className="bg-gray-700 hover:bg-gray-600 text-white px-3 py-1.5 rounded text-xs font-bold transition"
                          >
                            {p.type === 'BAN' ? 'UNBAN' : 'UNMUTE'}
                          </button>
                        )}
                      </td>
                    </tr>
                  )
                })}
                {chatPenalties.length === 0 && (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-gray-500">No chat penalty history found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'CASHIER' && (
          <div className="overflow-x-auto w-full">
            {withdrawals.length === 0 ? (
              <div className="p-12 text-center text-gray-500">No pending withdrawals.</div>
            ) : (
              <table className="w-full text-left min-w-[600px]">
                <thead className="bg-[#1a2c38] text-gray-400 text-xs uppercase tracking-wider">
                  <tr>
                    <th className="p-4">User</th>
                    <th className="p-4">Amount</th>
                    <th className="p-4">Date</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#213743]">
                  {withdrawals.map(tx => (
                    <tr key={tx.id} className={`hover:bg-[#1a2c38]/50 ${tx.status !== 'PENDING' ? 'opacity-50' : ''}`}>
                      <td className="p-4">
                        <a href={`https://www.torn.com/profiles.php?XID=${tx.user.tornId}`} target="_blank" rel="noopener noreferrer" className="font-bold text-white hover:text-[#1475e1] hover:underline transition-colors block">
                          {tx.user.username}
                        </a>
                        <p className="text-xs text-gray-500">{tx.user.tornId}</p>
                      </td>
                      <td className="p-4 font-mono font-bold text-green-400">
                        💊 {(tx.amount / 850000).toLocaleString(undefined, {minimumFractionDigits: 0, maximumFractionDigits: 2})} <span className="text-gray-500 text-xs font-sans ml-1">(${tx.amount.toLocaleString()})</span>
                      </td>
                      <td className="p-4 text-xs text-gray-500">
                        {new Date(tx.createdAt).toLocaleString()}
                        {tx.status !== 'PENDING' && (
                          <div className="mt-1">
                            <span className={`font-bold ${tx.status === 'APPROVED' ? 'text-green-500' : 'text-red-500'}`}>
                              {tx.status}
                            </span>
                            <span className="ml-1 text-gray-400">by {tx.processedBy?.username || 'System'}</span>
                            {tx.rejectReason && <p className="text-gray-400 italic">"{tx.rejectReason}"</p>}
                          </div>
                        )}
                      </td>
                      <td className="p-4 text-right">
                        {tx.status === 'PENDING' ? (
                          <div className="flex justify-end gap-2">
                            <button onClick={() => handleWithdrawalAction(tx.id, 'approve', tx)} className="bg-green-500/20 text-green-400 hover:bg-green-500 hover:text-black p-2 rounded transition"><CheckCircle size={18} /></button>
                            <button onClick={() => handleWithdrawalAction(tx.id, 'reject', tx)} className="bg-red-500/20 text-red-400 hover:bg-red-500 hover:text-white p-2 rounded transition"><XCircle size={18} /></button>
                          </div>
                        ) : (
                          <span className="text-gray-600 font-bold text-xs uppercase">{tx.status}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {activeTab === 'DEPOSITS' && (
          <div className="bg-[#1a2c38] p-4 md:p-6 rounded-xl border border-[#213743]">
            <h3 className="text-lg font-bold text-white mb-6">Recent Auto-Deposits</h3>
            {deposits.length === 0 ? (
              <p className="text-gray-500">No deposits found.</p>
            ) : (
              <div className="overflow-x-auto w-full">
                <table className="w-full text-left min-w-[500px]">
                  <thead>
                  <tr className="text-gray-400 text-xs border-b border-[#213743]">
                    <th className="pb-3">User</th>
                    <th className="pb-3">Amount Deposited</th>
                    <th className="pb-3 text-right">Date & Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#213743]">
                  {deposits.map(tx => (
                    <tr key={tx.id} className="hover:bg-[#1a2c38]/50">
                      <td className="p-4">
                        <a href={`/user/${tx.user.id}`} target="_blank" rel="noopener noreferrer" className="font-bold text-white hover:text-[#1475e1] hover:underline transition-colors block">
                          {tx.user.username}
                        </a>
                        <p className="text-xs text-gray-500">{tx.user.tornId}</p>
                      </td>
                      <td className="p-4 font-mono font-bold text-[#1475e1]">
                        💊 {(tx.amount / 850000).toLocaleString(undefined, {minimumFractionDigits: 0, maximumFractionDigits: 2})} <span className="text-gray-500 text-xs font-sans ml-1">(${tx.amount.toLocaleString()})</span>
                      </td>
                      <td className="p-4 text-xs text-right">
                        <p className="text-gray-500">{new Date(tx.createdAt).toLocaleString()}</p>
                        <span className="inline-block mt-1 bg-green-500/20 text-green-400 px-2 py-1 rounded font-bold uppercase text-[10px]">
                          {tx.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            )}
          </div>
        )}

        {activeTab === 'LOGS' && (
          <div className="space-y-4">
            <div className="flex flex-col md:flex-row gap-4 bg-[#1a2c38] p-4 rounded-lg border border-[#213743]">
              <div className="flex-1">
                <label className="block text-xs font-bold text-gray-400 mb-1">Filter by Admin/Mod</label>
                <select value={logActorFilter} onChange={e => setLogActorFilter(e.target.value)} className="w-full bg-[#0f212e] border border-[#213743] rounded p-2 text-white outline-none">
                  <option value="">All Staff</option>
                  {adminUsers.map(u => (
                    <option key={u.id} value={u.id}>{u.username}</option>
                  ))}
                </select>
              </div>
              <div className="flex-1">
                <label className="block text-xs font-bold text-gray-400 mb-1">Filter by Action</label>
                <select value={logActionFilter} onChange={e => setLogActionFilter(e.target.value)} className="w-full bg-[#0f212e] border border-[#213743] rounded p-2 text-white outline-none">
                  <option value="">All Actions</option>
                  <option value="MANAGE_ACCESS">MANAGE_ACCESS</option>
                  <option value="BALANCE_EDIT">BALANCE_EDIT</option>
                  <option value="ROLE_EDIT">ROLE_EDIT</option>
                  <option value="STATUS_EDIT">STATUS_EDIT</option>
                  <option value="WITHDRAWAL_APPROVE">WITHDRAWAL_APPROVE</option>
                  <option value="WITHDRAWAL_REJECT">WITHDRAWAL_REJECT</option>
                  <option value="SETTINGS_UPDATE">SETTINGS_UPDATE</option>
                  <option value="NOTIFICATION_BROADCAST">NOTIFICATION_BROADCAST</option>
                  <option value="NOTIFICATION_SEND">NOTIFICATION_SEND</option>
                </select>
              </div>
            </div>

            <div className="flex flex-col md:flex-row gap-4 bg-[#1a2c38] p-4 rounded-lg border border-[#213743]">
              <div className="flex-1">
                <label className="block text-xs font-bold text-gray-400 mb-1">Start Date</label>
                <input type="date" value={logStartDate} onChange={e => setLogStartDate(e.target.value)} className="w-full bg-[#0f212e] border border-[#213743] rounded p-2 text-white outline-none focus:border-[#1475e1] transition-colors" />
              </div>
              <div className="flex-1">
                <label className="block text-xs font-bold text-gray-400 mb-1">End Date</label>
                <input type="date" value={logEndDate} onChange={e => setLogEndDate(e.target.value)} className="w-full bg-[#0f212e] border border-[#213743] rounded p-2 text-white outline-none focus:border-[#1475e1] transition-colors" />
              </div>
            </div>

            <div className="space-y-2">
              {logs.length === 0 && <div className="text-gray-500">No logs found.</div>}
            {logs.map(log => (
              <div key={log.id} className="bg-[#1a2c38] p-4 rounded-lg border border-[#213743] flex items-start gap-4">
                <ShieldCheck className="text-gray-500 mt-1 shrink-0" size={20} />
                <div className="flex-1">
                  <p className="text-sm text-white">
                    <span className="font-bold text-[#1475e1]">{log.actor.username}</span> performed 
                    <span className="font-bold text-gray-300 ml-1">{log.actionType}</span>
                    {log.target && <span className="text-gray-400 ml-1">on <span className="font-bold text-white">{log.target.username}</span></span>}
                  </p>
                  <p className="text-sm text-gray-400 mt-1">{log.details}</p>
                </div>
                <div className="text-xs text-gray-600 shrink-0">{new Date(log.createdAt).toLocaleString()}</div>
              </div>
            ))}
            </div>
          </div>
        )}

        {activeTab === 'NOTIFICATIONS' && ['ADMIN', 'TESTER'].includes(user?.role || '') && (
          <div className="max-w-2xl mx-auto mt-2 space-y-4">
            <div className="bg-[#1a2c38] p-5 rounded-xl border border-[#213743] shadow-lg">
              <h3 className="text-xl font-black text-white mb-4 flex items-center gap-2">
                <Megaphone size={24} className="text-[#1475e1]" />
                Send Notification
              </h3>
              
              <form onSubmit={handleSendNotification} className="space-y-3">
                
                <div>
                  <label className="block text-[11px] font-bold text-gray-400 mb-1">Target Audience</label>
                  <div className="flex gap-2">
                    <button 
                      type="button" 
                      onClick={() => setNotiTargetType('ALL')}
                      className={`flex-1 py-2 rounded-lg font-bold border transition-colors ${notiTargetType === 'ALL' ? 'bg-[#1475e1] border-[#1475e1] text-white' : 'bg-[#0f212e] border-[#213743] text-gray-400 hover:border-gray-500'}`}
                    >
                      All Users (Global)
                    </button>
                    <button 
                      type="button" 
                      onClick={() => setNotiTargetType('SPECIFIC')}
                      className={`flex-1 py-2 rounded-lg font-bold border transition-colors ${notiTargetType === 'SPECIFIC' ? 'bg-[#1475e1] border-[#1475e1] text-white' : 'bg-[#0f212e] border-[#213743] text-gray-400 hover:border-gray-500'}`}
                    >
                      Specific User
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  {notiTargetType === 'SPECIFIC' ? (
                    <div>
                      <label className="block text-[11px] font-bold text-gray-400 mb-1">Target Torn ID</label>
                      <input type="text" required value={notiTarget} onChange={e => setNotiTarget(e.target.value)} placeholder="e.g., 12345" className="w-full bg-[#0f212e] border border-[#213743] rounded p-2 text-white outline-none focus:border-[#1475e1] font-mono text-sm" />
                    </div>
                  ) : (
                    <div>
                      <label className="block text-[11px] font-bold text-gray-400 mb-1">Target Torn ID</label>
                      <div className="w-full bg-[#0f212e]/50 border border-[#213743] rounded p-2 text-gray-500 cursor-not-allowed text-sm">Sending to Everyone</div>
                    </div>
                  )}
                  <div>
                    <label className="block text-[11px] font-bold text-gray-400 mb-1">Notification Type</label>
                    <select value={notiType} onChange={e => setNotiType(e.target.value)} className="w-full bg-[#0f212e] border border-[#213743] rounded p-2 text-white outline-none focus:border-[#1475e1] font-bold text-sm">
                      <option value="INFO">INFO (Blue)</option>
                      <option value="SUCCESS">SUCCESS (Green)</option>
                      <option value="WARNING">WARNING (Yellow)</option>
                      <option value="ERROR">ERROR (Red)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-400 mb-1">Title</label>
                  <input type="text" required value={notiTitle} onChange={e => setNotiTitle(e.target.value)} placeholder="e.g., Weekend Bonus!" className="w-full bg-[#0f212e] border border-[#213743] rounded p-2 text-white outline-none focus:border-[#1475e1] text-sm" />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-400 mb-1">Message Content</label>
                  <textarea required value={notiMessage} onChange={e => setNotiMessage(e.target.value)} placeholder="Type the message details here..." className="w-full bg-[#0f212e] border border-[#213743] rounded p-2 text-white outline-none focus:border-[#1475e1] h-20 resize-none text-sm" />
                </div>

                <button type="submit" disabled={sendingNoti} className="w-full bg-[#1475e1] hover:bg-[#105fb8] disabled:bg-gray-700 disabled:text-gray-500 text-white font-black py-3 rounded-lg transition-colors flex items-center justify-center gap-2 text-base mt-2 shadow-[0_4px_15px_rgba(20,117,225,0.3)] hover:shadow-[0_4px_25px_rgba(20,117,225,0.5)]">
                  {sendingNoti ? <Loader2 className="animate-spin" size={20} /> : 'SEND NOTIFICATION'}
                </button>
              </form>
            </div>
          </div>
        )}

        {activeTab === 'SETTINGS' && sysSettings && ['ADMIN', 'TESTER'].includes(user?.role || '') && (
          <div className="max-w-xl space-y-6">
            <div className="bg-[#1a2c38] p-6 rounded-xl border border-[#213743]">
              <h3 className="text-lg font-bold text-white mb-4">Emergency Controls</h3>
              
              <div className="space-y-4">
                <div className="flex items-center justify-between p-3 bg-[#0f212e] rounded border border-red-500/20">
                  <div>
                    <p className="font-bold text-red-400">Maintenance Mode</p>
                    <p className="text-xs text-gray-500">Blocks all non-staff users from logging in or betting.</p>
                  </div>
                  <button onClick={() => toggleSetting('maintenanceMode', !sysSettings.maintenanceMode)} className={`px-4 py-2 rounded font-bold text-sm ${sysSettings.maintenanceMode ? 'bg-red-500 text-white' : 'bg-gray-700 text-gray-300'}`}>
                    {sysSettings.maintenanceMode ? 'ENABLED' : 'DISABLED'}
                  </button>
                </div>

                <div className="flex items-center justify-between p-3 bg-[#0f212e] rounded border border-orange-500/20">
                  <div>
                    <p className="font-bold text-orange-400">Pause Withdrawals</p>
                    <p className="text-xs text-gray-500">Users cannot request new withdrawals.</p>
                  </div>
                  <button onClick={() => toggleSetting('withdrawalsPaused', !sysSettings.withdrawalsPaused)} className={`px-4 py-2 rounded font-bold text-sm ${sysSettings.withdrawalsPaused ? 'bg-orange-500 text-white' : 'bg-gray-700 text-gray-300'}`}>
                    {sysSettings.withdrawalsPaused ? 'PAUSED' : 'ACTIVE'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

      </div>

      {editUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <form onSubmit={handleEditBalance} className="bg-[#0f212e] w-full max-w-sm rounded-xl border border-[#213743] p-6 relative">
            <h3 className="text-lg font-bold text-white mb-4">Add/Remove Balance</h3>
            <p className="text-sm text-gray-400 mb-4">Target: <span className="font-bold text-white">{editUser.username}</span> (Current: ${Math.floor(Number(editUser.balance)).toLocaleString()})</p>
            
            <div className="space-y-4">
              <div>
                <label className="block text-xs text-gray-400 mb-1">Amount to Add (use negative to remove)</label>
                <input type="number" required value={editAmount} onChange={e => setEditAmount(e.target.value)} className="w-full bg-[#1a2c38] border border-[#213743] rounded p-2 text-white outline-none" />
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1">Reason (required for Audit Log)</label>
                <input type="text" required value={editReason} onChange={e => setEditReason(e.target.value)} className="w-full bg-[#1a2c38] border border-[#213743] rounded p-2 text-white outline-none" />
              </div>
            </div>

            <div className="flex gap-2 mt-6">
              <button type="button" onClick={() => setEditUser(null)} className="flex-1 bg-gray-700 text-white p-2 rounded font-bold hover:bg-gray-600">Cancel</button>
              <button type="submit" className="flex-1 bg-[#1475e1] text-white p-2 rounded font-bold hover:bg-[#105fb8]">Apply</button>
            </div>
          </form>
        </div>
      )}

      {accessData && accessData.isOpen && (
        <div className="fixed inset-0 bg-[#0f212e]/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#1a2c38] border border-[#213743] rounded-2xl p-6 w-full max-w-md shadow-2xl relative">
            <button onClick={() => setAccessData(null)} className="absolute top-4 right-4 text-gray-500 hover:text-white"><X size={20}/></button>
            <h3 className="text-xl font-black text-white mb-6 flex items-center gap-2">
              {accessData.mode === 'ROLE' ? <ShieldCheck size={24} className="text-purple-500"/> : <Ban size={24} className="text-red-500"/>} 
              {accessData.mode === 'ROLE' ? 'Manage Role' : 'Manage Penalty'}
            </h3>
            
            <form onSubmit={handleManageAccessSubmit} className="space-y-4">
              {accessData.mode === 'ROLE' ? (
                <div>
                  <label className="block text-xs font-bold text-gray-400 mb-2">Role</label>
                  <select value={accessData.role} onChange={e => setAccessData({...accessData, role: e.target.value})} className="w-full bg-[#0f212e] border border-[#213743] rounded p-3 text-white outline-none font-bold">
                    <option value="USER">USER</option>
                    <option value="MODERATOR">MODERATOR</option>
                    <option value="ADMIN">ADMIN</option>
                    <option value="TESTER">TESTER</option>
                  </select>
                </div>
              ) : (
                <>
                  <div>
                    <label className="block text-xs font-bold text-gray-400 mb-2">Status</label>
                    <select value={accessData.status} onChange={e => setAccessData({...accessData, status: e.target.value})} className="w-full bg-[#0f212e] border border-[#213743] rounded p-3 text-white outline-none font-bold">
                      <option value="ACTIVE">ACTIVE</option>
                      <option value="RESTRICTED">RESTRICTED</option>
                      <option value="BANNED">BANNED</option>
                    </select>
                  </div>

                  {(accessData.status === 'BANNED' || accessData.status === 'RESTRICTED') && (
                    <>
                      <div>
                        <label className="block text-xs font-bold text-gray-400 mb-2">Duration (Hours)</label>
                        <select value={accessData.duration} onChange={e => setAccessData({...accessData, duration: Number(e.target.value)})} className="w-full bg-[#0f212e] border border-[#213743] rounded p-3 text-white outline-none font-bold">
                          <option value={0}>Permanent (Süresiz)</option>
                          <option value={1}>1 Hour</option>
                          <option value={24}>24 Hours</option>
                          <option value={168}>7 Days</option>
                          <option value={720}>30 Days</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-gray-400 mb-2">Reason</label>
                        <input type="text" value={accessData.reason} onChange={e => setAccessData({...accessData, reason: e.target.value})} placeholder="e.g. Bug abuse" required className="w-full bg-[#0f212e] border border-[#213743] rounded p-3 text-white outline-none focus:border-red-500" />
                      </div>
                    </>
                  )}
                </>
              )}

              <button type="submit" className={`w-full py-3 text-white font-black rounded-lg transition-colors mt-6 ${accessData.mode === 'ROLE' ? 'bg-purple-600 hover:bg-purple-500' : 'bg-red-600 hover:bg-red-500'}`}>
                {accessData.mode === 'ROLE' ? 'Update Role' : 'Apply Penalty'}
              </button>
            </form>
          </div>
        </div>
      )}

      {profileData?.isOpen && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-[#0f212e] w-full max-w-md rounded-2xl border border-[#213743] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-[#213743] flex items-center justify-between bg-[#1a2c38]">
              <h2 className="text-xl font-black text-white italic tracking-tighter flex items-center gap-2">
                <FileText className="text-yellow-500" /> 
                Edit Profile: {profileData.user.username}
              </h2>
              <button onClick={() => setProfileData(null)} className="text-gray-400 hover:text-white transition">
                <X size={24} />
              </button>
            </div>

            <form onSubmit={handleUpdateProfile} className="p-6 space-y-6">
              <div>
                <label className="block text-sm font-bold text-gray-400 mb-2">Medals</label>
                
                <div className="flex flex-wrap gap-2 mb-4">
                  {profileData.medals.map((m, idx) => (
                    <span key={idx} style={{ color: m.color, borderColor: `${m.color}50`, backgroundColor: `${m.color}15` }} className="px-3 py-1.5 border text-xs font-bold rounded-full flex items-center gap-2">
                      {m.name}
                      <button type="button" onClick={() => {
                        const newMedals = [...profileData.medals];
                        newMedals.splice(idx, 1);
                        setProfileData({ ...profileData, medals: newMedals });
                      }} className="hover:text-red-500"><X size={12}/></button>
                    </span>
                  ))}
                  {profileData.medals.length === 0 && <span className="text-gray-500 text-xs italic">No medals</span>}
                </div>

                <div className="flex gap-2">
                  <input 
                    type="text" 
                    value={newMedalName}
                    onChange={e => setNewMedalName(e.target.value)}
                    placeholder="New Medal Name"
                    className="flex-1 bg-[#1a2c38] text-white rounded-lg px-3 py-2 outline-none focus:ring-1 focus:ring-[#1475e1] border border-[#213743] text-sm"
                  />
                  <input 
                    type="color" 
                    value={newMedalColor}
                    onChange={e => setNewMedalColor(e.target.value)}
                    className="w-10 h-10 rounded-lg cursor-pointer bg-transparent border-0"
                  />
                  <button 
                    type="button"
                    onClick={() => {
                      if (!newMedalName.trim()) return;
                      setProfileData({ ...profileData, medals: [...profileData.medals, { name: newMedalName.trim(), color: newMedalColor }] });
                      setNewMedalName('');
                    }}
                    className="bg-[#1475e1] hover:bg-[#105fb8] text-white px-4 py-2 rounded-lg font-bold text-sm transition-colors"
                  >
                    Add
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-400 mb-2">VIP Level Override (optional)</label>
                <select 
                  value={profileData.vipOverride}
                  onChange={e => setProfileData({ ...profileData, vipOverride: e.target.value })}
                  className="w-full bg-[#1a2c38] text-white rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-[#1475e1] border border-[#213743] transition-all font-mono"
                >
                  <option value="">Automatic (Based on wager)</option>
                  {VIP_TIERS.map(t => (
                    <option key={t.name} value={t.name}>{t.name}</option>
                  ))}
                </select>
                <p className="text-xs text-gray-500 mt-1">Select "Automatic" to calculate VIP level dynamically based on total wagered.</p>
              </div>

              <div className="pt-4 flex gap-3">
                <button 
                  type="button" 
                  onClick={() => setProfileData(null)}
                  className="flex-1 py-3 font-bold rounded-xl text-gray-400 hover:bg-[#1a2c38] transition border border-[#213743]"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="flex-1 bg-yellow-500 hover:bg-yellow-400 text-[#0f212e] py-3 font-black rounded-xl transition-all shadow-lg"
                >
                  Save Profile
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {chatPenaltyData && chatPenaltyData.isOpen && (
        <div className="fixed inset-0 bg-[#0f212e]/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#1a2c38] border border-[#213743] rounded-2xl p-6 w-full max-w-md shadow-2xl relative">
            <button onClick={() => setChatPenaltyData(null)} className="absolute top-4 right-4 text-gray-500 hover:text-white"><X size={20}/></button>
            <h3 className="text-xl font-black text-white mb-6 flex items-center gap-2">
              {chatPenaltyData.action === 'unmute' ? <MessageSquare size={24} className="text-yellow-500"/> : chatPenaltyData.action === 'unban' ? <Ban size={24} className="text-red-500"/> : <ShieldCheck size={24} className="text-purple-500"/>} 
              Manage Chat Penalty
            </h3>
            
            <p className="text-sm text-gray-400 mb-6">
              You are about to <strong className={`font-bold ${chatPenaltyData.action === 'unban' ? 'text-red-500' : 'text-yellow-500'} uppercase`}>{chatPenaltyData.action}</strong> user <strong className="text-white">{chatPenaltyData.user.username}</strong>.
            </p>

            <form onSubmit={handleChatPenaltySubmit} className="space-y-4">
              <button type="submit" className={`w-full py-3 text-white font-black rounded-lg transition-colors mt-6 ${chatPenaltyData.action === 'unban' ? 'bg-red-600 hover:bg-red-500' : 'bg-yellow-600 hover:bg-yellow-500'}`}>
                Confirm {chatPenaltyData.action.toUpperCase()}
              </button>
            </form>
          </div>
        </div>
      )}

      {withdrawalConfirmData && withdrawalConfirmData.isOpen && (
        <div className="fixed inset-0 bg-[#0f212e]/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#1a2c38] border border-[#213743] rounded-2xl p-6 w-full max-w-md shadow-2xl relative">
            <button onClick={() => !processingWithdrawal && setWithdrawalConfirmData(null)} className="absolute top-4 right-4 text-gray-500 hover:text-white"><X size={20}/></button>
            <h3 className="text-xl font-black text-white mb-4 flex items-center gap-2">
              {withdrawalConfirmData.action === 'approve' ? <CheckCircle className="text-green-500" /> : <XCircle className="text-red-500" />}
              {withdrawalConfirmData.action === 'approve' ? 'Approve Withdrawal' : 'Reject Withdrawal'}
            </h3>
            <p className="text-sm text-gray-400 mb-6">
              Are you sure you want to {withdrawalConfirmData.action} the withdrawal of <strong className="text-white">${withdrawalConfirmData.tx.amount.toLocaleString()}</strong> for user <strong className="text-white">{withdrawalConfirmData.tx.user.username}</strong>?
            </p>

            <form onSubmit={processWithdrawal} className="space-y-4">
              {withdrawalConfirmData.action === 'reject' && (
                <div>
                  <label className="block text-xs font-bold text-gray-400 mb-2">Rejection Reason (Required)</label>
                  <input 
                    type="text" 
                    value={withdrawalConfirmData.reason} 
                    onChange={e => setWithdrawalConfirmData({ ...withdrawalConfirmData, reason: e.target.value })} 
                    placeholder="e.g. Invalid account, suspected multi..." 
                    className="w-full bg-[#0f212e] border border-[#213743] rounded p-3 text-white outline-none focus:border-red-500"
                    required={withdrawalConfirmData.action === 'reject'}
                  />
                </div>
              )}
              <div className="flex gap-3 mt-6">
                <button type="button" onClick={() => setWithdrawalConfirmData(null)} disabled={processingWithdrawal} className="flex-1 py-3 bg-[#0f212e] text-white font-bold rounded-lg transition-colors hover:bg-gray-800 disabled:opacity-50">Cancel</button>
                <button type="submit" disabled={processingWithdrawal} className={`flex-1 py-3 text-white font-black rounded-lg transition-colors disabled:opacity-50 flex justify-center items-center gap-2 ${withdrawalConfirmData.action === 'approve' ? 'bg-green-600 hover:bg-green-500' : 'bg-red-600 hover:bg-red-500'}`}>
                  {processingWithdrawal ? <Loader2 size={18} className="animate-spin" /> : 'Confirm'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {confirmData && (
        <ConfirmModal 
          isOpen={confirmData.isOpen} 
          title={confirmData.title} 
          message={confirmData.message} 
          onConfirm={confirmData.onConfirm} 
          onCancel={() => setConfirmData(null)} 
        />
      )}

      {toast && (
        <div className={`fixed top-6 right-6 z-[9999] px-6 py-4 rounded-xl font-bold text-sm shadow-2xl animate-in fade-in slide-in-from-top-4 flex items-center gap-3 ${toast.type === 'success' ? 'bg-green-500 text-white' : 'bg-red-500 text-white'}`}>
          {toast.type === 'success' ? <CheckCircle size={20} /> : <XCircle size={20} />}
          {toast.message}
        </div>
      )}

    </div>
  );
}
