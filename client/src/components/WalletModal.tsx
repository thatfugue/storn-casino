"use client";

import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuthStore } from '../store/useAuthStore';
import { X, Copy, Check, ShieldAlert } from 'lucide-react';

interface WalletModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const WalletModal = ({ isOpen, onClose }: WalletModalProps) => {
  const { user, token, updateBalance } = useAuthStore();
  const [activeTab, setActiveTab] = useState<'DEPOSIT' | 'WITHDRAW'>('DEPOSIT');
  const [amount, setAmount] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  
  const [settings, setSettings] = useState<any>(null);

  const [toast, setToast] = useState<{ message: string, type: 'success' | 'error' } | null>(null);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    if (isOpen) {
      axios.get(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api/settings`).then(res => setSettings(res.data)).catch(console.error);
    }
  }, [isOpen]);

  if (!isOpen || !user) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(user.memoCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await axios.post(
        `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api/admin/withdraw`,
        { amount: Number(amount) * 850000 },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      updateBalance(res.data.newBalance);
      showToast('Withdrawal requested successfully! Waiting for admin approval.', 'success');
      setTimeout(onClose, 2000);
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Failed to request withdrawal', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-[#0f212e] w-full max-w-md rounded-xl border border-[#213743] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
        
        <div className="flex items-center justify-between p-4 border-b border-[#213743]">
          <h2 className="text-xl font-black text-white tracking-tighter">Wallet</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white transition">
            <X size={20} />
          </button>
        </div>

        <div className="flex border-b border-[#213743]">
          <button 
            onClick={() => setActiveTab('DEPOSIT')}
            className={`flex-1 py-3 text-sm font-bold transition-colors ${activeTab === 'DEPOSIT' ? 'text-white border-b-2 border-[#1475e1]' : 'text-gray-400 hover:text-gray-300'}`}
          >
            Deposit
          </button>
          <button 
            onClick={() => setActiveTab('WITHDRAW')}
            className={`flex-1 py-3 text-sm font-bold transition-colors ${activeTab === 'WITHDRAW' ? 'text-white border-b-2 border-[#1475e1]' : 'text-gray-400 hover:text-gray-300'}`}
          >
            Withdraw
          </button>
        </div>

        <div className="p-6">
          {activeTab === 'DEPOSIT' ? (
            settings?.depositsPaused ? (
              <div className="text-center py-6">
                <ShieldAlert size={48} className="mx-auto text-orange-500 mb-4" />
                <h3 className="text-lg font-bold text-white mb-2">Deposits Paused</h3>
                <p className="text-sm text-gray-400">Deposits are temporarily paused by the administrators. Please try again later.</p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="bg-[#1a2c38] p-4 rounded-lg border border-[#213743]">
                  <p className="text-sm text-gray-400 mb-2">Send Xanax to admin (1 Xanax = $850k):</p>
                  <a 
                    href="https://www.torn.com/profiles.php?XID=4141121" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="font-mono text-lg font-bold text-green-400 hover:text-green-300 underline transition-colors"
                  >
                    sercann [4141121]
                  </a>
                </div>

                <div className="bg-[#1a2c38] p-4 rounded-lg border border-[#213743] relative">
                  <p className="text-sm text-gray-400 mb-2">Include this exact Memo:</p>
                  <div className="font-mono text-xl font-black text-white bg-[#0f212e] p-3 rounded text-center">
                    {user.memoCode}
                  </div>
                  <button 
                    onClick={handleCopy}
                    className="absolute top-4 right-4 text-gray-400 hover:text-white transition bg-[#0f212e] p-2 rounded"
                    title="Copy Memo"
                  >
                    {copied ? <Check size={18} className="text-green-400" /> : <Copy size={18} />}
                  </button>
                </div>

                <p className="text-xs text-yellow-500/80 font-medium text-center">
                  Important: Your deposit will not be credited if you forget the memo code. 
                  Deposits are processed automatically within 1-2 minutes.
                </p>
              </div>
            )
          ) : (
            settings?.withdrawalsPaused ? (
              <div className="text-center py-6">
                <ShieldAlert size={48} className="mx-auto text-orange-500 mb-4" />
                <h3 className="text-lg font-bold text-white mb-2">Withdrawals Paused</h3>
                <p className="text-sm text-gray-400">Withdrawals are temporarily paused by the administrators. Please try again later.</p>
              </div>
            ) : (
              <form onSubmit={handleWithdraw} className="space-y-4">
                <div className="bg-[#1a2c38] p-4 rounded-lg border border-[#213743]">
                  <div className="flex justify-between items-center text-sm mb-2">
                    <span className="text-gray-400">Current Balance</span>
                    <span className="font-mono text-green-400 font-bold">${user.balance.toLocaleString()} <span className="text-gray-500 text-xs ml-1">(💊 {(user.balance / 850000).toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})})</span></span>
                  </div>
                </div>

                <div>
                  <label className="block text-sm text-gray-400 mb-2">Withdrawal Amount (Xanax)</label>
                  <div className="relative">
                    <input 
                      type="text" 
                      required
                      value={amount}
                      onChange={(e) => {
                        const val = e.target.value.replace(/[^0-9]/g, '');
                        const num = Number(val);
                        if (val === '') {
                          setAmount('');
                        } else if (num <= Math.floor(user.balance / 850000)) {
                          setAmount(val);
                        } else {
                          setAmount(Math.floor(user.balance / 850000).toString());
                        }
                      }}
                      className="w-full bg-[#1a2c38] border border-[#213743] rounded-lg p-3 text-white font-mono outline-none focus:border-[#1475e1] transition-colors"
                      placeholder="e.g. 1"
                    />
                    <button 
                      type="button"
                      onClick={() => setAmount(Math.floor(user.balance / 850000).toString())}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-xs bg-[#213743] text-white px-2 py-1 rounded hover:bg-gray-600 font-bold"
                    >
                      MAX
                    </button>
                  </div>
                  {amount && !isNaN(Number(amount)) && (
                    <p className="text-xs text-green-500 mt-2 font-mono">
                      Equivalent to: ${(Number(amount) * 850000).toLocaleString()} Cash
                    </p>
                  )}
                  <p className="text-xs text-gray-500 mt-2">
                    Min: 1 Xanax
                  </p>
                </div>

                <button 
                  type="submit"
                  disabled={loading || Number(amount) <= 0 || (Number(amount) * 850000) > user.balance}
                  className="w-full bg-[#1475e1] hover:bg-[#105fb8] disabled:bg-gray-700 disabled:text-gray-500 text-white font-black py-3 rounded-lg transition-colors flex items-center justify-center gap-2"
                >
                  {loading ? 'Processing...' : 'Request Withdrawal'}
                </button>
              </form>
            )
          )}
        </div>
      </div>
      {toast && (
        <div className={`fixed top-6 right-6 z-[10000] px-6 py-4 rounded-xl font-bold text-sm shadow-2xl animate-in fade-in slide-in-from-top-4 flex items-center gap-3 ${toast.type === 'success' ? 'bg-green-500 text-white' : 'bg-red-500 text-white'}`}>
          {toast.type === 'success' ? <Check className="w-5 h-5" /> : <X className="w-5 h-5" />}
          {toast.message}
        </div>
      )}
    </div>
  );
};
