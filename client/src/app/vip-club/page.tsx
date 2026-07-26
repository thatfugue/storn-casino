'use client';

import React, { useRef } from 'react';
import { useAuthStore } from '../../store/useAuthStore';
import { getVipInfo, VIP_TIERS } from '../../utils/vip';
import { Trophy, Gift, Calendar, DollarSign, UserCog, ShieldCheck, Zap, ChevronRight, ChevronLeft, CheckCircle2 } from 'lucide-react';
import { useUIStore } from '../../store/useUIStore';

export default function VipClubPage() {
  const { user, isAuthenticated } = useAuthStore();
  const { setLoginOpen } = useUIStore();
  const scrollRef = useRef<HTMLDivElement>(null);

  const vipInfo = isAuthenticated && user ? getVipInfo(user.totalWagered, user.vipLevelOverride) : null;

  const scrollLeft = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollBy({ left: -350, behavior: 'smooth' });
    }
  };

  const scrollRight = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollBy({ left: 350, behavior: 'smooth' });
    }
  };

  const tierGroups = [
    {
      name: 'Bronze',
      wager: '$10,000,000',
      color: '#cd7f32',
      features: ['Weekly Bonuses', 'Monthly Bonuses', 'Rakeback', 'Level Up Bonuses']
    },
    {
      name: 'Silver',
      wager: '$50,000,000',
      color: '#C0C0C0',
      features: ['Weekly Bonuses', 'Monthly Bonuses', 'Rakeback', 'Level Up Bonuses', 'Bonus Growth']
    },
    {
      name: 'Gold',
      wager: '$150,000,000',
      color: '#FFD700',
      features: ['Weekly Bonuses', 'Monthly Bonuses', 'Rakeback', 'Level Up Bonuses', 'Bonus Growth']
    },
    {
      name: 'Platinum',
      wager: '$500,000,000',
      color: '#b9f2ff',
      features: ['Weekly Bonuses', 'Monthly Bonuses', 'Rakeback', 'Level Up Bonuses', 'Bonus Growth', 'Daily Reloads / Premium']
    },
    {
      name: 'Diamond',
      wager: '$5,000,000,000',
      color: '#1475e1',
      features: ['VIP Support Bonus', 'Weekly & Monthly Bonuses', 'Renewable Premium Bonus', 'Level Up Bonuses', 'Rakeback', 'Dedicated VIP Support']
    },
    {
      name: 'Champion',
      wager: '$50,000,000,000',
      color: '#ff3366',
      features: ['Ultimate Casino Experience', 'Customized Benefits', 'Bespoke Bonuses', 'Highest Return Rates', 'Dedicated VIP Support']
    }
  ];

  return (
    <div className="max-w-[1200px] mx-auto p-4 md:p-8 space-y-10 animate-in fade-in duration-500 pb-24">
      
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#1a2c38] to-[#0f212e] border border-[#213743] p-8 md:p-12 shadow-2xl">
        <div className="absolute top-0 right-0 w-64 h-64 bg-[#ffcc00] opacity-5 rounded-full blur-[100px] pointer-events-none"></div>
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-[#1475e1] opacity-5 rounded-full blur-[100px] pointer-events-none"></div>
        
        <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
          <div>
            <h1 className="text-4xl md:text-5xl font-black text-white mb-4 leading-tight">
              <span className="text-[#ffcc00]">VIP Club</span>
            </h1>
            <p className="text-gray-400 text-lg mb-8 max-w-lg leading-relaxed">
              Experience the ultimate casino rewards program. Earn exclusive bonuses, dedicated support, and level up to unlock unprecedented benefits.
            </p>

            {!isAuthenticated ? (
              <button 
                onClick={() => setLoginOpen(true)}
                className="bg-[#1475e1] hover:bg-[#105fb8] text-white font-bold py-3 px-8 rounded-lg transition-colors text-lg shadow-[0_0_15px_rgba(20,117,225,0.4)]"
              >
                Join Now to Start Earning
              </button>
            ) : vipInfo ? (
              <div className="bg-[#0f212e]/80 p-5 rounded-xl border border-[#213743] backdrop-blur-sm">
                <div className="flex justify-between items-end mb-2">
                  <div>
                    <h3 className="font-bold text-white text-xl">{user?.username}</h3>
                    <div className="text-gray-400 text-sm mt-1">Progress: {vipInfo.progressPercent.toFixed(2)}%</div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm text-gray-500 mb-1">Current Tier</div>
                    <div className="text-lg font-black" style={{ color: vipInfo.currentTier.color }}>
                      {vipInfo.currentTier.name}
                    </div>
                  </div>
                </div>

                <div className="w-full h-4 bg-[#1a2c38] rounded-full overflow-hidden mt-4 border border-[#213743] shadow-inner">
                  <div 
                    className="h-full rounded-full transition-all duration-1000 relative overflow-hidden"
                    style={{ width: `${vipInfo.progressPercent}%`, backgroundColor: vipInfo.currentTier.color }}
                  >
                    <div className="absolute inset-0 bg-white/20 w-full h-full animate-[shimmer_2s_infinite]"></div>
                  </div>
                </div>

                <div className="text-sm text-gray-400 mt-3 flex justify-between items-center">
                  <span>Wagered: <span className="text-white">${vipInfo.wageredInCurrentTier.toLocaleString()}</span></span>
                  {vipInfo.currentTier.name !== vipInfo.nextTier.name && (
                    <span className="flex items-center gap-2">
                      Next: <span style={{ color: vipInfo.nextTier.color }} className="font-bold">{vipInfo.nextTier.name}</span>
                    </span>
                  )}
                </div>
              </div>
            ) : null}
          </div>
          
          <div className="hidden md:flex justify-center items-center">
            <Trophy size={200} className="text-[#ffcc00] drop-shadow-[0_0_50px_rgba(255,204,0,0.3)] animate-[bounce_3s_ease-in-out_infinite]" strokeWidth={1} />
          </div>
        </div>
      </section>

      <section className="space-y-6">
        <div className="text-center mb-10">
          <h2 className="text-3xl font-black text-white mb-3">VIP Club Benefits</h2>
          <p className="text-gray-400 max-w-2xl mx-auto">As you climb the ranks, the rewards get more generous. Here is what you can expect as a VIP member.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <BenefitCard 
            icon={<DollarSign size={24} />} 
            title="Rakeback" 
            desc="Earn daily, weekly, and monthly returns on the house edge of every bet you place, win or lose." 
            color="text-yellow-500" 
            bg="bg-yellow-500/10"
          />
          <BenefitCard 
            icon={<Gift size={24} />} 
            title="Level Up Bonuses" 
            desc="Receive a massive baseline bonus every time you reach a new VIP tier, plus extra based on recent play." 
            color="text-[#1475e1]" 
            bg="bg-[#1475e1]/10"
          />
          <BenefitCard 
            icon={<Calendar size={24} />} 
            title="Weekly Boost" 
            desc="A dedicated boost provided every week based on your previous 7 days of wagering activity." 
            color="text-green-500" 
            bg="bg-green-500/10"
          />
          <BenefitCard 
            icon={<UserCog size={24} />} 
            title="VIP Support" 
            desc="From Platinum onwards, enjoy much faster response times and dedicated support from site management." 
            color="text-purple-500" 
            bg="bg-purple-500/10"
          />
        </div>
      </section>

      <section className="space-y-6">
        <div className="text-center mb-8">
          <h2 className="text-3xl font-black text-white mb-3">VIP Level System</h2>
        </div>
        
        <div className="relative group">
          <button 
            onClick={scrollLeft}
            className="absolute -left-4 top-1/2 -translate-y-1/2 z-10 bg-[#1a2c38] border border-[#213743] hover:bg-[#213743] text-white p-3 rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition-opacity"
          >
            <ChevronLeft size={24} />
          </button>

          <div 
            ref={scrollRef}
            className="flex overflow-x-auto gap-6 pb-8 snap-x custom-scrollbar pt-10"
            style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
          >
            {tierGroups.map((tier, idx) => (
              <div key={idx} className="shrink-0 w-[300px] snap-center">
                <div className="relative flex justify-center mb-8">
                  {idx > 0 && <div className="absolute top-1/2 -left-[50%] right-[50%] h-[2px] bg-[#213743] -z-10" />}
                  {idx < tierGroups.length - 1 && <div className="absolute top-1/2 left-[50%] -right-[50%] h-[2px] bg-[#213743] -z-10" />}
                  
                  <div className="bg-[#0f212e] p-2 rounded-full border border-[#213743]">
                    <Trophy size={20} style={{ color: tier.color }} />
                  </div>
                </div>

                <div className="bg-[#1a2c38] border border-[#213743] rounded-2xl p-6 h-[400px] flex flex-col hover:border-[#2f4553] transition-colors relative shadow-xl">
                  <div className="inline-block px-3 py-1 rounded-md text-sm font-bold w-max mb-6" style={{ backgroundColor: `${tier.color}20`, color: tier.color }}>
                    {tier.name}
                  </div>
                  
                  <div className="mb-6">
                    <div className="text-3xl font-black text-white mb-1 tracking-tight">{tier.wager}</div>
                    <div className="text-gray-400 text-sm font-medium">Wager required</div>
                  </div>

                  <div className="space-y-3 flex-1 overflow-y-auto pr-2 custom-scrollbar-thin">
                    {tier.features.map((feat, fidx) => (
                      <div key={fidx} className="flex items-start gap-3 text-sm">
                        <CheckCircle2 size={18} className="shrink-0 mt-0.5" style={{ color: tier.color }} />
                        <span className="text-gray-300 font-medium leading-tight">{feat}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <button 
            onClick={scrollRight}
            className="absolute -right-4 top-1/2 -translate-y-1/2 z-10 bg-[#1a2c38] border border-[#213743] hover:bg-[#213743] text-white p-3 rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition-opacity"
          >
            <ChevronRight size={24} />
          </button>
        </div>
      </section>

    </div>
  );
}

function BenefitCard({ icon, title, desc, color, bg }: { icon: React.ReactNode, title: string, desc: string, color: string, bg: string }) {
  return (
    <div className="bg-[#0f212e] p-6 rounded-2xl border border-[#213743] hover:border-[#2f4553] transition-colors group shadow-lg">
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${bg} ${color} mb-5 group-hover:scale-110 transition-transform`}>
        {icon}
      </div>
      <h4 className="text-lg font-bold text-white mb-2">{title}</h4>
      <p className="text-gray-400 text-sm leading-relaxed">{desc}</p>
    </div>
  );
}
