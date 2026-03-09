import { TrendingUp, TrendingDown } from 'lucide-react';

const KPICard = ({ label, value, trend, trendLabel, staggerIndex = 0, onClick }) => {
    const isPositive = trend > 0;
    const TrendIcon = isPositive ? TrendingUp : TrendingDown;

    return (
        <div
            className={`kpi-card animate-slide-up stagger-${staggerIndex + 1}`}
            onClick={onClick}
            style={onClick ? { cursor: 'pointer' } : {}}
        >
            <div className="kpi-card-label">{label}</div>
            <div className="kpi-card-value">{value}</div>
            {trend !== undefined && (
                <div className={`kpi-card-trend ${isPositive ? 'kpi-trend-up' : 'kpi-trend-down'}`}>
                    <TrendIcon size={14} />
                    <span>{Math.abs(trend)}% {trendLabel || 'vs last period'}</span>
                </div>
            )}
        </div>
    );
};

export default KPICard;
