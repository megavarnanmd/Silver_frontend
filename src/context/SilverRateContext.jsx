import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { silverRateAPI } from '../utils/api';

const SilverRateContext = createContext(null);

export const useSilverRate = () => {
    const context = useContext(SilverRateContext);
    if (!context) throw new Error('useSilverRate must be used within SilverRateProvider');
    return context;
};

export const SilverRateProvider = ({ children }) => {
    const [rate, setRate] = useState({
        ratePerGram: 92.50,
        lastUpdated: new Date().toISOString(),
        source: 'loading',
        gstPercent: 3,
    });
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [recentlyUpdated, setRecentlyUpdated] = useState(false);

    // Helper to apply rate data to state
    const applyRate = (data) => {
        if (data && data.ratePerGram > 0) {
            setRate({
                ratePerGram: data.ratePerGram,
                lastUpdated: data.updatedAt || data.createdAt || new Date().toISOString(),
                source: data.source || 'manual',
                gstPercent: data.gstPercent || 3,
            });
        }
    };

    // Load current rate from database (no external API call)
    // This preserves the last saved/overridden rate across page refreshes
    const loadRate = useCallback(async () => {
        try {
            const data = await silverRateAPI.getCurrent();
            applyRate(data);
        } catch {
            console.warn('Could not load silver rate from server');
        }
    }, []);

    // Manually refresh from live APIs (admin action)
    const fetchRate = useCallback(async () => {
        setIsRefreshing(true);
        try {
            const data = await silverRateAPI.refresh();
            applyRate(data);
            setRecentlyUpdated(true);
            setTimeout(() => setRecentlyUpdated(false), 5 * 60 * 1000);
        } catch {
            console.warn('Live rate fetch failed');
        } finally {
            setIsRefreshing(false);
        }
    }, []);

    // Manual override (admin only) — hits PUT /api/silver-rate
    const overrideRate = useCallback(async (newRate) => {
        try {
            const data = await silverRateAPI.override(Number(newRate));
            applyRate(data);
            setRecentlyUpdated(true);
            setTimeout(() => setRecentlyUpdated(false), 5 * 60 * 1000);
        } catch (err) {
            console.error('Rate override failed:', err);
        }
    }, []);

    // On mount: load persisted rate from DB (NOT from external API)
    useEffect(() => {
        loadRate();
    }, [loadRate]);

    return (
        <SilverRateContext.Provider value={{
            rate,
            ratePerGram: rate.ratePerGram,
            lastUpdated: rate.lastUpdated,
            source: rate.source,
            isRefreshing,
            recentlyUpdated,
            fetchRate,
            overrideRate,
        }}>
            {children}
        </SilverRateContext.Provider>
    );
};

export default SilverRateContext;
