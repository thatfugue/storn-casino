'use client';

import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useAuthStore } from '@/store/useAuthStore';
import { useParams } from 'next/navigation';
import { getVipInfo, VipTier } from '@/utils/vip';
import { ShieldAlert, Trophy, CircleDollarSign, History, Clock } from 'lucide-react';
import { parseMedal } from '@/utils/medals';
import Link from 'next/link';

export default function PublicProfile() {
  const { id } = useParams();
  const { user: currentUser } = useAuthStore();
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    axios.get(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api/user/profile/${id}`, {
      headers: { Authorization: `Bearer ${useAuthStore.getState().token}` }
    })
      .then(res => {
        setProfile(res.data);
      })
      .catch(err => {
        console.error(err);
      })
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="p-10 text-center text-white">Loading...</div>;
  if (!profile) return <div className="p-10 text-center text-red-500">User not found or in anonymous mode.</div>;

  const isStaff = currentUser && ['ADMIN', 'MODERATOR', 'TESTER'].includes(currentUser.role);
  const isTargetStaff = ['ADMIN', 'MODERATOR', 'TESTER'].includes(profile.role);
  const vipInfo = getVipInfo(profile.totalWagered || 0, profile.vipLevelOverride);

  return (
    <div className="w-full max-w-[1200px] mx-auto space-y-6 pb-12">
      
      <div className="bg-[#0f212e] rounded-2xl border border-[#213743] shadow-2xl overflow-hidden">
        <div className="h-32 md:h-48 bg-gradient-to-r from-[#1475e1]/40 to-[#1a2c38] relative">
          <div className="absolute inset-0 bg-black/20" />
        </div>
        
        <div className="px-6 md:px-10 pb-8 flex flex-col md:flex-row gap-6 items-start relative">
          <div className="-mt-16 md:-mt-24 w-32 h-32 md:w-48 md:h-48 rounded-2xl border-4 border-[#0f212e] bg-[#1a2c38] overflow-hidden shadow-xl z-10 flex shrink-0 items-center justify-center">
            {profile.avatarUrl ? (
              <img src={profile.avatarUrl} alt="avatar" className="w-full h-full object-cover" />
            ) : (
              <div className="text-gray-500 font-bold text-6xl">{profile.username.charAt(0)}</div>
            )}
          </div>

          <div className="flex-1 pt-2 w-full">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h1 className="text-3xl font-black text-white flex items-center gap-3">
                  {profile.username}
                  {isTargetStaff && <ShieldAlert className="text-yellow-500" size={24} />}
                </h1>
                <p className="text-gray-400 font-mono mt-1">ID: {profile.tornId || profile.id}</p>
                <div className="flex gap-2 mt-3 flex-wrap">
                  <span className="bg-[#1a2c38] border border-[#213743] px-3 py-1 rounded text-xs font-bold text-gray-300">
                    Joined: {new Date(profile.createdAt).toLocaleDateString()}
                  </span>
                  {profile.tornId && (
                    <a href={`https://www.torn.com/profiles.php?XID=${profile.tornId}`} target="_blank" rel="noopener noreferrer" className="bg-[#1475e1] hover:bg-[#105fb8] text-white px-3 py-1 rounded text-xs font-bold transition-colors shadow-lg">
                      Torn Profile
                    </a>
                  )}
                </div>
              </div>

              <div 
                className="px-6 py-4 rounded-xl border flex flex-col items-center justify-center shrink-0 min-w-[160px]"
                style={{ borderColor: vipInfo.currentTier.color, backgroundColor: `${vipInfo.currentTier.color}15` }}
              >
                <span className="text-xs uppercase font-bold text-gray-400 mb-1">VIP Rank</span>
                <span className="text-xl font-black flex items-center gap-2" style={{ color: vipInfo.currentTier.color }}>
                  <Trophy size={20} /> {vipInfo.currentTier.name}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        <div className="space-y-6">
          <div className="bg-[#0f212e] rounded-xl border border-[#213743] p-6 shadow-lg">
            <h3 className="font-bold text-white mb-4 flex items-center gap-2 border-b border-[#213743] pb-2">
              <CircleDollarSign className="text-yellow-500" size={18} /> Profile Stats
            </h3>
            
            {profile.hideProfileStats && isStaff && (
              <div className="bg-[#1475e1]/10 border border-[#1475e1]/30 text-[#1475e1] text-xs p-3 rounded mb-4 flex gap-2 items-start">
                <ShieldAlert size={16} className="shrink-0 mt-0.5" />
                <span>This user's stats are hidden, but you can see them because you are an admin/moderator.</span>
              </div>
            )}

            {profile.hideProfileStats && !isStaff ? (
              <div className="text-center py-6 text-gray-500 text-sm">
                <Clock className="mx-auto mb-2 opacity-50" size={24} />
                Stats are hidden.
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex justify-between items-center bg-[#1a2c38] p-3 rounded border border-[#213743]">
                  <span className="text-gray-400 text-sm font-medium">Total Wagered</span>
                  <span className="text-white font-mono font-bold">${(profile.totalWagered || 0).toLocaleString()}</span>
                </div>
              </div>
            )}
          </div>

          <div className="bg-[#0f212e] rounded-xl border border-[#213743] p-6 shadow-lg">
            <h3 className="font-bold text-white mb-4 flex items-center gap-2 border-b border-[#213743] pb-2">
              <Trophy className="text-[#1475e1]" size={18} /> Medals
            </h3>
            
            {profile.medals && profile.medals.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {profile.medals.map((mStr: string, i: number) => {
                  const m = parseMedal(mStr);
                  return (
                  <span key={i} style={{ color: m.color, borderColor: `${m.color}50`, backgroundColor: `${m.color}15` }} className="px-3 py-1.5 border text-xs font-bold rounded-full">
                    {m.name}
                  </span>
                  );
                })}
              </div>
            ) : (
              <p className="text-gray-500 text-sm italic">No medals yet.</p>
            )}
          </div>
        </div>

        <div className="md:col-span-2">
          <div className="bg-[#0f212e] rounded-xl border border-[#213743] shadow-lg overflow-hidden flex flex-col h-full">
            <div className="p-6 border-b border-[#213743] bg-[#1a2c38]">
              <h3 className="font-bold text-white flex items-center gap-2">
                <History className="text-green-500" size={18} /> Last Bets
              </h3>
            </div>
            
            <div className="flex-1 p-0">
              {profile.hideProfileStats && !isStaff ? (
                <div className="text-center py-20 text-gray-500">
                  <div className="mx-auto w-16 h-16 bg-[#1a2c38] rounded-full flex items-center justify-center mb-4">
                    <ShieldAlert size={24} className="opacity-50" />
                  </div>
                  History is hidden.
                </div>
              ) : (
                profile.lastBets && profile.lastBets.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm whitespace-nowrap">
                      <thead className="bg-[#1a2c38]/50 text-gray-400 font-mono text-[10px] uppercase">
                        <tr>
                          <th className="px-4 py-3 font-medium">Game</th>
                          <th className="px-4 py-3 font-medium text-right">Bet</th>
                          <th className="px-4 py-3 font-medium text-right">Multiplier</th>
                          <th className="px-4 py-3 font-medium text-right">Payout</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#213743]">
                        {profile.lastBets.map((bet: any) => (
                          <tr key={bet.id} className="hover:bg-[#1a2c38] transition-colors">
                            <td className="px-4 py-3 font-bold text-gray-300">{bet.game}</td>
                            <td className="px-4 py-3 font-mono text-right text-gray-400">${bet.betAmount.toLocaleString()}</td>
                            <td className={`px-4 py-3 font-mono text-right font-bold ${bet.multiplier > 1 ? 'text-green-400' : 'text-gray-500'}`}>
                              {bet.multiplier.toFixed(2)}x
                            </td>
                            <td className={`px-4 py-3 font-mono text-right font-bold ${bet.isWin ? 'text-green-400' : 'text-gray-500'}`}>
                              ${bet.payout.toLocaleString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="text-center py-20 text-gray-500">
                    No bets found.
                  </div>
                )
              )}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
