const VARIANT_MAP = {
    success: 'badge-success',
    warning: 'badge-warning',
    danger: 'badge-danger',
    info: 'badge-info',
    bronze: 'badge-bronze',
    silver: 'badge-silver',
    gold: 'badge-gold',
};

const Badge = ({ children, variant = 'info', pulse = false, className = '' }) => {
    const classes = [
        'badge',
        VARIANT_MAP[variant] || 'badge-info',
        pulse && 'animate-pulse',
        className,
    ].filter(Boolean).join(' ');

    return <span className={classes}>{children}</span>;
};

export default Badge;
