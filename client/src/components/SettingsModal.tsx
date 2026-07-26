'use client';

import React, { useState } from 'react';
import { useAuthStore } from '../store/useAuthStore';
import { X, Settings, EyeOff } from 'lucide-react';
import axios from 'axios';
import { useUIStore } from '../store/useUIStore';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SettingsModal = ({ isOpen, onClose }: SettingsModalProps) => {
  const { user, updateUser } = useAuthStore();
  const { showToast } = useUIStore();
  
  const [isAnon, setIsAnon] = useState(user?.isAnonymous || false);
  const [hideStats, setHideStats] = useState(user?.hideProfileStats || false);
  const [savingSettings, setSavingSettings] = useState(false);

  if (!isOpen || !user) return null;

  const handleSaveSettings = async () => {
    setSavingSettings(true);
    try {
      const token = useAuthStore.getState().token;
      const res = await axios.put(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api/user/settings`, {
        isAnonymous: isAnon,
        hideProfileStats: hideStats
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data.success) {
        updateUser({ isAnonymous: isAnon, hideProfileStats: hideStats });
        showToast("Settings updated!");
      }
    } catch (err) {
      showToast("Failed to save settings");
    } finally {
      setSavingSettings(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/80 z-[100] flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-[#0f212e] w-full max-w-[450px] rounded-xl border border-[#213743] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        
        <div className="flex items-center justify-between p-4 border-b border-[#213743] bg-[#1a2c38]">
          <div className="flex gap-4">
            <div className="flex items-center gap-2 font-bold text-lg text-white">
              <Settings size={20} /> Settings
            </div>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors">
            <X size={24} />
          </button>
        </div>

        <div className="p-4 overflow-y-auto custom-scrollbar flex-1">
          <div className="space-y-4">
            <div className="bg-[#1a2c38] p-4 rounded-xl border border-[#213743]">
              <h3 className="font-bold text-white mb-4">Privacy Settings</h3>
              
              <label className="flex items-center justify-between cursor-pointer mb-4">
                <div className="flex flex-col pr-4">
                  <span className="text-white font-medium flex items-center gap-2"><EyeOff size={16} /> Anonymous Mode</span>
                  <span className="text-xs text-gray-500 mt-1">Hides your name in the live feed.</span>
                </div>
                <div className={`w-12 h-6 shrink-0 rounded-full transition-colors relative ${isAnon ? 'bg-[#1475e1]' : 'bg-[#0f212e]'}`}>
                  <input type="checkbox" className="sr-only" checked={isAnon} onChange={e => setIsAnon(e.target.checked)} />
                  <div className={`w-5 h-5 bg-white rounded-full absolute top-0.5 transition-all ${isAnon ? 'left-[26px]' : 'left-[2px]'}`}></div>
                </div>
              </label>

              <label className="flex items-center justify-between cursor-pointer">
                <div className="flex flex-col pr-4">
                  <span className="text-white font-medium">Hide Profile Stats</span>
                  <span className="text-xs text-gray-500 mt-1">Prevents your bet history (Last Bets) from appearing on your public profile.</span>
                </div>
                <div className={`w-12 h-6 shrink-0 rounded-full transition-colors relative ${hideStats ? 'bg-[#1475e1]' : 'bg-[#0f212e]'}`}>
                  <input type="checkbox" className="sr-only" checked={hideStats} onChange={e => setHideStats(e.target.checked)} />
                  <div className={`w-5 h-5 bg-white rounded-full absolute top-0.5 transition-all ${hideStats ? 'left-[26px]' : 'left-[2px]'}`}></div>
                </div>
              </label>

            </div>

            <button 
              onClick={handleSaveSettings}
              disabled={savingSettings}
              className="w-full bg-[#1475e1] hover:bg-[#105fb8] text-white font-bold py-3 rounded-md transition-colors disabled:opacity-50"
            >
              {savingSettings ? 'Saving...' : 'Save Settings'}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
