import { useState } from 'react';
import { useSilverRate } from '../../context/SilverRateContext';
import { useAuth } from '../../context/AuthContext';
import RateUpdateModal from './RateUpdateModal';
import { formatDistanceToNow } from 'date-fns';
import { RefreshCw } from 'lucide-react';

const RateTicker = () => {
    const { ratePerGram, lastUpdated, source, recentlyUpdated, isRefreshing, fetchRate } = useSilverRate();
    const { isAdmin } = useAuth();
    const [showOverride, setShowOverride] = useState(false);

    const timeAgo = lastUpdated ? formatDistanceToNow(new Date(lastUpdated), { addSuffix: true }) : '';

    return (
        <>
            <div className="rate-bar">
                <span>SILVER RATE</span>
                <span className={`rate-value ${recentlyUpdated ? 'animate-pulse' : ''}`}>
                    ₹{ratePerGram.toFixed(2)}/g
                </span>
                <span className="rate-updated">{timeAgo}</span>
                <span className="rate-source">{source}</span>
                <button
                    className="rate-refresh-btn"
                    onClick={fetchRate}
                    disabled={isRefreshing}
                    title="Refresh rate"
                    style={{
                        background: 'none',
                        border: '1px solid rgba(255,255,255,0.2)',
                        color: 'white',
                        padding: '2px 6px',
                        cursor: 'pointer',
                        borderRadius: '2px',
                        display: 'flex',
                        alignItems: 'center',
                        fontSize: '0.6875rem',
                        gap: '4px',
                    }}
                >
                    <RefreshCw size={12} className={isRefreshing ? 'animate-pulse' : ''} />
                </button>
                {isAdmin && (
                    <button
                        onClick={() => setShowOverride(true)}
                        style={{
                            background: 'rgba(255,255,255,0.1)',
                            border: '1px solid rgba(255,255,255,0.3)',
                            color: 'white',
                            padding: '2px 10px',
                            cursor: 'pointer',
                            borderRadius: '2px',
                            fontSize: '0.625rem',
                            fontWeight: '600',
                            textTransform: 'uppercase',
                            letterSpacing: '0.06em',
                            fontFamily: 'var(--font-body)',
                        }}
                    >
                        Override Rate
                    </button>
                )}
            </div>

            {isAdmin && (
                <RateUpdateModal
                    isOpen={showOverride}
                    onClose={() => setShowOverride(false)}
                />
            )}
        </>
    );
};

export default RateTicker;
