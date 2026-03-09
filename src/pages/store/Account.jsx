import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { loyaltyAPI } from '../../utils/api';
import { getTierLabel, getNextTierInfo, calculateRedemptionValue, TIER_THRESHOLDS } from '../../utils/loyaltyEngine';
import { formatCurrency } from '../../utils/priceCalculator';
import { Link } from 'react-router-dom';
import { User, ShoppingBag, Heart, LogOut, Award, TrendingUp, Gift } from 'lucide-react';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import { format } from 'date-fns';
import './Account.css';

const TIER_COLORS = {
    bronze: '#cd7f32',
    silver: '#8b95a8',
    gold: '#f59e0b',
};

const Account = () => {
    const { user, logout } = useAuth();
    const [loyaltyData, setLoyaltyData] = useState(null);
    const [loyaltyLoading, setLoyaltyLoading] = useState(true);

    useEffect(() => {
        if (user) {
            loyaltyAPI.getMyPoints()
                .then(data => setLoyaltyData(data))
                .catch(() => setLoyaltyData(null))
                .finally(() => setLoyaltyLoading(false));
        } else {
            setLoyaltyLoading(false);
        }
    }, [user]);

    const nextTierInfo = loyaltyData ? getNextTierInfo(loyaltyData.totalSpend) : null;
    const tierProgress = loyaltyData ? (() => {
        const tier = loyaltyData.tier || 'bronze';
        const thresholds = TIER_THRESHOLDS[tier];
        if (tier === 'gold') return 100;
        const nextMin = tier === 'bronze' ? TIER_THRESHOLDS.silver.min : TIER_THRESHOLDS.gold.min;
        return Math.min(100, Math.round((loyaltyData.totalSpend / nextMin) * 100));
    })() : 0;

    return (
        <div className="account-page">
            <div className="container">
                <h1>My Account</h1>

                <div className="account-grid">
                    {/* Profile card */}
                    <div className="account-card account-profile">
                        <div className="account-avatar">
                            {user?.name?.charAt(0) || 'U'}
                        </div>
                        <h2>{user?.name}</h2>
                        <p className="account-email">{user?.email}</p>
                        <span className="account-role-badge">
                            {user?.role}
                        </span>
                    </div>

                    {/* Loyalty Points Card */}
                    <div className="account-card loyalty-card">
                        <div className="loyalty-card-header">
                            <Award size={22} style={{ color: TIER_COLORS[loyaltyData?.tier || 'bronze'] }} />
                            <h3>Loyalty Points</h3>
                        </div>

                        {loyaltyLoading ? (
                            <p className="loyalty-loading">Loading your points...</p>
                        ) : loyaltyData && (loyaltyData.loyaltyPoints > 0 || loyaltyData.totalOrders > 0) ? (
                            <>
                                <div className="loyalty-balance-row">
                                    <div className="loyalty-balance">
                                        <span className="loyalty-balance-value mono">{loyaltyData.loyaltyPoints}</span>
                                        <span className="loyalty-balance-label">points available</span>
                                    </div>
                                    <div className="loyalty-balance-worth">
                                        <Gift size={14} />
                                        <span>Worth <strong className="mono">{formatCurrency(calculateRedemptionValue(loyaltyData.loyaltyPoints))}</strong></span>
                                    </div>
                                </div>

                                {/* Tier badge + progress */}
                                <div className="loyalty-tier-section">
                                    <div className="loyalty-tier-badge" style={{ background: TIER_COLORS[loyaltyData.tier || 'bronze'] }}>
                                        {getTierLabel(loyaltyData.tier || 'bronze')}
                                    </div>
                                    {nextTierInfo && (
                                        <div className="loyalty-tier-progress">
                                            <div className="loyalty-progress-bar">
                                                <div className="loyalty-progress-fill" style={{ width: `${tierProgress}%`, background: TIER_COLORS[loyaltyData.tier || 'bronze'] }} />
                                            </div>
                                            <span className="loyalty-progress-text">
                                                {formatCurrency(nextTierInfo.amountNeeded)} to {nextTierInfo.nextTierLabel}
                                            </span>
                                        </div>
                                    )}
                                </div>

                                {/* Quick stats */}
                                <div className="loyalty-stats">
                                    <div className="loyalty-stat">
                                        <TrendingUp size={14} />
                                        <span>{formatCurrency(loyaltyData.totalSpend)} total spend</span>
                                    </div>
                                    <div className="loyalty-stat">
                                        <ShoppingBag size={14} />
                                        <span>{loyaltyData.totalOrders} orders</span>
                                    </div>
                                </div>

                                {/* Recent points history */}
                                {loyaltyData.pointsHistory?.length > 0 && (
                                    <div className="loyalty-history">
                                        <h4>Recent Activity</h4>
                                        {loyaltyData.pointsHistory.slice(-5).reverse().map((entry, i) => (
                                            <div key={i} className="loyalty-history-entry">
                                                <span className="loyalty-history-date">
                                                    {format(new Date(entry.date), 'dd MMM')}
                                                </span>
                                                <span className="loyalty-history-note">{entry.note || entry.orderId}</span>
                                                <span className={`loyalty-history-points mono ${entry.type === 'earned' ? 'earned' : 'redeemed'}`}>
                                                    {entry.type === 'earned' ? '+' : '-'}{entry.points}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </>
                        ) : (
                            <div className="loyalty-empty">
                                <p>Start earning loyalty points by placing orders!</p>
                                <p className="loyalty-empty-sub">Earn 1 point per ₹100 spent. Redeem 1 point = ₹0.25</p>
                            </div>
                        )}
                    </div>

                    {/* Quick links */}
                    <div className="account-actions">
                        <Link to="/account/orders" className="account-action-card">
                            <ShoppingBag size={24} />
                            <div>
                                <h3>My Orders</h3>
                                <p>View your order history and track deliveries</p>
                            </div>
                        </Link>

                        <Link to="/catalog" className="account-action-card">
                            <Heart size={24} />
                            <div>
                                <h3>Browse Catalog</h3>
                                <p>Explore our latest silver jewellery collection</p>
                            </div>
                        </Link>

                        <button className="account-action-card account-action-logout" onClick={logout}>
                            <LogOut size={24} />
                            <div>
                                <h3>Sign Out</h3>
                                <p>Log out of your account</p>
                            </div>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Account;
