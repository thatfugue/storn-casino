"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Star,
  Clock,
  Trophy,
  History,
  Flame,
  Bomb,
  Dices,
  CircleDollarSign,
  MonitorPlay,
  MonitorStop,
  Sparkles,
  Ticket,
  Menu
} from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import { useUIStore } from '../store/useUIStore';

export const Sidebar = () => {
  const pathname = usePathname();
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const { isMobileMenuOpen, setMobileMenuOpen, showToast } = useUIStore();

  const [activeMode, setActiveMode] = useState<'casino' | 'sports'>('casino');
  const [isCollapsed, setIsCollapsed] = useState(false);

  const handleComingSoon = (e: any) => {
    e.preventDefault();
    showToast('Coming Soon!');
  };

  const handleLinkClick = (onClickProp?: (e: any) => void) => {
    return (e: any) => {
      if (isMobileMenuOpen) {
        setMobileMenuOpen(false);
      }
      if (onClickProp) {
        onClickProp(e);
      }
    };
  };

  const personalMenu = [
    { title: 'VIP Club', icon: <Trophy size={20} />, href: '/vip-club', onClick: undefined, highlight: true },
    { title: 'Favourites', icon: <Star size={20} />, href: '/favourites', onClick: undefined },
    { title: 'Recent', icon: <Clock size={20} />, href: '/', onClick: undefined },
    { title: 'Challenges', icon: <Flame size={20} />, href: '#', onClick: handleComingSoon },
    { title: 'My Bets', icon: <History size={20} />, href: isAuthenticated ? '/profile?tab=bets' : '#', onClick: isAuthenticated ? undefined : handleComingSoon },
  ];

  const gamesMenu = [
    { title: 'New Releases', icon: <Sparkles size={20} />, href: '/', onClick: undefined, active: false },
    { title: 'Storn Originals', icon: <Bomb size={20} />, href: '/', onClick: undefined, active: pathname === '/mines' },
    { title: 'Slots', icon: <CircleDollarSign size={20} />, href: '#', onClick: handleComingSoon, active: false },
    { title: 'Live Casino', icon: <MonitorPlay size={20} />, href: '#', onClick: handleComingSoon, active: false },
    { title: 'Game Shows', icon: <MonitorStop size={20} />, href: '#', onClick: handleComingSoon, active: false },
  ];

  return (
    <>
      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[190] md:hidden transition-opacity"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      <aside className={`
        ${isCollapsed ? 'md:w-[72px]' : 'md:w-[260px]'} w-[260px]
        fixed inset-y-0 left-0 z-[200] transform transition-transform duration-300
        ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}
        md:relative md:translate-x-0
        bg-[#0f212e] border-r border-[#213743] flex flex-col h-full overflow-y-auto shrink-0 scrollbar-hide shadow-[2px_0_15px_rgba(0,0,0,0.2)]
      `}>

        <div className={`h-[72px] px-4 border-b border-[#213743] bg-[#0f212e] shrink-0 flex items-center ${isCollapsed ? 'md:justify-center' : 'gap-4'}`}>
          <button onClick={() => setIsCollapsed(!isCollapsed)} className="hidden md:block text-gray-400 hover:text-white transition shrink-0">
            <Menu size={24} />
          </button>
          <button onClick={() => setMobileMenuOpen(false)} className="md:hidden text-gray-400 hover:text-white transition shrink-0">
            <Menu size={24} />
          </button>
          
          {(!isCollapsed || isMobileMenuOpen) && (
            <div className="flex-1 flex bg-[#1a2c38] rounded-full p-1 shadow-inner">
              <button 
                onClick={() => setActiveMode('casino')}
                className={`flex-1 py-1.5 text-[14px] font-bold rounded-full transition-all duration-200 ${activeMode === 'casino' ? 'bg-[#00e701] text-black shadow-md' : 'text-gray-400 hover:text-white'}`}
              >
                Casino
              </button>
              <button 
                onClick={() => setActiveMode('sports')}
                className={`flex-1 py-1.5 text-[14px] font-bold rounded-full transition-all duration-200 ${activeMode === 'sports' ? 'bg-[#00e701] text-black shadow-md' : 'text-gray-400 hover:text-white'}`}
              >
                IRL Bets
              </button>
            </div>
          )}
        </div>

        <div className="p-5 space-y-6 flex-1">
          {activeMode === 'casino' ? (
            <>
              <div className="space-y-1.5">
                {personalMenu.map((item, idx) => (
                  <Link key={idx} href={item.href} onClick={handleLinkClick(item.onClick)}>
                    <div className={`flex items-center px-3.5 py-2.5 rounded-lg cursor-pointer transition-all ${item.highlight ? 'bg-[#ffcc00]/10 text-[#ffcc00] border border-[#ffcc00]/20 hover:bg-[#ffcc00]/20 shadow-[0_0_10px_rgba(255,204,0,0.15)] mb-2' : 'text-gray-400 hover:bg-[#1a2c38] hover:text-white'} ${isCollapsed && !isMobileMenuOpen ? 'md:justify-center gap-0' : 'gap-3.5'}`}>
                      <div className="shrink-0">{item.icon}</div>
                      {(!isCollapsed || isMobileMenuOpen) && <span className="font-bold text-[15px]">{item.title}</span>}
                    </div>
                  </Link>
                ))}
              </div>

              <div className="h-px bg-[#213743] w-full" />

              <div>
                {(!isCollapsed || isMobileMenuOpen) && <div className="px-3.5 mb-3 text-[13px] font-bold text-gray-400 uppercase tracking-wider">Games</div>}
                <div className="space-y-1.5">
                  {gamesMenu.map((item, idx) => (
                    <Link key={idx} href={item.href} onClick={handleLinkClick(item.onClick)}>
                      <div className={`flex items-center px-3.5 py-2.5 rounded-lg cursor-pointer transition-colors ${item.active ? 'bg-[#1a2c38] text-white border-l-2 border-[#00e701]' : 'text-gray-400 hover:bg-[#1a2c38] hover:text-white'} ${isCollapsed && !isMobileMenuOpen ? 'justify-center gap-0' : 'gap-3.5'}`}>
                        <div className={`shrink-0 ${item.active ? 'text-[#00e701]' : ''}`}>{item.icon}</div>
                        {(!isCollapsed || isMobileMenuOpen) && <span className={`font-bold text-[15px] truncate ${item.active ? 'text-white' : ''}`}>{item.title}</span>}
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="space-y-1.5">
                <Link href="#" onClick={handleLinkClick(handleComingSoon)}>
                  <div className={`flex items-center px-3.5 py-2.5 rounded-lg cursor-pointer transition-colors text-gray-400 hover:bg-[#1a2c38] hover:text-white ${isCollapsed && !isMobileMenuOpen ? 'justify-center gap-0' : 'gap-3.5'}`}>
                    <div className="shrink-0"><Ticket size={20} /></div>
                    {(!isCollapsed || isMobileMenuOpen) && <span className="font-bold text-[15px]">Sports</span>}
                  </div>
                </Link>
              </div>
            </>
          )}
        </div>
      </aside>

    </>
  );
};
