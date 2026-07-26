"use client";

import React, { useEffect, useState } from 'react';
import { useAuthStore } from '../store/useAuthStore';
import { WelcomeScreen } from './WelcomeScreen';
import { useUIStore } from '../store/useUIStore';
import { Trophy } from 'lucide-react';
import { ChatPanel } from './ChatPanel';

export const AppWrapper = ({ children }: { children: React.ReactNode }) => {
  const { isAuthenticated } = useAuthStore();
  const { toastMsg } = useUIStore();
  const [mounted, setMounted] = useState(false);
  const [showWelcome, setShowWelcome] = useState(false);
  const [isFadingOut, setIsFadingOut] = useState(false);

  useEffect(() => {
    setMounted(true);
    if (!useAuthStore.getState().isAuthenticated) {
      setShowWelcome(true);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated && showWelcome) {
      setIsFadingOut(true);
      const timer = setTimeout(() => {
        setShowWelcome(false);
        setIsFadingOut(false);
      }, 1000);
      return () => clearTimeout(timer);
    } else if (!isAuthenticated && !showWelcome && mounted) {
      setShowWelcome(true);
    }
  }, [isAuthenticated, showWelcome, mounted]);

  if (!mounted) return <div className="h-screen bg-[#1a2c38]" />;

  return (
    <>
      {(isAuthenticated || !showWelcome) && children}

      {showWelcome && (
        <div 
          className={`fixed inset-0 z-[100] transition-all duration-1000 ease-in-out ${
            isFadingOut ? 'opacity-0 scale-[1.05] blur-[10px] pointer-events-none' : 'opacity-100 scale-100 blur-0'
          }`}
        >
          <WelcomeScreen />
        </div>
      )}

      {toastMsg && (
        <div className="fixed bottom-24 md:bottom-6 left-1/2 -translate-x-1/2 md:translate-x-0 md:left-[284px] bg-[#213743] text-white px-5 py-3.5 rounded shadow-2xl border-l-4 border-[#1475e1] z-[9999] animate-in fade-in slide-in-from-bottom-4 duration-300 flex items-center gap-3 whitespace-nowrap">
          <Trophy size={20} className="text-gray-400" />
          <span className="font-bold text-[15px] tracking-wide">{toastMsg}</span>
        </div>
      )}

      <ChatPanel />
    </>
  );
};
