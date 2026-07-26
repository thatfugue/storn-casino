"use client";

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, Dices, Ticket, Search, User as UserIcon, MessageSquare } from 'lucide-react';
import { useUIStore } from '../store/useUIStore';

export const MobileBottomNav = () => {
  const pathname = usePathname();
  const { setMobileMenuOpen, isMobileMenuOpen, showToast, isChatOpen, setChatOpen } = useUIStore();

  const navItems = [
    {
      label: 'Browse',
      icon: <Menu size={22} />,
      onClick: () => setMobileMenuOpen(!isMobileMenuOpen),
      isActive: isMobileMenuOpen,
    },
    {
      label: 'Casino',
      icon: <Dices size={22} />,
      href: '/',
      isActive: pathname === '/' && !isMobileMenuOpen,
    },
    {
      label: 'IRL Bets',
      icon: <Ticket size={22} />,
      onClick: () => showToast('Coming Soon!'),
      isActive: false,
    },
    {
      label: 'Chat',
      icon: <MessageSquare size={22} />,
      onClick: () => setChatOpen(!isChatOpen),
      isActive: isChatOpen,
    },
    {
      label: 'Profile',
      icon: <UserIcon size={22} />,
      href: '/profile',
      isActive: pathname === '/profile' && !pathname.includes('bets'),
    },
  ];

  return (
    <div className="md:hidden fixed bottom-0 left-0 right-0 z-[150] bg-[#0f212e] border-t border-[#213743] safe-bottom shadow-[0_-4px_20px_rgba(0,0,0,0.4)]">
      <div className="flex items-center justify-between px-2 py-2">
        {navItems.map((item, idx) => {
          const content = (
            <div className={`flex flex-col items-center justify-center w-16 gap-1 transition-colors ${item.isActive ? 'text-white' : 'text-gray-400 hover:text-white'}`}>
              <div className={`p-1.5 rounded-full ${item.isActive ? 'bg-[#1a2c38] text-[#00e701]' : ''}`}>
                {item.icon}
              </div>
              <span className="text-[10px] font-bold">{item.label}</span>
            </div>
          );

          if (item.href) {
            return (
              <Link key={idx} href={item.href}>
                {content}
              </Link>
            );
          }

          return (
            <button key={idx} onClick={item.onClick}>
              {content}
            </button>
          );
        })}
      </div>
    </div>
  );
};
