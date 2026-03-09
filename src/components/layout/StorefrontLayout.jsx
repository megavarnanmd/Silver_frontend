import { Outlet, useNavigate } from 'react-router-dom';
import Navbar from './Navbar';
import Drawer from '../ui/Drawer';
import { useCart } from '../../context/CartContext';
import { formatCurrency } from '../../utils/priceCalculator';
import Button from '../ui/Button';
import { Minus, Plus, Trash2 } from 'lucide-react';
import './StorefrontLayout.css';

const StorefrontLayout = () => {
    const { items: cartItems, isOpen, setIsOpen, itemCount, subtotal, totalGst, grandTotal, removeItem, updateQuantity } = useCart();
    const navigate = useNavigate();

    return (
        <div className="storefront">
            <Navbar />
            <main className="storefront-main">
                <Outlet />
            </main>
            <footer className="storefront-footer">
                <div className="container">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                        <div>
                            <p style={{ fontWeight: 700 }}>© 2025 Radha Velli Mahaal. All rights reserved.</p>
                            <p style={{ fontSize: '0.75rem', color: 'var(--silver-400)', marginTop: '2px' }}>ராதா வெள்ளி மஹால் — Perundurai's Finest Silver Jewellery</p>
                        </div>
                        <div style={{ display: 'flex', gap: '20px', fontSize: '0.8125rem' }}>
                            <a href="/about-us.html" style={{ color: 'var(--silver-400)', transition: 'color 150ms' }}>About Us</a>
                            <a href="tel:+919865723388" style={{ color: 'var(--silver-400)', transition: 'color 150ms' }}>Contact</a>
                        </div>
                    </div>
                </div>
            </footer>

            {/* Cart Drawer */}
            <Drawer
                isOpen={isOpen}
                onClose={() => setIsOpen(false)}
                title={`Cart (${itemCount})`}
                footer={
                    itemCount > 0 ? (
                        <div className="cart-footer-content">
                            <div className="cart-summary-row">
                                <span>Subtotal</span>
                                <span className="mono">{formatCurrency(subtotal)}</span>
                            </div>
                            <div className="cart-summary-row">
                                <span>GST (3%)</span>
                                <span className="mono">{formatCurrency(totalGst)}</span>
                            </div>
                            <div className="cart-summary-row cart-total">
                                <span>Total</span>
                                <span className="mono">{formatCurrency(grandTotal)}</span>
                            </div>
                            <Button variant="primary" fullWidth onClick={() => { setIsOpen(false); navigate('/checkout'); }}>
                                PROCEED TO CHECKOUT
                            </Button>
                        </div>
                    ) : null
                }
            >
                {cartItems.length === 0 ? (
                    <div className="cart-empty">
                        <p>Your cart is empty</p>
                    </div>
                ) : (
                    <div className="cart-items">
                        {cartItems.map(item => (
                            <div key={item.key} className="cart-item">
                                <div className="cart-item-info">
                                    <h4>{item.product.name}</h4>
                                    {item.selectedVariation && (
                                        <span className="cart-item-variation">{item.selectedVariation}</span>
                                    )}
                                    <span className="cart-item-price mono">{formatCurrency(item.pricing.total)}</span>
                                </div>
                                <div className="cart-item-actions">
                                    <div className="cart-qty-control">
                                        <button className="btn btn-ghost btn-icon" onClick={() => updateQuantity(item.key, item.quantity - 1)}>
                                            <Minus size={14} />
                                        </button>
                                        <span className="cart-qty">{item.quantity}</span>
                                        <button className="btn btn-ghost btn-icon" onClick={() => updateQuantity(item.key, item.quantity + 1)}>
                                            <Plus size={14} />
                                        </button>
                                    </div>
                                    <button className="btn btn-ghost btn-icon" onClick={() => removeItem(item.key)}>
                                        <Trash2 size={14} />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </Drawer>
        </div>
    );
};

export default StorefrontLayout;
