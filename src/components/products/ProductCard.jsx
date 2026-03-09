import { useNavigate } from 'react-router-dom';
import { useSilverRate } from '../../context/SilverRateContext';
import { useCart } from '../../context/CartContext';
import { calculatePrice, formatCurrency } from '../../utils/priceCalculator';
import { calculatePointsEarned } from '../../utils/loyaltyEngine';
import { ShoppingCart } from 'lucide-react';
import './ProductCard.css';

const API_HOST = 'http://localhost:5000';

const getImageUrl = (product) => {
    if (product.images && product.images.length > 0) {
        const img = product.images[0];
        return img.startsWith('http') ? img : `${API_HOST}${img}`;
    }
    return null;
};

const ProductCard = ({ product, featured = false }) => {
    const navigate = useNavigate();
    const { ratePerGram } = useSilverRate();
    const { addItem } = useCart();

    let price;
    if (product.pricingType === 'fixed') {
        const gst = product.fixedPrice * 0.03;
        price = { basePrice: product.fixedPrice, making: 0, gst, total: product.fixedPrice + gst };
    } else {
        price = calculatePrice(product.weightGrams, product.makingCharge, product.purity, ratePerGram);
    }

    const points = calculatePointsEarned(price.total);
    const isOutOfStock = product.stock === 0;
    const isLowStock = product.stock > 0 && product.stock <= product.reorderLevel;
    const imageUrl = getImageUrl(product);

    return (
        <div className={`product-card ${featured ? 'featured' : ''}`} onClick={() => navigate(`/product/${product._id}`)} style={{ cursor: 'pointer' }}>
            <div className="product-card-image">
                {imageUrl ? (
                    <img src={imageUrl} alt={product.name} className="product-card-img" loading="lazy" />
                ) : (
                    <div className="product-card-image-placeholder">
                        <span>{product.category}</span>
                    </div>
                )}
                {/* Stock badges */}
                {isOutOfStock && <span className="badge badge-danger product-stock-badge">Out of Stock</span>}
                {isLowStock && <span className="badge badge-warning product-stock-badge">Few Left</span>}
                {/* Purity badge */}
                <span className="product-purity-badge mono">{product.purity}%</span>
            </div>

            <div className="product-card-body">
                <h4 className="product-card-name">{product.name}</h4>
                <div className="product-card-meta">
                    {product.pricingType === 'weight' && (
                        <span className="product-weight mono">{product.weightGrams}g</span>
                    )}
                    <span className="product-sku mono">{product.sku}</span>
                </div>

                <div className="product-card-price mono">{formatCurrency(price.total)}</div>

                {/* Price breakdown tooltip */}
                <div className="product-price-breakdown">
                    <div className="breakdown-row">
                        <span>Base</span><span>{formatCurrency(price.basePrice)}</span>
                    </div>
                    {price.making > 0 && (
                        <div className="breakdown-row">
                            <span>Making ({product.makingCharge}%)</span><span>{formatCurrency(price.making)}</span>
                        </div>
                    )}
                    <div className="breakdown-row">
                        <span>GST (3%)</span><span>{formatCurrency(price.gst)}</span>
                    </div>
                    <div className="breakdown-row breakdown-total">
                        <span>Total</span><span>{formatCurrency(price.total)}</span>
                    </div>
                </div>

                {points > 0 && (
                    <div className="product-card-points">Earn {points} points</div>
                )}

                <button
                    className="btn btn-primary btn-full product-add-btn"
                    disabled={isOutOfStock}
                    onClick={(e) => {
                        e.stopPropagation();
                        addItem(product);
                    }}
                >
                    <ShoppingCart size={14} />
                    {isOutOfStock ? 'OUT OF STOCK' : 'ADD TO CART'}
                </button>
            </div>
        </div>
    );
};

export default ProductCard;
