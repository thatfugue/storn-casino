"use client";

import React, { useState } from 'react';
import axios from 'axios';
import { useAuthStore } from '../store/useAuthStore';
import { X, Key, Loader2 } from 'lucide-react';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const LoginModal: React.FC<LoginModalProps> = ({ isOpen, onClose }) => {
  const [apiKey, setApiKey] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const login = useAuthStore((state) => state.login);

  if (!isOpen) return null;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await axios.post(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api/auth/login`, { apiKey });
      setSuccess(true);
      login(res.data.user, res.data.token);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to login');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div 
        className="absolute inset-0 bg-[#0f212e]/80 backdrop-blur-md animate-overlay-fade-in" 
        onClick={onClose} 
      />
      
      <div className="bg-[#1a2c38] w-full max-w-md rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.5)] border border-[#213743] overflow-hidden relative animate-modal-slide-up z-10">
        
        <div className="bg-gradient-to-br from-[#1475e1]/10 to-transparent p-6 pb-5 border-b border-[#213743] relative">
          <button 
            onClick={onClose} 
            className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center bg-[#0f212e] rounded-full text-gray-400 hover:text-white hover:bg-[#2f4553] transition"
          >
            <X size={16} />
          </button>
          
          <div className="w-12 h-12 bg-[#1475e1] rounded-xl flex items-center justify-center mb-4 shadow-[0_0_15px_rgba(20,117,225,0.4)]">
            <Key className="text-white" size={24} />
          </div>
          <h2 className="text-2xl font-black text-white">Welcome to Storn</h2>
          <p className="text-gray-400 text-sm mt-1">Sign in with your Torn API Key to continue</p>
        </div>

        <div className="p-6">
          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Public API Key</label>
              <div className="relative">
                <input
                  type="password"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  className="w-full bg-[#0f212e] border-2 border-[#213743] rounded-xl py-3.5 pl-4 pr-10 text-white font-mono focus:outline-none focus:border-[#1475e1] transition-colors placeholder-[#2f4553]"
                  placeholder="Paste your key here..."
                  required
                />
              </div>
            </div>

            {error && (
              <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm p-3 rounded-xl flex items-start gap-2">
                <div className="mt-0.5 shrink-0"><X size={14} /></div>
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading || success || !apiKey}
              className={`w-full ${success ? 'bg-[#1fff20]' : 'bg-[#00e701] hover:bg-[#1fff20]'} disabled:opacity-50 text-black font-black py-4 rounded-xl transition-all hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center gap-2 shadow-[0_0_15px_rgba(0,231,1,0.2)]`}
            >
              {loading ? <Loader2 className="animate-spin text-black" size={20} /> : success ? 'Success!' : 'Login Securely'}
            </button>
          </form>

          <details className="mt-6 group">
            <summary className="text-[11px] text-gray-500 text-center cursor-pointer hover:text-gray-300 transition-colors list-none">
              <span className="border-b border-gray-600 border-dashed pb-0.5">Torn API Usage Disclosure & ToS</span>
            </summary>
            <div className="mt-3 bg-[#0f212e] border border-[#213743] rounded-lg overflow-hidden text-[11px] text-gray-400 animate-in fade-in slide-in-from-top-2 duration-200">
              <table className="w-full text-left">
                <tbody>
                  <tr className="border-b border-[#213743]">
                    <td className="py-2 px-3 font-bold text-gray-300 w-1/2">Who accesses data?</td>
                    <td className="py-2 px-3">Service owners</td>
                  </tr>
                  <tr className="border-b border-[#213743]">
                    <td className="py-2 px-3 font-bold text-gray-300">Usage Purpose</td>
                    <td className="py-2 px-3">Account login & balance sync</td>
                  </tr>
                  <tr className="border-b border-[#213743]">
                    <td className="py-2 px-3 font-bold text-gray-300">Storage Duration</td>
                    <td className="py-2 px-3">Temporary (&lt; 1 min)</td>
                  </tr>
                  <tr className="border-b border-[#213743]">
                    <td className="py-2 px-3 font-bold text-gray-300">Storage / Sharing</td>
                    <td className="py-2 px-3">Not stored or shared</td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3 font-bold text-gray-300">Key Access Level</td>
                    <td className="py-2 px-3 text-[#1475e1] font-bold">Public Access</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </details>
        </div>
      </div>
    </div>
  );
};
