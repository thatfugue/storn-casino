"use client";

import React, { useState, useEffect } from 'react';
import Link from "next/link";
import { PlayCircle, Search, Flame, Sparkles, CircleDollarSign, MonitorPlay, Bomb, Gamepad2, Star } from "lucide-react";
import { useAuthStore } from "@/store/useAuthStore";
import { useUIStore } from "@/store/useUIStore";
import { LiveFeed } from "@/components/LiveFeed";

export default function Home() {
  const { isAuthenticated, user } = useAuthStore();
  const { setLoginOpen } = useUIStore();
  const [isMinesFavorited, setIsMinesFavorited] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    const favs = JSON.parse(localStorage.getItem('storn_favorites') || '[]');
    if (favs.includes('mines')) setIsMinesFavorited(true);
  }, []);

  const toggleFavorite = (e: React.MouseEvent) => {
    e.preventDefault();
    const favs = JSON.parse(localStorage.getItem('storn_favorites') || '[]');
    if (isMinesFavorited) {
      const newFavs = favs.filter((f: string) => f !== 'mines');
      localStorage.setItem('storn_favorites', JSON.stringify(newFavs));
      setIsMinesFavorited(false);
    } else {
      favs.push('mines');
      localStorage.setItem('storn_favorites', JSON.stringify(favs));
      setIsMinesFavorited(true);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[80vh] w-full pb-20">
        <div className="w-full max-w-4xl bg-gradient-to-br from-[#1475e1] to-[#0d5ab3] rounded-2xl p-10 md:p-16 shadow-[0_0_50px_rgba(20,117,225,0.3)] relative overflow-hidden flex flex-col items-center text-center">
          <div className="absolute inset-0 bg-black/10 z-10" />
          <div className="relative z-20">
            <h1 className="text-4xl md:text-6xl font-black text-white mb-6 drop-shadow-md tracking-tighter">
              WELCOME TO STORN
            </h1>
            <p className="text-lg md:text-xl text-white/90 font-medium mb-10 max-w-2xl mx-auto">
              The ultimate seamless casino experience. Zero lag, auto-deposits, and massive multipliers.
            </p>
            <button 
              onClick={() => setLoginOpen(true)}
              className="bg-white text-[#1475e1] hover:bg-gray-100 font-black py-4 px-12 rounded-xl text-lg shadow-2xl transition-transform hover:scale-105"
            >
              Log In / Register
            </button>
          </div>
          
          <div className="absolute -right-20 -top-20 w-96 h-96 bg-white/10 rounded-full blur-3xl z-0" />
          <div className="absolute -left-20 -bottom-20 w-96 h-96 bg-black/20 rounded-full blur-3xl z-0" />
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-[1400px] mx-auto space-y-8 pb-12">
      
      <div className="w-full h-64 md:h-80 bg-[#0f212e] rounded-2xl relative overflow-hidden border border-[#213743] group cursor-pointer">
        <div className="absolute inset-0 bg-gradient-to-r from-[#1475e1]/20 to-transparent z-10" />
        <div className="absolute inset-0 flex items-center justify-between p-8 md:p-12 z-20">
          <div className="max-w-md">
            <span className="bg-white text-black text-xs font-black uppercase px-2 py-1 rounded-sm mb-4 inline-block">New Original</span>
            <h2 className="text-4xl md:text-6xl font-black text-white mb-4 italic tracking-tighter">MINES</h2>
            <p className="text-gray-300 font-medium mb-6">Clear the field and multiply your Torn cash instantly.</p>
            <Link href="/mines">
              <button className="bg-[#1475e1] hover:bg-[#105fb8] text-white font-bold py-3 px-8 rounded transition-colors shadow-lg">
                Play Now
              </button>
            </Link>
          </div>
          <div className="hidden md:flex w-48 h-48 bg-[#1a2c38] rounded-2xl border border-[#213743] shadow-2xl transform rotate-12 group-hover:rotate-6 transition-transform items-center justify-center">
            <Bomb size={80} className="text-[#1475e1]" />
          </div>
        </div>
      </div>

      <div className="relative w-full">
        <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none">
          <Search size={20} className="text-gray-500" />
        </div>
        <input 
          type="text" 
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search your game" 
          className="w-full bg-[#0f212e] border border-[#213743] text-white text-sm rounded-xl py-4 pl-12 pr-4 outline-none focus:border-gray-500 transition-colors"
        />
      </div>

      <div className="flex overflow-x-auto gap-2 pb-2 scrollbar-hide">
        <button className="flex items-center gap-2 px-5 py-3 bg-[#213743] text-white rounded-full font-bold text-sm whitespace-nowrap shrink-0 transition-colors">
          <Gamepad2 size={16} /> Lobby
        </button>
        <button className="flex items-center gap-2 px-5 py-3 bg-transparent hover:bg-[#1a2c38] text-gray-400 hover:text-white rounded-full font-bold text-sm whitespace-nowrap shrink-0 transition-colors">
          <Sparkles size={16} /> New Releases
        </button>
        <button className="flex items-center gap-2 px-5 py-3 bg-transparent hover:bg-[#1a2c38] text-gray-400 hover:text-white rounded-full font-bold text-sm whitespace-nowrap shrink-0 transition-colors">
          <Flame size={16} /> Storn Originals
        </button>
        <button className="flex items-center gap-2 px-5 py-3 bg-transparent hover:bg-[#1a2c38] text-gray-400 hover:text-white rounded-full font-bold text-sm whitespace-nowrap shrink-0 transition-colors">
          <CircleDollarSign size={16} /> Slots
        </button>
        <button className="flex items-center gap-2 px-5 py-3 bg-transparent hover:bg-[#1a2c38] text-gray-400 hover:text-white rounded-full font-bold text-sm whitespace-nowrap shrink-0 transition-colors">
          <MonitorPlay size={16} /> Live Casino
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
        
        {("mines".includes(searchQuery.toLowerCase()) || "storn original".includes(searchQuery.toLowerCase())) && (
          <Link href="/mines" className="group relative">
            <div className="relative aspect-[3/4] rounded-xl overflow-hidden bg-[#0f212e] border border-[#213743] hover:border-[#1475e1] transition-colors shadow-lg group-hover:-translate-y-1 transform duration-200">
              
              <div 
                onClick={toggleFavorite}
                className="absolute top-2 right-2 z-30 p-2 rounded-full bg-black/40 hover:bg-black/60 transition-colors"
              >
                <Star size={16} className={isMinesFavorited ? "text-yellow-400 fill-yellow-400" : "text-gray-400"} />
              </div>

              <div className="absolute inset-0 flex flex-col items-center justify-center p-4">
                <Bomb size={64} className="text-[#1475e1] mb-4 group-hover:scale-110 transition-transform" />
                <h3 className="text-xl font-black text-white uppercase italic tracking-tighter">Mines</h3>
                <p className="text-[10px] font-bold text-gray-500 mt-1 uppercase">Storn Original</p>
              </div>
              
              <div className="absolute bottom-0 inset-x-0 p-3 bg-gradient-to-t from-black/80 to-transparent flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                  <span className="text-xs font-bold text-gray-300">124 playing</span>
                </div>
              </div>
            </div>
          </Link>
        )}
        
        {['Slots', 'Live Casino', 'Crash', 'Plinko', 'Roulette']
          .filter(game => game.toLowerCase().includes(searchQuery.toLowerCase()))
          .map((item, idx) => (
            <div key={idx} className="relative aspect-[3/4] rounded-xl overflow-hidden bg-[#1a2c38] border border-[#213743] opacity-50 cursor-not-allowed">
              <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center">
                <span className="text-4xl mb-4">🔒</span>
                <h3 className="text-xl font-black text-white/50 uppercase italic tracking-tighter">{item}</h3>
                <span className="text-[10px] font-bold text-gray-500 mt-2 uppercase">Coming Soon</span>
              </div>
            </div>
          ))}
      </div>

      <LiveFeed />

    </div>
  );
}
