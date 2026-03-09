const Skeleton = ({ variant = 'text', width, height, count = 1, className = '' }) => {
    const items = Array.from({ length: count }, (_, i) => i);

    const getClass = () => {
        switch (variant) {
            case 'title': return 'skeleton skeleton-title';
            case 'card': return 'skeleton skeleton-card';
            default: return 'skeleton skeleton-text';
        }
    };

    return items.map(i => (
        <div
            key={i}
            className={`${getClass()} ${className}`}
            style={{
                ...(width && { width }),
                ...(height && { height }),
            }}
        />
    ));
};

export default Skeleton;
