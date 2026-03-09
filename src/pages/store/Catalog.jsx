import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { CATEGORIES, CATEGORY_GROUPS, PURITY_OPTIONS, GENDER_OPTIONS } from '../../utils/mockData';
import { productsAPI } from '../../utils/api';
import ProductCard from '../../components/products/ProductCard';
import { useDebounce } from '../../hooks/useDebounce';
import { Search, SlidersHorizontal } from 'lucide-react';
import './Catalog.css';

const SORT_OPTIONS = [
    { value: 'newest', label: 'Newest' },
    { value: 'price-low', label: 'Price: Low → High' },
    { value: 'price-high', label: 'Price: High → Low' },
    { value: 'weight', label: 'Weight' },
];

const Catalog = () => {
    const [allProducts, setAllProducts] = useState([]);
    const [search, setSearch] = useState('');
    const [category, setCategory] = useState('');
    const [gender, setGender] = useState('');
    const [purity, setPurity] = useState('');
    const [sortBy, setSortBy] = useState('newest');
    const [showFilters, setShowFilters] = useState(false);

    useEffect(() => {
        productsAPI.getAll().then(setAllProducts).catch(console.error);
    }, []);

    const debouncedSearch = useDebounce(search, 300);

    const filtered = useMemo(() => {
        let result = [...allProducts];

        if (debouncedSearch) {
            const q = debouncedSearch.toLowerCase();
            result = result.filter(p =>
                p.name.toLowerCase().includes(q) ||
                p.sku.toLowerCase().includes(q) ||
                p.category.toLowerCase().includes(q)
            );
        }

        if (category) {
            result = result.filter(p => {
                const pc = (p.category || '').toLowerCase();
                const fc = category.toLowerCase();
                return pc === fc || pc === fc.replace(/s$/, '') || pc + 's' === fc;
            });
        }

        if (purity) {
            result = result.filter(p => p.purity === Number(purity));
        }

        if (gender) {
            result = result.filter(p => (p.gender || 'unisex') === gender);
        }

        switch (sortBy) {
            case 'price-low':
                result.sort((a, b) => a.weightGrams - b.weightGrams);
                break;
            case 'price-high':
                result.sort((a, b) => b.weightGrams - a.weightGrams);
                break;
            case 'weight':
                result.sort((a, b) => a.weightGrams - b.weightGrams);
                break;
            default:
                result.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        }

        return result;
    }, [allProducts, debouncedSearch, category, gender, purity, sortBy]);

    return (
        <div className="catalog-page">
            <div className="container">
                <div className="catalog-header">
                    <h1>Catalog</h1>
                    <p className="catalog-count">{filtered.length} pieces</p>
                </div>

                {/* Search & Controls */}
                <div className="catalog-controls">
                    <div className="catalog-search">
                        <Search size={18} className="search-icon" />
                        <input
                            type="text"
                            className="input-field"
                            placeholder="Search by name, SKU, or category..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>
                    <div className="catalog-sort">
                        <select
                            className="input-field"
                            value={sortBy}
                            onChange={(e) => setSortBy(e.target.value)}
                        >
                            {SORT_OPTIONS.map(opt => (
                                <option key={opt.value} value={opt.value}>{opt.label}</option>
                            ))}
                        </select>
                    </div>
                    <button className="btn btn-secondary btn-sm filter-toggle" onClick={() => setShowFilters(!showFilters)}>
                        <SlidersHorizontal size={14} />
                        Filters
                    </button>
                </div>

                <div className="catalog-body">
                    {/* Filter Sidebar */}
                    <aside className={`catalog-filters ${showFilters ? 'show' : ''}`}>
                        <h4>Category</h4>
                        <div className="filter-options">
                            <button
                                className={`filter-option ${category === '' ? 'active' : ''}`}
                                onClick={() => setCategory('')}
                            >
                                All
                            </button>
                            {CATEGORY_GROUPS.map(group => (
                                <div key={group.key} className="filter-group">
                                    <span className="filter-group-label">{group.label}</span>
                                    {CATEGORIES.filter(c => c.group === group.key).map(cat => (
                                        <button
                                            key={cat.value}
                                            className={`filter-option ${category === cat.value ? 'active' : ''}`}
                                            onClick={() => setCategory(cat.value)}
                                        >
                                            {cat.label}
                                        </button>
                                    ))}
                                </div>
                            ))}
                        </div>

                        <h4>Gender</h4>
                        <div className="filter-options">
                            <button
                                className={`filter-option ${gender === '' ? 'active' : ''}`}
                                onClick={() => setGender('')}
                            >
                                All
                            </button>
                            {GENDER_OPTIONS.map(opt => (
                                <button
                                    key={opt.value}
                                    className={`filter-option ${gender === opt.value ? 'active' : ''}`}
                                    onClick={() => setGender(opt.value)}
                                >
                                    {opt.label}
                                </button>
                            ))}
                        </div>

                        <h4>Purity</h4>
                        <div className="filter-options">
                            <button
                                className={`filter-option ${purity === '' ? 'active' : ''}`}
                                onClick={() => setPurity('')}
                            >
                                All
                            </button>
                            {PURITY_OPTIONS.map(opt => (
                                <button
                                    key={opt.value}
                                    className={`filter-option ${purity === String(opt.value) ? 'active' : ''}`}
                                    onClick={() => setPurity(String(opt.value))}
                                >
                                    {opt.label}
                                </button>
                            ))}
                        </div>
                    </aside>

                    {/* Product Grid */}
                    <div className="catalog-grid">
                        {filtered.length === 0 ? (
                            <div className="catalog-empty">
                                <p>No products found matching your criteria.</p>
                            </div>
                        ) : (
                            filtered.map((product, i) => (
                                <Link key={product._id} to={`/product/${product._id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                                    <ProductCard product={product} featured={i === 0} />
                                </Link>
                            ))
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Catalog;
