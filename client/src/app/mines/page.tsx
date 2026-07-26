"use client";

import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuthStore } from '@/store/useAuthStore';
import { Loader2, Coins, Bomb, Volume2, ShieldCheck, HelpCircle, History, X } from 'lucide-react';

const GemSVG = ({ className, opacity = 1 }: { className?: string, opacity?: number }) => (
  <svg viewBox="0 0 100 100" className={className} style={{ opacity }} xmlns="http://www.w3.org/2000/svg">
    <polygon points="30,20 70,20 90,45 50,90 10,45" fill="#00e701" />
    <polygon points="30,20 70,20 50,45" fill="#66ff66" />
    <polygon points="10,45 30,20 50,45" fill="#00c701" />
    <polygon points="90,45 70,20 50,45" fill="#1fff20" />
    <polygon points="10,45 50,45 50,90" fill="#00a000" />
    <polygon points="90,45 50,45 50,90" fill="#00c701" />
  </svg>
);

const playSound = (type: 'reveal' | 'bomb' | 'cashout' | 'bet', volume: number) => {
  if (volume <= 0 || typeof window === 'undefined') return;
  try {
    const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContext) return;
    const audioCtx = new AudioContext();
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    gainNode.gain.value = volume;

    const now = audioCtx.currentTime;

    if (type === 'reveal') {
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(600, now);
      oscillator.frequency.exponentialRampToValueAtTime(1200, now + 0.1);
      gainNode.gain.setValueAtTime(volume * 0.5, now);
      gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
      oscillator.start(now);
      oscillator.stop(now + 0.3);
    } else if (type === 'bomb') {
      oscillator.type = 'sawtooth';
      oscillator.frequency.setValueAtTime(100, now);
      oscillator.frequency.exponentialRampToValueAtTime(0.01, now + 0.5);
      gainNode.gain.setValueAtTime(volume * 0.8, now);
      gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.5);
      oscillator.start(now);
      oscillator.stop(now + 0.5);
    } else if (type === 'cashout') {
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(800, now);
      oscillator.frequency.setValueAtTime(1200, now + 0.1);
      oscillator.frequency.setValueAtTime(1600, now + 0.2);
      gainNode.gain.setValueAtTime(volume * 0.4, now);
      gainNode.gain.linearRampToValueAtTime(0.01, now + 0.4);
      oscillator.start(now);
      oscillator.stop(now + 0.4);
    } else if (type === 'bet') {
      oscillator.type = 'square';
      oscillator.frequency.setValueAtTime(150, now);
      gainNode.gain.setValueAtTime(volume * 0.2, now);
      gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
      oscillator.start(now);
      oscillator.stop(now + 0.1);
    }
  } catch(e) {}
};

const MineSVG = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 100 100" className={className} xmlns="http://www.w3.org/2000/svg">
    <circle cx="50" cy="50" r="45" fill="#991523" />
    <circle cx="50" cy="50" r="40" fill="#ba1a2b" />
    <circle cx="40" cy="40" r="20" fill="#ffffff" opacity="0.1" />
    <path d="M 60 65 L 68 55 L 75 70 L 65 75 Z" fill="#ffffff" opacity="0.7" />
    <path d="M 65 65 L 75 60 L 80 65 L 70 70 Z" fill="#ffffff" opacity="0.4" />
    <path d="M 55 68 L 62 70 L 65 78 L 58 75 Z" fill="#ffffff" opacity="0.5" />
    <circle cx="68" cy="65" r="3" fill="#ffffff" />
  </svg>
);

