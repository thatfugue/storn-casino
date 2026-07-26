export interface VipTier {
  name: string;
  wagerRequired: number;
  color: string;
  icon: string;
}

export const VIP_TIERS: VipTier[] = [
  { name: 'None', wagerRequired: 0, color: '#9CA3AF', icon: 'User' },
  { name: 'Bronze I', wagerRequired: 10_000_000, color: '#cd7f32', icon: 'Medal' },
  { name: 'Bronze II', wagerRequired: 20_000_000, color: '#cd7f32', icon: 'Medal' },
  { name: 'Bronze III', wagerRequired: 30_000_000, color: '#cd7f32', icon: 'Medal' },
  { name: 'Silver I', wagerRequired: 50_000_000, color: '#C0C0C0', icon: 'Star' },
  { name: 'Silver II', wagerRequired: 75_000_000, color: '#C0C0C0', icon: 'Star' },
  { name: 'Silver III', wagerRequired: 100_000_000, color: '#C0C0C0', icon: 'Star' },
  { name: 'Gold I', wagerRequired: 150_000_000, color: '#FFD700', icon: 'Crown' },
  { name: 'Gold II', wagerRequired: 200_000_000, color: '#FFD700', icon: 'Crown' },
  { name: 'Gold III', wagerRequired: 250_000_000, color: '#FFD700', icon: 'Crown' },
  { name: 'Platinum I', wagerRequired: 500_000_000, color: '#b9f2ff', icon: 'Diamond' },
  { name: 'Platinum II', wagerRequired: 750_000_000, color: '#b9f2ff', icon: 'Diamond' },
  { name: 'Platinum III', wagerRequired: 1_000_000_000, color: '#b9f2ff', icon: 'Diamond' },
  { name: 'Diamond', wagerRequired: 5_000_000_000, color: '#1475e1', icon: 'Gem' },
  { name: 'Champion', wagerRequired: 50_000_000_000, color: '#ff3366', icon: 'Trophy' },
];

export const getVipInfo = (totalWageredIn: number | string | null | undefined, override?: string | null) => {
  const totalWagered = Number(totalWageredIn) || 0;

  if (override) {
    const tier = VIP_TIERS.find(t => t.name.toLowerCase() === override.toLowerCase());
    if (tier) {
      const currentIndex = VIP_TIERS.indexOf(tier);
      const nextTier = currentIndex < VIP_TIERS.length - 1 ? VIP_TIERS[currentIndex + 1] : tier;
      const tierRange = nextTier.wagerRequired - tier.wagerRequired;
      return {
        currentTier: tier,
        nextTier: nextTier,
        progressPercent: 100, 
        wageredInCurrentTier: totalWagered,
        wagerNeededForNext: tierRange > 0 ? tierRange : 0
      };
    }
  }

  let currentTier = VIP_TIERS[0];
  let nextTier = VIP_TIERS[1];
  let currentTierIndex = 0;

  for (let i = 0; i < VIP_TIERS.length; i++) {
    if (totalWagered >= VIP_TIERS[i].wagerRequired) {
      currentTier = VIP_TIERS[i];
      currentTierIndex = i;
    } else {
      break;
    }
  }

  if (currentTierIndex < VIP_TIERS.length - 1) {
    nextTier = VIP_TIERS[currentTierIndex + 1];
  } else {
    nextTier = currentTier;
  }

  if (currentTier === nextTier) {
    return {
      currentTier,
      nextTier,
      progressPercent: 100,
      wageredInCurrentTier: totalWagered,
      wagerNeededForNext: 0
    };
  }

  const nextTierBase = nextTier.wagerRequired;
  const progressPercent = Math.min(100, Math.max(0, (totalWagered / nextTierBase) * 100));

  return {
    currentTier,
    nextTier,
    progressPercent,
    wageredInCurrentTier: totalWagered,
    wagerNeededForNext: nextTierBase - totalWagered
  };
};
