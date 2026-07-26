"use client";

import React, { useState } from 'react';
import { LoginModal } from './LoginModal';

export const WelcomeScreen = () => {
  const [showLogin, setShowLogin] = useState(false);

  return (
    <div className="relative w-full h-screen bg-[#0f212e] overflow-hidden flex flex-col items-center justify-center">
      
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-[#1475e1]/20 rounded-full blur-[120px] animate-pulse" style={{ animationDuration: '4s' }} />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-[#00e701]/10 rounded-full blur-[120px] animate-pulse" style={{ animationDuration: '6s', animationDelay: '2s' }} />
      
      <div className="relative z-10 flex flex-col items-center animate-in fade-in slide-in-from-bottom-8 duration-1000 delay-200 fill-mode-both">
        <img src="/logo.png" alt="Storn Logo" className="h-24 md:h-32 object-contain drop-shadow-[0_0_20px_rgba(255,255,255,0.15)] mb-8" />
        
        <h1 className="text-3xl md:text-5xl font-black text-white text-center tracking-tight mb-4 drop-shadow-lg">
          The Ultimate <span className="text-[#1475e1]">Torn</span> Casino
        </h1>
        <p className="text-gray-400 text-sm md:text-base text-center max-w-md mb-12 font-medium leading-relaxed">
          Experience provably fair games, instant payouts, and the best odds in the city.
        </p>

        <button
          onClick={() => setShowLogin(true)}
          className="group relative px-10 py-4 bg-[#00e701] hover:bg-[#1fff20] text-black font-black text-lg md:text-xl rounded-2xl shadow-[0_0_30px_rgba(0,231,1,0.3)] hover:shadow-[0_0_50px_rgba(0,231,1,0.5)] transition-all duration-300 hover:-translate-y-1 overflow-hidden"
        >
          <div className="absolute inset-0 -translate-x-full group-hover:animate-[shimmer_1.5s_infinite] bg-gradient-to-r from-transparent via-white/40 to-transparent" />
          <span className="relative z-10">ENTER CASINO</span>
        </button>
      </div>

      <LoginModal isOpen={showLogin} onClose={() => setShowLogin(false)} />
    </div>
  );
};
