import { useState, useEffect, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { productsAPI } from '../../utils/api';
import { useSilverRate } from '../../context/SilverRateContext';
import { useCart } from '../../context/CartContext';
import { calculatePrice, formatCurrency } from '../../utils/priceCalculator';
import { calculatePointsEarned } from '../../utils/loyaltyEngine';
import VariationSelector from '../../components/products/VariationSelector';
import RingSizeFinder from '../../components/products/RingSizeFinder';
import ProductCard from '../../components/products/ProductCard';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import {
    ShoppingCart, ArrowLeft, Award, Star, Truck, Shield, Package,
    MapPin, Minus, Plus, ChevronDown, ChevronUp, Heart, Share2, Zap
} from 'lucide-react';
import './ProductDetail.css';

const API_HOST = 'http://localhost:5000';
const getImageUrl = (imgPath) => {
    if (!imgPath) return null;
    return imgPath.startsWith('http') ? imgPath : `${API_HOST}${imgPath}`;
};

// ── Star Rating Component ──
const StarRating = ({ rating, count, size = 16 }) => (
    <div className="star-rating">
        {[1, 2, 3, 4, 5].map(i => (
            <Star
                key={i}
                size={size}
                className={i <= Math.round(rating) ? 'star-filled' : 'star-empty'}
                fill={i <= Math.round(rating) ? '#f59e0b' : 'none'}
                stroke={i <= Math.round(rating) ? '#f59e0b' : '#d1d5db'}
            />
        ))}
        {count !== undefined && <span className="star-count">({count} reviews)</span>}
    </div>
);

// ── Quantity Selector ──
const QuantitySelector = ({ qty, setQty, max }) => (
    <div className="qty-selector">
        <button className="qty-btn" onClick={() => setQty(Math.max(1, qty - 1))} disabled={qty <= 1}>
            <Minus size={16} />
        </button>
        <span className="qty-value mono">{qty}</span>
        <button className="qty-btn" onClick={() => setQty(Math.min(max, qty + 1))} disabled={qty >= max}>
            <Plus size={16} />
        </button>
    </div>
);

// ── Main Component ──
const ProductDetail = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { ratePerGram } = useSilverRate();
    const { addItem } = useCart();
    const [selectedVariation, setSelectedVariation] = useState(null);
    const [product, setProduct] = useState(null);
    const [loading, setLoading] = useState(true);
    const [selectedImage, setSelectedImage] = useState(0);
    const [quantity, setQuantity] = useState(1);
    const [zoomActive, setZoomActive] = useState(false);
    const [zoomPos, setZoomPos] = useState({ x: 50, y: 50 });
    const [showAllSpecs, setShowAllSpecs] = useState(false);
    const [pincode, setPincode] = useState('');
    const [deliveryInfo, setDeliveryInfo] = useState(null);
    const [similarProducts, setSimilarProducts] = useState([]);
    const [wishlist, setWishlist] = useState(false);
    const [showSizeFinder, setShowSizeFinder] = useState(false);
    const imageRef = useRef(null);

    useEffect(() => {
        setLoading(true);
        productsAPI.getById(id)
            .then(p => {
                setProduct(p);
                setSelectedImage(0);
                setQuantity(1);
                // Fetch similar products
                productsAPI.getAll({ category: p.category, active: 'true' })
                    .then(all => setSimilarProducts(all.filter(x => x._id !== p._id).slice(0, 4)))
                    .catch(() => { });
            })
            .catch(console.error)
            .finally(() => setLoading(false));
    }, [id]);

    if (loading) {
        return (
            <div className="container page-content">
                <div className="pd-skeleton">
                    <div className="pd-skeleton-img shimmer" />
                    <div className="pd-skeleton-info">
                        <div className="shimmer" style={{ height: 20, width: '40%', marginBottom: 12 }} />
                        <div className="shimmer" style={{ height: 28, width: '80%', marginBottom: 16 }} />
                        <div className="shimmer" style={{ height: 16, width: '30%', marginBottom: 24 }} />
                        <div className="shimmer" style={{ height: 48, width: '50%' }} />
                    </div>
                </div>
            </div>
        );
    }

    if (!product) {
        return (
            <div className="container page-content" style={{ textAlign: 'center', padding: '80px 0' }}>
                <h2>Product not found</h2>
                <Link to="/catalog" className="btn btn-primary" style={{ marginTop: '16px' }}>Back to Catalog</Link>
            </div>
        );
    }

    // ── Price Calculations ──
    let pricing;
    if (product.pricingType === 'fixed') {
        const gst = product.fixedPrice * 0.03;
        pricing = { basePrice: product.fixedPrice, making: 0, gst, total: product.fixedPrice + gst };
    } else {
        pricing = calculatePrice(product.weightGrams, product.makingCharge, product.purity, ratePerGram);
    }
    const originalPrice = product.originalPrice || pricing.total * 1.15;
    const discountPercent = Math.round((1 - pricing.total / originalPrice) * 100);
    const points = calculatePointsEarned(pricing.total * quantity);
    const isOutOfStock = product.stock === 0;
    const isLowStock = product.stock > 0 && product.stock <= product.reorderLevel;
    const hasImages = product.images && product.images.length > 0;

    // ── Reviews ──
    const reviews = product.reviews || [];
    const avgRating = reviews.length > 0
        ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length
        : 4.5;

    // ── Auto-generated specs ──
    const extraSpecs = {};
    if (product.specifications) {
        // Mongoose Map comes as plain object over JSON
        const s = product.specifications;
        if (typeof s === 'object' && s !== null) {
            Object.keys(s).forEach(k => { if (k !== '_id') extraSpecs[k] = s[k]; });
        }
    }
    const specs = {
        'Material': `${product.purity || 92.5}% Sterling Silver`,
        'Weight': `${product.weightGrams || 0}g`,
        'Category': product.category ? product.category.charAt(0).toUpperCase() + product.category.slice(1) : 'N/A',
        'Purity': `${product.purity || 92.5}%`,
        'Making Charge': `${product.makingCharge || 0}%`,
        'SKU': product.sku || 'N/A',
        ...extraSpecs,
    };
    const specEntries = Object.entries(specs);
    const visibleSpecs = showAllSpecs ? specEntries : specEntries.slice(0, 5);

    // ── Auto-generated features ──
    const features = (product.features && product.features.length > 0)
        ? product.features
        : [
            `Crafted from ${product.purity || 92.5}% pure sterling silver`,
            `Weight: ${product.weightGrams || 0} grams`,
            'Hallmarked and certified for authenticity',
            'Hypoallergenic and skin-friendly',
            'Comes in premium gift packaging',
            'Easy maintenance with silver polishing cloth',
        ];

    // ── Zoom handlers ──
    const handleMouseMove = (e) => {
        if (!imageRef.current) return;
        const rect = imageRef.current.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width) * 100;
        const y = ((e.clientY - rect.top) / rect.height) * 100;
        setZoomPos({ x, y });
    };

    // ── Delivery check ──
    const checkDelivery = () => {
        if (pincode.length === 6) {
            const days = 3 + Math.floor(Math.random() * 4);
            const date = new Date();
            date.setDate(date.getDate() + days);
            setDeliveryInfo({
                date: date.toLocaleDateString('en-IN', { weekday: 'long', month: 'short', day: 'numeric' }),
                free: pricing.total * quantity > 2000,
            });
        }
    };

    // ── Add to cart / Buy now ──
    const handleAddToCart = () => {
        for (let i = 0; i < quantity; i++) addItem(product, selectedVariation);
    };

    const handleBuyNow = () => {
        for (let i = 0; i < quantity; i++) addItem(product, selectedVariation);
        navigate('/checkout');
    };

    return (
        <div className="product-detail">
            <div className="container">
                {/* Breadcrumb */}
                <div className="pd-breadcrumb">
                    <Link to="/">Home</Link>
                    <span>/</span>
                    <Link to="/catalog">Catalog</Link>
                    <span>/</span>
                    <Link to={`/catalog?category=${product.category}`}>{product.category}</Link>
                    <span>/</span>
                    <span className="pd-breadcrumb-current">{product.name}</span>
                </div>

                <div className="detail-grid">
                    {/* ═══════════ LEFT: IMAGE GALLERY ═══════════ */}
                    <div className="detail-gallery">
                        <div
                            className={`detail-main-image ${zoomActive ? 'zoomed' : ''}`}
                            ref={imageRef}
                            onMouseEnter={() => setZoomActive(true)}
                            onMouseLeave={() => setZoomActive(false)}
                            onMouseMove={handleMouseMove}
                            style={zoomActive && hasImages ? {
                                backgroundImage: `url(${getImageUrl(product.images[selectedImage])})`,
                                backgroundPosition: `${zoomPos.x}% ${zoomPos.y}%`,
                                backgroundSize: '250%',
                            } : {}}
                        >
                            {hasImages ? (
                                <img
                                    src={getImageUrl(product.images[selectedImage])}
                                    alt={product.name}
                                    className={`detail-main-img ${zoomActive ? 'zoom-hidden' : ''}`}
                                />
                            ) : (
                                <div className="detail-image-placeholder">
                                    <span>{product.category}</span>
                                </div>
                            )}
                            {/* Badges on image */}
                            {discountPercent > 0 && (
                                <span className="pd-discount-badge">-{discountPercent}% OFF</span>
                            )}
                        </div>

                        {/* Thumbnails */}
                        {hasImages && product.images.length > 1 && (
                            <div className="detail-thumbnails">
                                {product.images.map((img, i) => (
                                    <button
                                        key={i}
                                        className={`detail-thumb ${i === selectedImage ? 'active' : ''}`}
                                        onClick={() => setSelectedImage(i)}
                                    >
                                        <img src={getImageUrl(img)} alt={`${product.name} ${i + 1}`} />
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* ═══════════ RIGHT: PRODUCT INFO ═══════════ */}
                    <div className="detail-info">
                        {/* Brand & Title */}
                        <span className="pd-brand">{product.brand || 'Radha Velli Mahaal'}</span>
                        <h1 className="detail-name">{product.name}</h1>

                        {/* Rating */}
                        <div className="pd-rating-row">
                            <StarRating rating={avgRating} count={reviews.length || 12} />
                            <span className="pd-sku mono">SKU: {product.sku}</span>
                        </div>

                        {/* Price Section */}
                        <div className="pd-price-card">
                            <div className="pd-price-row">
                                <span className="pd-price-current mono">{formatCurrency(pricing.total)}</span>
                                {discountPercent > 0 && (
                                    <>
                                        <span className="pd-price-original mono">{formatCurrency(originalPrice)}</span>
                                        <span className="pd-price-discount">-{discountPercent}% OFF</span>
                                    </>
                                )}
                            </div>
                            <div className="pd-price-tax">Inclusive of all taxes</div>
                            <div className="pd-price-breakdown">
                                <span>Base: {formatCurrency(pricing.basePrice)}</span>
                                {pricing.making > 0 && <span>Making: {formatCurrency(pricing.making)}</span>}
                                <span>GST: {formatCurrency(pricing.gst)}</span>
                            </div>
                        </div>

                        {/* Stock Status */}
                        <div className="pd-stock">
                            {isOutOfStock ? (
                                <Badge variant="danger">OUT OF STOCK</Badge>
                            ) : isLowStock ? (
                                <Badge variant="warning">ONLY {product.stock} LEFT — Order Soon!</Badge>
                            ) : (
                                <Badge variant="success">IN STOCK</Badge>
                            )}
                            <Badge variant={product.purity === 99.9 ? 'gold' : 'silver'}>
                                {product.purity}% PURITY
                            </Badge>
                        </div>

                        {/* Variations */}
                        {product.variations?.length > 0 && (
                            <div className="pd-section">
                                <VariationSelector
                                    variations={product.variations}
                                    selected={selectedVariation}
                                    onSelect={setSelectedVariation}
                                />
                            </div>
                        )}

                        {/* Quantity + Actions */}
                        {!isOutOfStock && (
                            <div className="pd-actions">
                                <QuantitySelector qty={quantity} setQty={setQuantity} max={product.stock} />
                                <div className="pd-action-buttons">
                                    <Button variant="primary" icon={ShoppingCart} onClick={handleAddToCart}>
                                        ADD TO CART
                                    </Button>
                                    <Button variant="secondary" icon={Zap} onClick={handleBuyNow} className="pd-buy-now">
                                        BUY NOW
                                    </Button>
                                </div>
                                <div className="pd-quick-actions">
                                    <button className={`pd-icon-btn ${wishlist ? 'active' : ''}`} onClick={() => setWishlist(!wishlist)}>
                                        <Heart size={18} fill={wishlist ? '#e11d48' : 'none'} stroke={wishlist ? '#e11d48' : 'currentColor'} />
                                        Wishlist
                                    </button>
                                    <button className="pd-icon-btn" onClick={() => navigator.clipboard?.writeText(window.location.href)}>
                                        <Share2 size={18} />
                                        Share
                                    </button>
                                </div>
                                {/* Find My Size — rings only */}
                                {product.category?.toLowerCase() === 'rings' && (
                                    <button className="btn btn-secondary" style={{ marginTop: 8, width: '100%' }} onClick={() => setShowSizeFinder(true)}>
                                        📏 FIND MY SIZE
                                    </button>
                                )}
                            </div>
                        )}

                        {/* Loyalty Points */}
                        {points > 0 && (
                            <div className="pd-loyalty">
                                <Award size={18} />
                                Earn <strong>{points} loyalty points</strong> with this purchase
                            </div>
                        )}

                        {/* Delivery Details */}
                        <div className="pd-delivery">
                            <h4><Truck size={16} /> Delivery Details</h4>
                            <div className="pd-delivery-input">
                                <MapPin size={16} />
                                <input
                                    type="text"
                                    placeholder="Enter PIN code"
                                    value={pincode}
                                    onChange={(e) => { setPincode(e.target.value.replace(/\D/g, '').slice(0, 6)); setDeliveryInfo(null); }}
                                    maxLength={6}
                                    className="input-field"
                                />
                                <button className="btn btn-secondary btn-sm" onClick={checkDelivery} disabled={pincode.length !== 6}>
                                    CHECK
                                </button>
                            </div>
                            {deliveryInfo && (
                                <div className="pd-delivery-result">
                                    <p><strong>Estimated Delivery:</strong> {deliveryInfo.date}</p>
                                    <p>{deliveryInfo.free ? '🎉 FREE Delivery' : '₹49 delivery charge'}</p>
                                </div>
                            )}
                            <div className="pd-guarantees">
                                <span><Shield size={14} /> Genuine Product</span>
                                <span><Package size={14} /> Secure Packaging</span>
                                <span><Truck size={14} /> Easy Returns</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* ═══════════ BELOW FOLD ═══════════ */}
                <div className="pd-details-section">
                    {/* Description */}
                    <div className="pd-card">
                        <h3>Product Description</h3>
                        <p className="pd-description">
                            {product.description || `This exquisite ${product.category} is crafted from ${product.purity}% pure sterling silver, weighing ${product.weightGrams} grams. Each piece undergoes rigorous quality checks and is hallmarked for authenticity. Perfect for everyday elegance or special occasions, this piece showcases the timeless beauty of silver craftsmanship. The design combines traditional artistry with modern aesthetics, making it a versatile addition to any jewellery collection.`}
                        </p>
                    </div>

                    {/* Key Features */}
                    <div className="pd-card">
                        <h3>Key Features</h3>
                        <ul className="pd-features">
                            {features.map((f, i) => (
                                <li key={i}>
                                    <span className="pd-feature-bullet">✦</span>
                                    {f}
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* Specifications Table */}
                    <div className="pd-card">
                        <h3>Specifications</h3>
                        <table className="pd-specs-table">
                            <tbody>
                                {visibleSpecs.map(([key, val]) => (
                                    <tr key={key}>
                                        <td className="pd-spec-key">{key}</td>
                                        <td className="pd-spec-val">{val}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        {specEntries.length > 5 && (
                            <button className="pd-show-more" onClick={() => setShowAllSpecs(!showAllSpecs)}>
                                {showAllSpecs ? <><ChevronUp size={14} /> Show Less</> : <><ChevronDown size={14} /> Show All Specifications</>}
                            </button>
                        )}
                    </div>

                    {/* Customer Reviews */}
                    <div className="pd-card">
                        <h3>Customer Reviews</h3>
                        <div className="pd-reviews-summary">
                            <div className="pd-reviews-avg">
                                <span className="pd-avg-number mono">{avgRating.toFixed(1)}</span>
                                <StarRating rating={avgRating} size={20} />
                                <span className="pd-review-count">{reviews.length || 12} reviews</span>
                            </div>
                            <div className="pd-rating-bars">
                                {[5, 4, 3, 2, 1].map(star => {
                                    const count = reviews.filter(r => r.rating === star).length || Math.max(0, Math.round((6 - star) * 1.5));
                                    const total = reviews.length || 12;
                                    return (
                                        <div key={star} className="pd-rating-bar-row">
                                            <span className="mono">{star}★</span>
                                            <div className="pd-rating-bar-track">
                                                <div className="pd-rating-bar-fill" style={{ width: `${(count / total) * 100}%` }} />
                                            </div>
                                            <span className="mono pd-rating-bar-count">{count}</span>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Individual reviews */}
                        <div className="pd-reviews-list">
                            {(reviews.length > 0 ? reviews : [
                                { name: 'Priya S.', rating: 5, comment: 'Beautiful piece! The silver quality is excellent and it looks stunning.', date: new Date('2026-02-15') },
                                { name: 'Rahul M.', rating: 4, comment: 'Good weight and finish. Packaging was premium. Happy with the purchase.', date: new Date('2026-02-10') },
                                { name: 'Anita K.', rating: 5, comment: 'Gifted this to my mother and she loved it. Worth every rupee!', date: new Date('2026-01-28') },
                            ]).slice(0, 5).map((review, i) => (
                                <div key={i} className="pd-review-card">
                                    <div className="pd-review-header">
                                        <div className="pd-review-avatar">{review.name?.charAt(0)}</div>
                                        <div>
                                            <strong>{review.name}</strong>
                                            <StarRating rating={review.rating} size={12} />
                                        </div>
                                        <span className="pd-review-date">
                                            {new Date(review.date).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' })}
                                        </span>
                                    </div>
                                    <p className="pd-review-text">{review.comment}</p>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Similar Products */}
                    {similarProducts.length > 0 && (
                        <div className="pd-card pd-similar">
                            <h3>Similar Products</h3>
                            <div className="pd-similar-grid">
                                {similarProducts.map(p => (
                                    <Link key={p._id} to={`/product/${p._id}`} style={{ textDecoration: 'none' }}>
                                        <ProductCard product={p} />
                                    </Link>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Ring Size Finder Modal */}
            <RingSizeFinder
                isOpen={showSizeFinder}
                onClose={() => setShowSizeFinder(false)}
                onSizeSelected={(usSize) => {
                    // If product has size variations, try to select the matching one
                    if (product.variations?.length > 0) {
                        const match = product.variations.find(v =>
                            v.toLowerCase().includes(String(usSize)) || v.toLowerCase().includes(`us ${usSize}`)
                        );
                        if (match) setSelectedVariation(match);
                    }
                }}
            />
        </div>
    );
};

export default ProductDetail;
