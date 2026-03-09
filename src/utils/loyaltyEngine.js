// Loyalty points engine
// 1 point per ₹100 spent, 1 point = ₹0.25 redemption

export const POINTS_PER_RUPEE = 0.01; // 1 point per ₹100
export const POINTS_REDEMPTION_VALUE = 0.25; // 1 point = ₹0.25

export const TIER_THRESHOLDS = {
    bronze: { min: 0, max: 4999, label: 'Bronze' },
    silver: { min: 5000, max: 24999, label: 'Silver' },
    gold: { min: 25000, max: Infinity, label: 'Gold' },
};

export const calculatePointsEarned = (amountSpent) => {
    return Math.floor(amountSpent * POINTS_PER_RUPEE);
};

export const calculateRedemptionValue = (points) => {
    return points * POINTS_REDEMPTION_VALUE;
};

export const getTier = (totalSpend) => {
    if (totalSpend >= TIER_THRESHOLDS.gold.min) return 'gold';
    if (totalSpend >= TIER_THRESHOLDS.silver.min) return 'silver';
    return 'bronze';
};

export const getTierLabel = (tier) => {
    return TIER_THRESHOLDS[tier]?.label || 'Bronze';
};

export const getNextTierInfo = (totalSpend) => {
    const currentTier = getTier(totalSpend);
    if (currentTier === 'gold') return null;

    const nextTier = currentTier === 'bronze' ? 'silver' : 'gold';
    const needed = TIER_THRESHOLDS[nextTier].min - totalSpend;

    return {
        nextTier,
        nextTierLabel: getTierLabel(nextTier),
        amountNeeded: needed,
    };
};
