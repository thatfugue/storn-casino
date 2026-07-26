"use client";

import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useSearchParams } from 'next/navigation';
import { useAuthStore } from '@/store/useAuthStore';
import { Wallet, History, AlertCircle, CheckCircle, Clock } from 'lucide-react';

export default function ProfilePage() {
  const searchParams = useSearchParams();
  const initialTab = searchParams.get('tab') || 'transactions';
  
  const { user, isAuthenticated, token } = useAuthStore();
  const [activeTab, setActiveTab] = useState(initialTab);
  
  const [transactions, setTransactions] = useState<any[]>([]);
  const [bets, setBets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setActiveTab(searchParams.get('tab') || 'transactions');
  }, [searchParams]);

  useEffect(() => {
    if (isAuthenticated && token) {
      fetchData();
    }
  }, [isAuthenticated, token, activeTab]);

  const fetchData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'transactions') {
        const res = await axios.get(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api/user/transactions`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setTransactions(res.data);
      } else {
        const res = await axios.get(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api/user/history`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setBets(res.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (!isAuthenticated || !user) {
    return <div className="p-8 text-center text-white">Please log in to view this page.</div>;
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="bg-[#0f212e] rounded-xl border border-[#213743] overflow-hidden shadow-xl">
        
        <div className="p-8 border-b border-[#213743] flex items-center gap-6">
          <div className="w-20 h-20 bg-[#1a2c38] rounded-full flex items-center justify-center overflow-hidden border-2 border-[#1475e1] shadow-[0_0_15px_rgba(20,117,225,0.3)]">
            {user.avatarUrl ? (
              <img src={user.avatarUrl} alt="avatar" className="w-full h-full object-cover" />
            ) : (
              <span className="text-3xl">🧑</span>
            )}
          </div>
          <div>
            <h1 className="text-3xl font-black text-white">{user.username}</h1>
            <p className="text-gray-400 font-mono mt-1">Torn ID: {user.tornId}</p>
          </div>
        </div>

        <div className="flex border-b border-[#213743] bg-[#1a2c38]">
          <button 
            onClick={() => setActiveTab('transactions')}
            className={`flex items-center gap-2 px-6 py-4 font-bold transition-colors ${activeTab === 'transactions' ? 'border-b-2 border-[#1475e1] text-white' : 'text-gray-400 hover:text-white'}`}
          >
            <Wallet size={18} /> My Logs
          </button>
          <button 
            onClick={() => setActiveTab('bets')}
            className={`flex items-center gap-2 px-6 py-4 font-bold transition-colors ${activeTab === 'bets' ? 'border-b-2 border-[#1475e1] text-white' : 'text-gray-400 hover:text-white'}`}
          >
            <History size={18} /> My Bets
          </button>
        </div>

        <div className="p-6">
          {loading ? (
            <div className="text-center py-12 text-gray-400">Loading your data...</div>
          ) : (
            <>
              {activeTab === 'transactions' && (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#213743] text-gray-400 text-sm font-bold uppercase tracking-wider">
                        <th className="p-3">Date</th>
                        <th className="p-3">Type</th>
                        <th className="p-3">Amount</th>
                        <th className="p-3">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {transactions.length === 0 ? (
                        <tr><td colSpan={4} className="p-8 text-center text-gray-500">No transactions found.</td></tr>
                      ) : (
                        transactions.map(tx => (
                          <tr key={tx.id} className="border-b border-[#213743]/50 hover:bg-[#1a2c38] transition-colors text-sm text-gray-300">
                            <td className="p-3 font-mono">{new Date(tx.createdAt).toLocaleString()}</td>
                            <td className="p-3 font-bold">{tx.type}</td>
                            <td className="p-3 font-mono font-bold text-white">${tx.amount.toLocaleString()}</td>
                            <td className="p-3">
                              <span className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-xs font-bold uppercase ${
                                (tx.status === 'COMPLETED' || tx.status === 'APPROVED') ? 'bg-green-500/20 text-green-500' : 
                                tx.status === 'PENDING' ? 'bg-yellow-500/20 text-yellow-500' : 'bg-red-500/20 text-red-500'
                              }`}>
                                {(tx.status === 'COMPLETED' || tx.status === 'APPROVED') && <CheckCircle size={12} />}
                                {tx.status === 'PENDING' && <Clock size={12} />}
                                {tx.status === 'REJECTED' && <AlertCircle size={12} />}
                                {tx.status}
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              )}

              {activeTab === 'bets' && (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#213743] text-gray-400 text-sm font-bold uppercase tracking-wider">
                        <th className="p-3">Game</th>
                        <th className="p-3">Time</th>
                        <th className="p-3">Bet Amount</th>
                        <th className="p-3">Multiplier</th>
                        <th className="p-3">Payout</th>
                      </tr>
                    </thead>
                    <tbody>
                      {bets.length === 0 ? (
                        <tr><td colSpan={5} className="p-8 text-center text-gray-500">No game history found.</td></tr>
                      ) : (
                        bets.map(bet => (
                          <tr key={bet.id} className="border-b border-[#213743]/50 hover:bg-[#1a2c38] transition-colors text-sm text-gray-300">
                            <td className="p-3 font-bold text-white uppercase italic tracking-tighter">Mines</td>
                            <td className="p-3 font-mono text-gray-500">{new Date(bet.createdAt).toLocaleString()}</td>
                            <td className="p-3 font-mono font-bold">${bet.betAmount.toLocaleString()}</td>
                            <td className="p-3 font-mono text-yellow-500">{bet.multiplier.toFixed(2)}x</td>
                            <td className={`p-3 font-mono font-bold ${bet.payout > 0 ? 'text-green-500' : 'text-gray-500'}`}>
                              ${bet.payout.toLocaleString()}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </div>

      </div>
    </div>
  );
}