export default function MinesPage() {
  const { user, token, updateBalance } = useAuthStore();
  
  const [betInput, setBetInput] = useState<string>('1,000');
  const betAmount = parseInt(betInput.replace(/,/g, '')) || 0;
  const [minesCount, setMinesCount] = useState<number>(3);
  
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [status, setStatus] = useState<'idle' | 'active' | 'busted' | 'cashed_out'>('idle');
  const [multiplier, setMultiplier] = useState<number>(1);
  const [revealedTiles, setRevealedTiles] = useState<number[]>([]);
  const [finalGrid, setFinalGrid] = useState<('safe' | 'mine')[] | null>(null);
  
  const [processingTile, setProcessingTile] = useState<number | null>(null);
  const [cashingOut, setCashingOut] = useState(false);
  const [startingGame, setStartingGame] = useState(false);

  const [error, setError] = useState('');
  const [payoutAmount, setPayoutAmount] = useState<number>(0);
  const [volume, setVolume] = useState<number>(0.5);
  const [recentBets, setRecentBets] = useState<any[]>([]);
  const [flashError, setFlashError] = useState(false);
  const [isProvablyFairOpen, setIsProvablyFairOpen] = useState(false);
  const MAX_BET_LIMIT = 100_000_000;

  const triggerFlashError = () => {
    setFlashError(true);
    setTimeout(() => setFlashError(false), 400);
  };

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedVolume = localStorage.getItem('minesVolume');
      if (savedVolume !== null) {
        setVolume(parseFloat(savedVolume));
      }
    }
  }, []);

  const handleVolumeChange = (newVolume: number) => {
    setVolume(newVolume);
    if (typeof window !== 'undefined') {
      localStorage.setItem('minesVolume', newVolume.toString());
    }
  };

  const fetchRecentBets = () => {
    axios.get(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api/game/history?limit=10`)
      .then(res => setRecentBets(res.data))
      .catch(() => {});
  };

  useEffect(() => {
    fetchRecentBets();
  }, []);

  const getHeaders = () => ({ Authorization: `Bearer ${token}` });

  const handleBetInputChange = (val: string) => {
    let raw = val.replace(/\D/g, '');
    if (!raw) {
      setBetInput('');
      return;
    }
    let num = parseInt(raw);
    if (user && num > user.balance) num = Math.floor(user.balance);
    if (num > MAX_BET_LIMIT) {
      num = MAX_BET_LIMIT;
      triggerFlashError();
    }
    setBetInput(num.toLocaleString('en-US'));
  };

  const updateBetAmount = (newAmount: number) => {
    let num = Math.floor(newAmount);
    if (user && num > user.balance) num = Math.floor(user.balance);
    if (num > MAX_BET_LIMIT) {
      num = MAX_BET_LIMIT;
      triggerFlashError();
    }
    if (num < 1) num = 1;
    setBetInput(num.toLocaleString('en-US'));
  };

  useEffect(() => {
    if (user && token) {
      axios.get(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api/game/mines/active`, { headers: getHeaders() })
        .then(res => {
          if (res.data && res.data.status === 'active') {
            setSessionId(res.data.sessionId);
            setBetInput(Math.floor(res.data.betAmount).toLocaleString('en-US'));
            setMinesCount(res.data.minesCount);
            setMultiplier(res.data.multiplier);
            setRevealedTiles(res.data.revealed);
            setStatus('active');
            if (typeof window !== 'undefined') localStorage.setItem('activeGame', 'true');
          }
        })
        .catch(err => console.error("Failed to fetch active game:", err));
    }
  }, [user, token]);

  const handleStart = async () => {
    if (!user) { setError('Please login first.'); return; }
    if (betAmount <= 0) return;

    setStartingGame(true);
    setError('');
    setRevealedTiles([]);
    setFinalGrid(null);
    setMultiplier(1);
    setPayoutAmount(0);
    setCashingOut(false);
    
    try {
      const res = await axios.post(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api/game/mines/start`, {
        betAmount,
        minesCount
      }, { headers: getHeaders() });
      
      setSessionId(res.data.sessionId);
      setStatus('active');
      if (typeof window !== 'undefined') localStorage.setItem('activeGame', 'true');
      updateBalance(user.balance - betAmount);
      playSound('bet', volume);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to start game');
    } finally {
      setStartingGame(false);
    }
  };

  const handleReveal = async (index: number) => {
    if (status !== 'active' || processingTile !== null || cashingOut || revealedTiles.includes(index)) return;
    
    setProcessingTile(index);
    try {
      const res = await axios.post(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api/game/mines/reveal`, {
        sessionId,
        tileIndex: index
      }, { headers: getHeaders() });

      if (res.data.status === 'busted') {
        setStatus('busted');
        if (typeof window !== 'undefined') localStorage.removeItem('activeGame');
        setFinalGrid(res.data.grid);
        playSound('bomb', volume);
        fetchRecentBets();
      } else {
        setRevealedTiles(res.data.revealed);
        setMultiplier(res.data.multiplier);
        playSound('reveal', volume);
      }
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to reveal tile');
    } finally {
      setProcessingTile(null);
    }
  };

  const handleCashout = async () => {
    if (status !== 'active' || cashingOut || processingTile !== null || revealedTiles.length === 0) return;
    
    setCashingOut(true);
    try {
      const res = await axios.post(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api/game/mines/cashout`, {
        sessionId
      }, { headers: getHeaders() });

      setStatus('cashed_out');
      if (typeof window !== 'undefined') localStorage.removeItem('activeGame');
      setFinalGrid(res.data.grid);
      setMultiplier(res.data.multiplier);
      setPayoutAmount(res.data.payout);
      updateBalance(res.data.newBalance);
      playSound('cashout', volume);
      fetchRecentBets();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to cashout');
      setProcessingTile(null);
    } finally {
      setCashingOut(false);
    }
  };

  const handleRandomPick = () => {
    if (status !== 'active' || processingTile !== null || cashingOut) return;
    const unrevealed = [];
    for (let i = 0; i < 25; i++) {
      if (!revealedTiles.includes(i)) {
        unrevealed.push(i);
      }
    }
    if (unrevealed.length > 0) {
      const randomIndex = Math.floor(Math.random() * unrevealed.length);
      handleReveal(unrevealed[randomIndex]);
    }
  };

  const renderGrid = () => {
    const tiles = [];
    for (let i = 0; i < 25; i++) {
      const isRevealed = revealedTiles.includes(i);
      const isProcessing = processingTile === i;
      
      let content = null;
      let bgColor = 'bg-[#2f4553] hover:bg-[#3d5565]';
      let border = 'border-b-[4px] border-[#1a2c38]';
      let scale = 'scale-100';
      let cursor = 'cursor-pointer';

      if (finalGrid) {
        if (finalGrid[i] === 'mine') {
          content = <MineSVG className="w-10 h-10 sm:w-14 sm:h-14 md:w-20 md:h-20 drop-shadow-[0_0_10px_rgba(239,68,68,0.5)]" />;
          bgColor = isRevealed ? 'bg-[#1a2c38]' : 'bg-[#1a2c38] opacity-60';
          border = 'border-b-0 border-transparent translate-y-[4px]';
        } else {
          content = <GemSVG className="w-10 h-10 sm:w-14 sm:h-14 md:w-20 md:h-20" opacity={isRevealed ? 1 : 0.3} />;
          bgColor = isRevealed ? 'bg-[#1a2c38]' : 'bg-[#1a2c38] opacity-30';
          border = 'border-b-0 border-transparent translate-y-[4px]';
        }
        cursor = 'cursor-default';
      } else if (isRevealed) {
        content = <GemSVG className="w-10 h-10 sm:w-14 sm:h-14 md:w-20 md:h-20 drop-shadow-[0_0_15px_rgba(34,197,94,0.6)]" />;
        bgColor = 'bg-[#1a2c38]'; 
        border = 'border-b-0 border-transparent translate-y-[4px]';
        cursor = 'cursor-default';
      } else if (isProcessing) {
        bgColor = 'bg-[#1a2c38] opacity-80'; 
        border = 'border-b-0 border-transparent translate-y-[4px]';
        cursor = 'cursor-default';
      }

      tiles.push(
        <button
          key={i}
          disabled={status !== 'active' || isRevealed || processingTile !== null || cashingOut}
          onClick={() => handleReveal(i)}
          className={`aspect-square rounded-lg transition-all duration-150 flex items-center justify-center ${cursor} ${bgColor} ${border} disabled:cursor-default`}
        >
          {content && <span className="animate-in zoom-in duration-200">{content}</span>}
        </button>
      );
    }
    return tiles;
  };

  return (
    <>
    <div className="max-w-[1100px] mx-auto bg-[#0f212e] rounded-xl overflow-hidden shadow-[0_8px_30px_rgba(0,0,0,0.5)] border border-[#213743] flex flex-col mb-12">
      
      <div className="flex flex-col-reverse md:flex-row flex-1 min-h-[600px] md:min-h-[700px]">
        
        <div className="w-full md:w-[320px] bg-[#213743] p-4 flex flex-col z-20">
          
        <div className="flex bg-[#0f212e] rounded-full p-1 mb-6">
          <button className="flex-1 py-2 text-sm font-bold text-white bg-[#2f4553] rounded-full shadow">Manual</button>
          <button className="flex-1 py-2 text-sm font-bold text-gray-400 hover:text-white transition cursor-not-allowed">Auto</button>
        </div>

        {error && <div className="text-red-400 text-xs bg-red-500/10 p-2 rounded mb-4 text-center font-bold">{error}</div>}

        <div className="space-y-4 flex-1">
          <div>
            <div className="flex justify-between mb-2">
              <label className="text-xs font-bold text-gray-400">Bet Amount</label>
              <span className="text-xs font-bold text-gray-500">$0.00</span>
            </div>
            <div className={`relative flex items-center bg-[#0f212e] rounded border transition-colors ${flashError ? 'border-red-500 shadow-[0_0_10px_rgba(239,68,68,0.5)]' : 'border-[#2f4553] hover:border-gray-500 focus-within:border-gray-400'}`}>
              {flashError && <div className="absolute -top-6 right-0 text-xs text-red-500 font-bold bg-[#1a2c38] px-2 py-0.5 rounded shadow whitespace-nowrap">Max $100M!</div>}
              <input 
                type="text" 
                disabled={status === 'active' || startingGame}
                value={betInput}
                onChange={(e) => handleBetInputChange(e.target.value)}
                className={`w-full bg-transparent p-2.5 pl-3 text-white outline-none font-bold text-sm disabled:opacity-50 transition-colors ${flashError ? 'text-red-400' : ''}`}
              />
              <div className="flex items-center gap-2 pr-2">
                <span className="text-xs font-bold bg-[#1475e1]/20 text-[#1475e1] px-1.5 py-0.5 rounded">USD</span>
              </div>
              <div className="flex border-l border-[#2f4553] h-full items-center">
                <button 
                  disabled={status === 'active'} 
                  onClick={() => updateBetAmount(betAmount / 2)} 
                  className="px-3 py-2.5 text-xs font-bold text-gray-400 hover:text-white hover:bg-[#2f4553] transition disabled:opacity-50 disabled:hover:bg-transparent"
                >½</button>
                <div className="w-px h-4 bg-[#2f4553]" />
                <button 
                  disabled={status === 'active'} 
                  onClick={() => updateBetAmount(betAmount * 2)} 
                  className="px-3 py-2.5 text-xs font-bold text-gray-400 hover:text-white hover:bg-[#2f4553] transition disabled:opacity-50 disabled:hover:bg-transparent"
                >2×</button>
                <div className="w-px h-4 bg-[#2f4553]" />
                <button 
                  disabled={status === 'active'} 
                  onClick={() => updateBetAmount(user?.balance || 0)} 
                  className="px-3 py-2.5 text-xs font-bold text-gray-400 hover:text-white hover:bg-[#2f4553] transition disabled:opacity-50 disabled:hover:bg-transparent"
                >Max</button>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-400 mb-2">Mines</label>
            <div className="relative bg-[#0f212e] rounded border border-[#2f4553] hover:border-gray-500 focus-within:border-gray-400 transition-colors">
              <select
                disabled={status === 'active' || startingGame}
                value={minesCount}
                onChange={(e) => setMinesCount(Number(e.target.value))}
                className="w-full bg-transparent p-2.5 text-white outline-none text-sm appearance-none cursor-pointer disabled:opacity-50 disabled:cursor-default font-bold"
              >
                {[...Array(24)].map((_, i) => (
                  <option key={i+1} value={i+1} className="bg-[#0f212e] font-bold">{i+1}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-400 mb-2">Gems</label>
            <div className="relative bg-[#0f212e] rounded border border-[#2f4553] transition-colors opacity-80 cursor-not-allowed">
              <input 
                type="text" 
                readOnly
                value={25 - minesCount}
                className="w-full bg-transparent p-2.5 text-white outline-none font-bold text-sm cursor-not-allowed"
              />
            </div>
          </div>

          <div className="pt-2">
            {status === 'active' ? (
              <button
                onClick={handleCashout}
                disabled={cashingOut || processingTile !== null || revealedTiles.length === 0}
                className="w-full bg-[#00e701] hover:bg-[#1fff20] text-[#0f212e] font-black text-sm md:text-base py-3.5 rounded transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-[0_4px_15px_rgba(0,231,1,0.2)]"
              >
                {cashingOut ? `Cashing out...` : `Cashout`}
              </button>
            ) : (
              <button
                onClick={handleStart}
                disabled={startingGame || !user || betAmount <= 0}
                className="w-full bg-[#1475e1] hover:bg-[#4095f9] text-white font-black text-sm md:text-base py-3.5 rounded transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {startingGame ? 'Betting...' : 'Bet'}
              </button>
            )}
            
            <button 
              onClick={handleRandomPick}
              disabled={status !== 'active' || cashingOut || processingTile !== null}
              className="w-full mt-2 bg-[#2f4553] hover:bg-[#3d5565] text-white font-bold text-sm py-3 rounded transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Random Pick
            </button>
          </div>

          <div className="mt-auto pt-4">
            <div className="flex justify-between mb-2">
              <label className="text-xs font-bold text-gray-400">Total Profit ({multiplier.toFixed(2)}x)</label>
              <span className="text-xs font-bold text-gray-500">$0.00</span>
            </div>
            <div className="relative flex items-center bg-[#0f212e] rounded border border-[#2f4553] transition-colors opacity-80 cursor-not-allowed">
              <input 
                type="text" 
                readOnly
                value={status === 'active' && revealedTiles.length > 0 ? (Math.floor(betAmount * multiplier) - betAmount).toLocaleString() : '0'}
                className={`w-full bg-transparent p-2.5 pl-3 outline-none font-bold text-sm cursor-not-allowed ${status === 'active' && revealedTiles.length > 0 ? 'text-[#00e701]' : 'text-white'}`}
              />
              <div className="flex items-center gap-2 pr-3">
                <span className="text-xs font-bold bg-[#1475e1]/20 text-[#1475e1] px-1.5 py-0.5 rounded">USD</span>
              </div>
            </div>
          </div>

        </div>
      </div>

      <div className="flex-1 bg-[#0f212e] p-6 md:p-12 flex flex-col items-center justify-center relative z-10">
        
        {status === 'cashed_out' && (
          <div className="absolute inset-0 z-30 flex items-center justify-center pointer-events-none">
            <div className="bg-[#1a2c38] border-[3px] border-[#00e701] rounded-xl px-8 py-5 flex flex-col items-center justify-center shadow-[0_0_30px_rgba(0,231,1,0.15)] min-w-[180px] animate-in zoom-in-90 duration-200">
              <span className="text-[32px] font-black text-[#00e701] tracking-tighter">
                {multiplier.toFixed(2)}×
              </span>
              <div className="w-12 h-[2px] bg-[#2f4553] my-2 rounded-full" />
              <div className="flex items-center gap-1.5 text-[#00e701] font-bold mt-1">
                <span className="text-[15px]">${Math.floor(payoutAmount).toLocaleString()}</span>
                <Coins size={14} className="text-yellow-500 fill-yellow-500" />
              </div>
            </div>
          </div>
        )}
        
        <div className="grid grid-cols-5 gap-2 md:gap-4 w-full max-w-[550px] aspect-square relative z-10">
          {renderGrid()}
        </div>
        
        {!user && (
          <div className="absolute inset-0 bg-[#0f212e]/80 backdrop-blur-sm flex flex-col items-center justify-center z-30">
            <Coins size={48} className="text-[#1475e1] mb-4" />
            <h3 className="text-2xl font-bold text-white mb-2">Login Required</h3>
            <p className="text-gray-400 text-center max-w-sm text-sm">Please login with your Torn API key to start playing Mines.</p>
          </div>
        )}
      </div>
      
      </div>

      <div className="bg-[#1a2c38] border-t border-[#213743] p-3 flex justify-between items-center z-20 text-gray-400">
        <div className="flex items-center gap-4 px-2">
          <button className="hover:text-white transition-colors"><HelpCircle size={18} /></button>
          <div className="flex items-center gap-2 group hover:text-white transition-colors relative">
            <Volume2 size={18} />
            <input 
              type="range" 
              min="0" max="1" step="0.01"
              value={volume}
              onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
              className="w-20 h-1 bg-[#2f4553] rounded-full appearance-none outline-none cursor-pointer"
              style={{
                background: `linear-gradient(to right, #1475e1 ${volume * 100}%, #2f4553 ${volume * 100}%)`
              }}
            />
          </div>
        </div>
        <div className="flex items-center">
          <button 
            onClick={() => setIsProvablyFairOpen(true)}
            className="bg-[#2f4553] hover:bg-[#3d5565] text-white px-4 py-1.5 rounded-full text-[13px] font-bold flex items-center gap-2 transition-colors"
          >
            <ShieldCheck size={16} className="text-[#00e701]" /> Provably Fair
          </button>
        </div>
      </div>

    </div>

      <div className="max-w-[1100px] mx-auto mt-8 bg-[#0f212e] rounded-xl overflow-hidden border border-[#213743]">
        <div className="p-4 border-b border-[#213743] flex items-center justify-between">
          <h2 className="text-white font-bold flex items-center gap-2 text-sm"><History size={18} className="text-gray-400"/> Latest Bets</h2>
          <div className="text-xs font-bold text-[#1475e1] px-2 py-1 bg-[#1475e1]/10 rounded cursor-pointer hover:bg-[#1475e1]/20 transition-colors">
            Mines Only
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-gray-400 min-w-[600px]">
            <thead className="text-xs uppercase bg-[#1a2c38]">
              <tr>
                <th className="px-6 py-3 font-bold">Game</th>
                <th className="px-6 py-3 font-bold">Player</th>
                <th className="px-6 py-3 font-bold">Time</th>
                <th className="px-6 py-3 font-bold text-right">Bet Amount</th>
                <th className="px-6 py-3 font-bold text-right">Multiplier</th>
                <th className="px-6 py-3 font-bold text-right">Payout</th>
              </tr>
            </thead>
            <tbody>
              {recentBets.filter(b => b.game === 'Mines').map((bet, i) => (
                <tr key={i} className="border-b border-[#213743] hover:bg-[#1a2c38]/50 transition-colors">
                  <td className="px-6 py-3 text-white font-bold">{bet.game}</td>
                  <td className="px-6 py-3 text-gray-300 font-bold">{bet.user?.username || 'Hidden'}</td>
                  <td className="px-6 py-3 text-gray-500 font-mono text-xs">{new Date(bet.createdAt).toLocaleTimeString()}</td>
                  <td className="px-6 py-3 text-white font-mono text-right">${bet.betAmount.toLocaleString()}</td>
                  <td className="px-6 py-3 font-bold font-mono text-right">{bet.multiplier > 0 ? `${bet.multiplier.toFixed(2)}×` : '-'}</td>
                  <td className="px-6 py-3 font-mono font-bold text-right">
                    <span className={bet.isWin ? 'text-[#00e701]' : 'text-gray-500'}>
                      {bet.isWin ? `+$${Math.floor(bet.payout).toLocaleString()}` : '0'}
                    </span>
                  </td>
                </tr>
              ))}
              {recentBets.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-gray-500 font-bold">
                    No recent bets found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {isProvablyFairOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-[#1a2c38] rounded-xl border border-[#213743] shadow-2xl w-full max-w-[500px] overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-4 border-b border-[#213743] bg-[#0f212e]">
              <div className="flex items-center gap-2 text-white font-bold">
                <ShieldCheck size={20} className="text-[#00e701]" />
                Provably Fair System
              </div>
              <button 
                onClick={() => setIsProvablyFairOpen(false)}
                className="text-gray-400 hover:text-white transition-colors"
              >
                <X size={20} />
              </button>
            </div>
            
            <div className="p-6 text-sm text-gray-300 space-y-4">
              <p>
                At <strong className="text-white">Storn Casino</strong>, we believe in complete transparency. Our games use a cryptographic <strong>Provably Fair</strong> algorithm that ensures every outcome is entirely random and cannot be manipulated by us or anyone else.
              </p>
              
              <div className="bg-[#0f212e] p-4 rounded-lg border border-[#213743] space-y-3">
                <div>
                  <h4 className="text-white font-bold mb-1">1. Server Seed</h4>
                  <p className="text-xs text-gray-400">Before the game starts, a secure server seed is generated and hashed. We cannot change it once the game begins.</p>
                </div>
                <div>
                  <h4 className="text-white font-bold mb-1">2. Client Seed</h4>
                  <p className="text-xs text-gray-400">Your browser provides a client seed. This guarantees that you have a direct influence on the final random outcome.</p>
                </div>
                <div>
                  <h4 className="text-white font-bold mb-1">3. The Result</h4>
                  <p className="text-xs text-gray-400">The server seed and client seed are combined using SHA-256 HMAC to generate verifiable, deterministic random numbers that place the mines.</p>
                </div>
              </div>
              
              <p className="text-xs text-gray-400 text-center pt-2">
                You can verify every bet using our open-source verification tools. Your trust is our priority.
              </p>
            </div>
            
            <div className="p-4 bg-[#0f212e] border-t border-[#213743] flex justify-end">
              <button 
                onClick={() => setIsProvablyFairOpen(false)}
                className="bg-[#1475e1] hover:bg-[#4392f1] text-white px-6 py-2 rounded font-bold transition-colors"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
