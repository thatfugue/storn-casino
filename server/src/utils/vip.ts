export const VIP_TIERS = [
  { name: 'None', wagerRequired: 0, color: '#9CA3AF', icon: 'User' },
  { name: 'Bronze I', wagerRequired: 10_000_000, color: '#cd7f32', icon: 'Shield' },
  { name: 'Bronze II', wagerRequired: 20_000_000, color: '#cd7f32', icon: 'Shield' },
  { name: 'Bronze III', wagerRequired: 30_000_000, color: '#cd7f32', icon: 'Shield' },
  { name: 'Silver I', wagerRequired: 50_000_000, color: '#C0C0C0', icon: 'Medal' },
  { name: 'Silver II', wagerRequired: 75_000_000, color: '#C0C0C0', icon: 'Medal' },
  { name: 'Silver III', wagerRequired: 100_000_000, color: '#C0C0C0', icon: 'Medal' },
  { name: 'Gold I', wagerRequired: 150_000_000, color: '#FFD700', icon: 'Crown' },
  { name: 'Gold II', wagerRequired: 200_000_000, color: '#FFD700', icon: 'Crown' },
  { name: 'Gold III', wagerRequired: 250_000_000, color: '#FFD700', icon: 'Crown' },
  { name: 'Platinum I', wagerRequired: 500_000_000, color: '#b9f2ff', icon: 'Diamond' },
  { name: 'Platinum II', wagerRequired: 750_000_000, color: '#b9f2ff', icon: 'Diamond' },
  { name: 'Platinum III', wagerRequired: 1_000_000_000, color: '#b9f2ff', icon: 'Diamond' },
  { name: 'Diamond', wagerRequired: 5_000_000_000, color: '#1475e1', icon: 'Gem' },
  { name: 'Champion', wagerRequired: 50_000_000_000, color: '#ff3366', icon: 'Trophy' },
];

export const getVipInfo = (totalWagered: number, vipLevelOverride?: string | null) => {
  if (vipLevelOverride) {
    const forcedTierIndex = VIP_TIERS.findIndex(t => t.name === vipLevelOverride);
    if (forcedTierIndex !== -1) {
      return {
        currentTier: VIP_TIERS[forcedTierIndex],
      };
    }
  }

  let currentTierIndex = 0;
  for (let i = VIP_TIERS.length - 1; i >= 0; i--) {
    if (totalWagered >= VIP_TIERS[i].wagerRequired) {
      currentTierIndex = i;
      break;
    }
  }

  return {
    currentTier: VIP_TIERS[currentTierIndex]
  };
};
