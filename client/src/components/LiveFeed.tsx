'use client';

import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { io, Socket } from 'socket.io-client';
import Link from 'next/link';
import { useAuthStore } from '@/store/useAuthStore';

interface FeedItem {
  id: string;
  game: string;
  userId: string | null;
  username: string;
  betAmount: number;
  multiplier: number;
  payout: number;
  isWin: boolean;
  createdAt: string;
  isAnonymous?: boolean;
}

export const LiveFeed = () => {
  const [feed, setFeed] = useState<FeedItem[]>([]);
  const { user } = useAuthStore();
  const isStaff = ['ADMIN', 'MODERATOR', 'TESTER'].includes(user?.role || '');

  useEffect(() => {
    axios.get(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api/game/live-feed`)
      .then(res => setFeed(res.data))
      .catch(console.error);

    const socket = io(process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000');
    
    socket.on('live_feed_update', (data: FeedItem) => {
      setFeed(prev => {
        const newFeed = [data, ...prev];
        if (newFeed.length > 10) newFeed.pop();
        return newFeed;
      });
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  return (
    <div className="w-full mt-12 bg-[#0f212e] rounded-xl border border-[#213743] overflow-hidden">
      <div className="p-4 border-b border-[#213743] bg-[#1a2c38]">
        <h3 className="font-bold text-white flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
          Live Feed
        </h3>
      </div>
      <div className="overflow-x-auto custom-scrollbar">
        <table className="w-full text-left text-sm whitespace-nowrap">
          <thead className="bg-[#1a2c38] text-gray-400 font-mono text-[11px] uppercase tracking-wider">
            <tr>
              <th className="px-6 py-3 font-medium">Game</th>
              <th className="px-6 py-3 font-medium">Player</th>
              <th className="px-6 py-3 font-medium text-right">Bet</th>
              <th className="px-6 py-3 font-medium text-right">Multiplier</th>
              <th className="px-6 py-3 font-medium text-right">Payout</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#213743]">
            {feed.map(item => {
              const showRealName = !item.isAnonymous || isStaff;
              const displayName = item.isAnonymous ? (isStaff ? `Anonymous (${item.username})` : 'Anonymous') : item.username;
              return (
              <tr key={item.id} className="hover:bg-[#1a2c38]/50 transition-colors animate-in fade-in slide-in-from-top-2 duration-300">
                <td className="px-6 py-3 font-bold text-gray-200">{item.game}</td>
                <td className="px-6 py-3">
                  {showRealName && item.userId ? (
                    <Link href={`/user/${item.userId}`} className="font-bold text-[#1475e1] hover:underline transition-colors">
                      {displayName}
                    </Link>
                  ) : (
                    <span className="font-bold text-gray-500">{displayName}</span>
                  )}
                </td>
                <td className="px-6 py-3 font-mono text-right text-gray-300">
                  ${item.betAmount.toLocaleString()}
                </td>
                <td className={`px-6 py-3 font-mono text-right font-bold ${item.multiplier > 1 ? 'text-green-400' : 'text-gray-500'}`}>
                  {item.multiplier.toFixed(2)}x
                </td>
                <td className={`px-6 py-3 font-mono text-right font-bold ${item.isWin ? 'text-green-400' : 'text-gray-500'}`}>
                  ${item.payout.toLocaleString()}
                </td>
              </tr>
              );
            })}
            {feed.length === 0 && (
              <tr>
                <td colSpan={5} className="px-6 py-8 text-center text-gray-500">
                  No bets played yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
