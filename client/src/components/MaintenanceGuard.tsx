"use client";

import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useAuthStore } from '../store/useAuthStore';
import { ShieldAlert, Loader2 } from 'lucide-react';

export const MaintenanceGuard = ({ children }: { children: React.ReactNode }) => {
  const { user, token, login, logout } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const [maintenance, setMaintenance] = useState(false);

  useEffect(() => {
    const initApp = async () => {
      try {
        const promises: Promise<any>[] = [axios.get(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api/settings`)];
        
        if (token) {
          promises.push(axios.get(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api/auth/me`, { headers: { Authorization: `Bearer ${token}` } }).catch(() => null));
        }

        const [settingsRes, meRes] = await Promise.all(promises);
        
        if (settingsRes.data?.maintenanceMode && user?.role !== 'ADMIN' && user?.role !== 'MODERATOR' && user?.role !== 'TESTER') {
          setMaintenance(true);
        } else {
          setMaintenance(false);
        }

        if (token && meRes && meRes.data) {
          login(meRes.data, token);
        } else if (token && meRes === null) {
          logout();
        }
      } catch (err) {
        console.error('Failed to init app');
      } finally {
        setLoading(false);
      }
    };

    initApp();
    const interval = setInterval(initApp, 30000);
    return () => clearInterval(interval);
  }, [token]);

  if (loading) {
    return <div className="h-screen w-full bg-[#1a2c38] flex items-center justify-center"><Loader2 className="animate-spin text-[#1475e1]" size={48} /></div>;
  }

  if (maintenance) {
    const hasActiveGame = typeof window !== 'undefined' && localStorage.getItem('activeGame') === 'true';
    if (hasActiveGame) {
      return (
        <div className="flex flex-col h-full w-full">
          <div className="bg-red-500 text-white text-center p-2 text-sm font-bold z-50 shrink-0 shadow-lg animate-pulse">
            ⚠️ WARNING: Site is entering Maintenance Mode. Please finish your active game and cash out immediately.
          </div>
          <div className="flex-1 overflow-hidden">{children}</div>
        </div>
      );
    }
    return (
      <div className="h-screen w-full bg-[#0f212e] flex flex-col items-center justify-center p-6 text-center">
        <ShieldAlert size={64} className="text-orange-500 mb-6" />
        <h1 className="text-4xl font-black text-white tracking-tighter mb-4">Site under Maintenance</h1>
        <p className="text-gray-400 max-w-md">
          Storn Casino is currently undergoing scheduled maintenance to improve your experience. 
          Please check back shortly. We apologize for the inconvenience!
        </p>
      </div>
    );
  }

  return <>{children}</>;
};
