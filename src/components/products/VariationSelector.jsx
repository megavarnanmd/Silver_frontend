import './VariationSelector.css';

const VariationSelector = ({ variations, selected, onSelect, label }) => {
    // Group variations by label type
    const groupedByLabel = variations.reduce((acc, v) => {
        if (!acc[v.label]) acc[v.label] = [];
        acc[v.label].push(v.value);
        return acc;
    }, {});

    const groups = Object.entries(groupedByLabel);
    if (groups.length === 0) return null;

    return (
        <div className="variation-selector">
            {groups.map(([groupLabel, values]) => (
                <div key={groupLabel} className="variation-group">
                    <span className="variation-label">{label || groupLabel}</span>
                    <div className="variation-controls">
                        {values.map(value => {
                            const key = `${groupLabel}: ${value}`;
                            const isActive = selected === key;
                            return (
                                <button
                                    key={value}
                                    className={`variation-option ${isActive ? 'active' : ''}`}
                                    onClick={() => onSelect(key)}
                                >
                                    {value}
                                </button>
                            );
                        })}
                    </div>
                </div>
            ))}
        </div>
    );
};

export default VariationSelector;
