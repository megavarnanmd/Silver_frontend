import { useSilverRate } from '../context/SilverRateContext';

// Re-export the context hook for convenience
// Additional silver rate utilities can be added here
export { useSilverRate };

export const useFormattedRate = () => {
    const { ratePerGram } = useSilverRate();
    return `₹${ratePerGram.toFixed(2)}/g`;
};
