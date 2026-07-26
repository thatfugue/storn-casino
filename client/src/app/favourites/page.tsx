"use client";

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Bomb, Star, Search, Gamepad2, Sparkles, Flame, CircleDollarSign, MonitorPlay } from 'lucide-react';
import { useAuthStore } from '@/store/useAuthStore';

export default function FavouritesPage() {
  const { isAuthenticated } = useAuthStore();
  const [favoriteGames, setFavoriteGames] = useState<string[]>([]);

  useEffect(() => {
    const favs = JSON.parse(localStorage.getItem('storn_favorites') || '[]');
    setFavoriteGames(favs);
  }, []);

  const toggleFavorite = (e: React.MouseEvent, game: string) => {
    e.preventDefault();
    let newFavs = [...favoriteGames];
    if (newFavs.includes(game)) {
      newFavs = newFavs.filter(f => f !== game);
    } else {
      newFavs.push(game);
    }
    setFavoriteGames(newFavs);
    localStorage.setItem('storn_favorites', JSON.stringify(newFavs));
  };

  if (!isAuthenticated) {
    return <div className="p-8 text-center text-white">Please log in to view favourites.</div>;
  }

  return (
    <div className="w-full max-w-[1400px] mx-auto space-y-8 pb-12">
      
      <div className="flex items-center gap-3">
        <Star size={24} className="text-yellow-400 fill-yellow-400" />
        <h1 className="text-2xl font-black text-white uppercase tracking-wider">My Favourites</h1>
      </div>

      <div className="relative w-full">
        <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none">
          <Search size={20} className="text-gray-500" />
        </div>
        <input 
          type="text" 
          placeholder="Search your game" 
          className="w-full bg-[#0f212e] border border-[#213743] text-white text-sm rounded-xl py-4 pl-12 pr-4 outline-none focus:border-gray-500 transition-colors"
        />
      </div>

      <div className="flex overflow-x-auto gap-2 pb-2 scrollbar-hide">
        <Link href="/">
          <button className="flex items-center gap-2 px-5 py-3 bg-transparent hover:bg-[#1a2c38] text-gray-400 hover:text-white rounded-full font-bold text-sm whitespace-nowrap shrink-0 transition-colors">
            <Gamepad2 size={16} /> Lobby
          </button>
        </Link>
        <button className="flex items-center gap-2 px-5 py-3 bg-[#213743] text-white rounded-full font-bold text-sm whitespace-nowrap shrink-0 transition-colors">
          <Star size={16} /> Favourites
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
        
        {favoriteGames.includes('mines') ? (
          <Link href="/mines" className="group relative">
            <div className="relative aspect-[3/4] rounded-xl overflow-hidden bg-[#0f212e] border border-[#213743] hover:border-[#1475e1] transition-colors shadow-lg group-hover:-translate-y-1 transform duration-200">
              
              <div 
                onClick={(e) => toggleFavorite(e, 'mines')}
                className="absolute top-2 right-2 z-30 p-2 rounded-full bg-black/40 hover:bg-black/60 transition-colors"
              >
                <Star size={16} className="text-yellow-400 fill-yellow-400" />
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
        ) : (
          <div className="col-span-full py-20 text-center flex flex-col items-center gap-4 border border-dashed border-[#213743] rounded-xl bg-[#0f212e]/50">
            <Star size={48} className="text-gray-600" />
            <h3 className="text-xl font-bold text-gray-400">No Favourites Yet</h3>
            <p className="text-gray-500 text-sm max-w-md mx-auto">You haven't added any games to your favourites. Go to the Lobby and click the star icon on any game.</p>
            <Link href="/">
              <button className="mt-4 bg-[#1475e1] hover:bg-[#105fb8] text-white font-bold py-2 px-6 rounded transition-colors">
                Go to Lobby
              </button>
            </Link>
          </div>
        )}

      </div>

    </div>
  );
}
