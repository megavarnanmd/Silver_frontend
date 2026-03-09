import { useState, useEffect, useRef } from 'react';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { useSilverRate } from '../../context/SilverRateContext';
import { ordersAPI, loyaltyAPI } from '../../utils/api';
import { generateInvoice } from '../../utils/invoiceGenerator';
import { formatCurrency } from '../../utils/priceCalculator';
import { calculateRedemptionValue } from '../../utils/loyaltyEngine';
import { lookupPincode } from '../../utils/pincodeService';
import { createRazorpayOrder, openRazorpayCheckout, verifyRazorpayPayment } from '../../utils/razorpayService';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import { Minus, Plus, Trash2, ShoppingBag, CheckCircle, FileText, MapPin, CreditCard, ArrowLeft, ArrowRight, Truck, Loader2, Check, AlertCircle, Shield, Award, Gift } from 'lucide-react';
import { Link } from 'react-router-dom';
import './Checkout.css';

const STEPS = ['Cart', 'Address', 'Payment', 'Confirmation'];

const Checkout = () => {
    const { items, itemCount, subtotal, totalGst, totalMaking, loyaltyDiscount, grandTotal, pointsEarned, removeItem, updateQuantity, clearCart, setLoyaltyPointsToRedeem, loyaltyPointsToRedeem } = useCart();
    const { ratePerGram } = useSilverRate();
    const { user, isAuthenticated } = useAuth();

    const [step, setStep] = useState(0); // 0=Cart, 1=Address, 2=Payment, 3=Confirmation
    const [placing, setPlacing] = useState(false);
    const [placedOrder, setPlacedOrder] = useState(null);
    const [error, setError] = useState('');

    // Loyalty redemption state
    const [availablePoints, setAvailablePoints] = useState(0);
    const [customerId, setCustomerId] = useState(null);
    const [redeemEnabled, setRedeemEnabled] = useState(false);
    const [pointsInput, setPointsInput] = useState(0);
    const [loyaltyLoading, setLoyaltyLoading] = useState(false);

    // Address form state
    const [address, setAddress] = useState({
        name: user?.name || '',
        phone: '',
        email: user?.email || '',
        line1: '',
        line2: '',
        city: '',
        state: '',
        pincode: '',
    });

    // Payment method selection
    const [paymentMethod, setPaymentMethod] = useState('cod');

    // Pincode lookup state
    const [pincodeStatus, setPincodeStatus] = useState('idle'); // idle | loading | success | error
    const [pincodeMessage, setPincodeMessage] = useState('');
    const pincodeTimeoutRef = useRef(null);

    const handleAddressChange = (field, value) => {
        setAddress(prev => ({ ...prev, [field]: value }));
    };

    // Pincode auto-fill effect
    useEffect(() => {
        const pincode = address.pincode.trim();

        // Clear previous timeout
        if (pincodeTimeoutRef.current) {
            clearTimeout(pincodeTimeoutRef.current);
        }

        // Reset if not 6 digits
        if (pincode.length !== 6 || !/^\d{6}$/.test(pincode)) {
            if (pincode.length > 0 && pincode.length < 6) {
                setPincodeStatus('idle');
                setPincodeMessage('');
            } else if (pincode.length === 0) {
                setPincodeStatus('idle');
                setPincodeMessage('');
            }
            return;
        }

        // Debounce the API call (400ms)
        setPincodeStatus('loading');
        setPincodeMessage('Looking up PIN code...');

        pincodeTimeoutRef.current = setTimeout(async () => {
            try {
                const result = await lookupPincode(pincode);
                setAddress(prev => ({
                    ...prev,
                    city: result.district,
                    state: result.state,
                }));
                setPincodeStatus('success');
                setPincodeMessage(`${result.district}, ${result.state}`);
            } catch (err) {
                setPincodeStatus('error');
                setPincodeMessage(err.message || 'Invalid PIN code');
            }
        }, 400);

        return () => {
            if (pincodeTimeoutRef.current) {
                clearTimeout(pincodeTimeoutRef.current);
            }
        };
    }, [address.pincode]);

    const validateAddress = () => {
        if (!address.name.trim()) return 'Full name is required';
        if (!address.phone.trim()) return 'Phone number is required';
        if (!address.line1.trim()) return 'Address line 1 is required';
        if (!address.city.trim()) return 'City is required';
        if (!address.state.trim()) return 'State is required';
        if (!address.pincode.trim()) return 'PIN code is required';
        if (address.pincode.trim().length !== 6) return 'PIN code must be 6 digits';
        return null;
    };

    const goToStep = (nextStep) => {
        setError('');
        if (nextStep === 1 && itemCount === 0) {
            setError('Your cart is empty.');
            return;
        }
        if (nextStep === 2) {
            const err = validateAddress();
            if (err) { setError(err); return; }
        }
        setStep(nextStep);

        // Fetch loyalty points when entering payment step
        if (nextStep === 2 && isAuthenticated) {
            setLoyaltyLoading(true);
            loyaltyAPI.getMyPoints()
                .then(data => {
                    setAvailablePoints(data.loyaltyPoints || 0);
                    setCustomerId(data._id || null);
                })
                .catch(() => {
                    setAvailablePoints(0);
                    setCustomerId(null);
                })
                .finally(() => setLoyaltyLoading(false));
        }
    };

    const handlePlaceOrder = async () => {
        setPlacing(true);
        setError('');

        try {
            let razorpayData = {};

            // If Razorpay is selected, initiate payment first
            if (paymentMethod === 'razorpay') {
                // Step 1: Create Razorpay order
                const rzpOrder = await createRazorpayOrder(grandTotal);

                // Step 2: Open Razorpay checkout modal
                const paymentResult = await openRazorpayCheckout({
                    key_id: rzpOrder.key_id,
                    orderId: rzpOrder.orderId,
                    amount: rzpOrder.amount,
                    currency: rzpOrder.currency,
                    name: 'Radha Velli Mahaal',
                    description: `Order — ${itemCount} item${itemCount > 1 ? 's' : ''}`,
                    customerName: address.name.trim(),
                    customerEmail: address.email.trim(),
                    customerPhone: address.phone.trim(),
                });

                // Step 3: Verify payment on backend
                const verification = await verifyRazorpayPayment(paymentResult);
                if (!verification.verified) {
                    throw new Error('Payment verification failed. Please contact support.');
                }

                razorpayData = {
                    razorpayOrderId: paymentResult.razorpay_order_id,
                    razorpayPaymentId: paymentResult.razorpay_payment_id,
                    razorpaySignature: paymentResult.razorpay_signature,
                    paymentStatus: 'paid',
                };
            }

            // Create order on backend
            const orderData = {
                customerName: address.name.trim(),
                customerPhone: address.phone.trim(),
                customerEmail: address.email.trim(),
                shippingAddress: {
                    line1: address.line1.trim(),
                    line2: address.line2.trim(),
                    city: address.city.trim(),
                    state: address.state.trim(),
                    pincode: address.pincode.trim(),
                },
                paymentMethod: paymentMethod === 'razorpay' ? 'Razorpay' : 'Cash on Delivery',
                items: items.map(item => ({
                    productId: item.product._id,
                    quantity: item.quantity,
                    variation: item.selectedVariation || null,
                })),
                customerId: customerId || undefined,
                loyaltyPointsRedeemed: redeemEnabled ? pointsInput : 0,
                ...razorpayData,
            };

            const createdOrder = await ordersAPI.create(orderData);
            setPlacedOrder(createdOrder);
            clearCart();
            setStep(3);
        } catch (err) {
            if (err.message === 'Payment was cancelled') {
                setError('Payment was cancelled. You can try again or choose a different payment method.');
            } else {
                setError(err.message || 'Failed to place order. Please try again.');
            }
        } finally {
            setPlacing(false);
        }
    };

    // ── Step 3: Order Confirmation ──
    if (step === 3 && placedOrder) {
        const isPaid = paymentMethod === 'razorpay';
        return (
            <div className="checkout-page">
                <div className="container">
                    <div className="checkout-success">
                        <CheckCircle size={56} strokeWidth={1.5} style={{ color: 'var(--status-success)' }} />
                        <h2>Order Placed Successfully!</h2>
                        <p className="mono" style={{ fontSize: '1.125rem', marginTop: '8px' }}>
                            {placedOrder.orderId}
                        </p>
                        <p style={{ color: 'var(--silver-400)', marginTop: '12px' }}>
                            Total: <strong className="mono">{formatCurrency(placedOrder.grandTotal)}</strong>
                        </p>
                        <div className={`checkout-success-badge ${isPaid ? 'badge-razorpay' : ''}`}>
                            {isPaid ? <Shield size={18} /> : <Truck size={18} />}
                            {isPaid ? 'Paid via Razorpay' : 'Cash on Delivery'}
                        </div>
                        {placedOrder.loyaltyPointsEarned > 0 && (
                            <p style={{ color: 'var(--status-success)', marginTop: '8px', fontSize: '0.875rem' }}>
                                You earned <strong>{placedOrder.loyaltyPointsEarned} loyalty points</strong>!
                            </p>
                        )}

                        <div style={{ display: 'flex', gap: '12px', marginTop: '24px', justifyContent: 'center' }}>
                            <Button variant="primary" icon={FileText} onClick={() => generateInvoice(placedOrder)}>
                                DOWNLOAD INVOICE
                            </Button>
                            <Link to="/catalog" className="btn btn-secondary">
                                CONTINUE SHOPPING
                            </Link>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    // ── Empty cart ──
    if (itemCount === 0 && step < 3) {
        return (
            <div className="checkout-page">
                <div className="container">
                    <div className="checkout-empty">
                        <ShoppingBag size={48} strokeWidth={1} />
                        <h2>Your cart is empty</h2>
                        <p>Browse our catalog to find beautiful silver jewellery.</p>
                        <Link to="/catalog" className="btn btn-primary">BROWSE CATALOG</Link>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="checkout-page">
            <div className="container">
                {/* Stepper */}
                <div className="checkout-stepper">
                    {STEPS.slice(0, 3).map((s, i) => (
                        <div key={s} className={`stepper-step ${step === i ? 'active' : ''} ${step > i ? 'completed' : ''}`}>
                            <div className="stepper-circle">{step > i ? '✓' : i + 1}</div>
                            <span className="stepper-label">{s}</span>
                        </div>
                    ))}
                </div>

                {error && (
                    <div className="checkout-error">{error}</div>
                )}

                <div className="checkout-grid">
                    {/* ── LEFT: Step Content ── */}
                    <div className="checkout-main">
                        {/* STEP 0: Cart Review */}
                        {step === 0 && (
                            <div className="checkout-step-content">
                                <h3>Review Your Items ({itemCount})</h3>
                                {items.map(item => (
                                    <div key={item.key} className="checkout-item">
                                        <div className="checkout-item-info">
                                            <h4>{item.product.name}</h4>
                                            {item.selectedVariation && (
                                                <span className="checkout-item-variation">{item.selectedVariation}</span>
                                            )}
                                            <span className="checkout-item-sku mono">{item.product.sku}</span>
                                        </div>
                                        <div className="checkout-item-qty">
                                            <button className="btn btn-ghost btn-icon" onClick={() => updateQuantity(item.key, item.quantity - 1)}>
                                                <Minus size={14} />
                                            </button>
                                            <span className="mono">{item.quantity}</span>
                                            <button className="btn btn-ghost btn-icon" onClick={() => updateQuantity(item.key, item.quantity + 1)}>
                                                <Plus size={14} />
                                            </button>
                                        </div>
                                        <div className="checkout-item-price mono">{formatCurrency(item.lineTotal)}</div>
                                        <button className="btn btn-ghost btn-icon" onClick={() => removeItem(item.key)}>
                                            <Trash2 size={14} />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}

                        {/* STEP 1: Delivery Address */}
                        {step === 1 && (
                            <div className="checkout-step-content">
                                <h3><MapPin size={18} /> Delivery Address</h3>
                                <div className="checkout-address-form">
                                    <div className="checkout-form-row">
                                        <Input label="Full Name *" id="addr-name" value={address.name} onChange={(e) => handleAddressChange('name', e.target.value)} placeholder="Enter your full name" />
                                        <Input label="Phone Number *" id="addr-phone" type="tel" value={address.phone} onChange={(e) => handleAddressChange('phone', e.target.value)} placeholder="+91 XXXXX XXXXX" />
                                    </div>
                                    <Input label="Email" id="addr-email" type="email" value={address.email} onChange={(e) => handleAddressChange('email', e.target.value)} placeholder="you@example.com (optional)" />
                                    <Input label="Address Line 1 *" id="addr-line1" value={address.line1} onChange={(e) => handleAddressChange('line1', e.target.value)} placeholder="House/Flat No., Street, Area" />
                                    <Input label="Address Line 2" id="addr-line2" value={address.line2} onChange={(e) => handleAddressChange('line2', e.target.value)} placeholder="Landmark, Building name (optional)" />

                                    {/* Pincode row — pincode first, then auto-filled city & state */}
                                    <div className="checkout-form-row pincode-row">
                                        <div className="pincode-input-wrapper">
                                            <Input
                                                label="PIN Code *"
                                                id="addr-pincode"
                                                value={address.pincode}
                                                onChange={(e) => {
                                                    const val = e.target.value.replace(/\D/g, '').slice(0, 6);
                                                    handleAddressChange('pincode', val);
                                                }}
                                                placeholder="6-digit PIN"
                                                maxLength={6}
                                            />
                                            {/* Pincode status indicator */}
                                            {pincodeStatus === 'loading' && (
                                                <div className="pincode-indicator pincode-loading">
                                                    <Loader2 size={14} className="spin-animation" />
                                                    <span>Looking up...</span>
                                                </div>
                                            )}
                                            {pincodeStatus === 'success' && (
                                                <div className="pincode-indicator pincode-success">
                                                    <Check size={14} />
                                                    <span>{pincodeMessage}</span>
                                                </div>
                                            )}
                                            {pincodeStatus === 'error' && (
                                                <div className="pincode-indicator pincode-error">
                                                    <AlertCircle size={14} />
                                                    <span>{pincodeMessage}</span>
                                                </div>
                                            )}
                                        </div>
                                        <Input
                                            label="City / District *"
                                            id="addr-city"
                                            value={address.city}
                                            onChange={(e) => handleAddressChange('city', e.target.value)}
                                            placeholder="Auto-fills from PIN"
                                            className={pincodeStatus === 'success' ? 'input-autofilled' : ''}
                                        />
                                        <Input
                                            label="State *"
                                            id="addr-state"
                                            value={address.state}
                                            onChange={(e) => handleAddressChange('state', e.target.value)}
                                            placeholder="Auto-fills from PIN"
                                            className={pincodeStatus === 'success' ? 'input-autofilled' : ''}
                                        />
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* STEP 2: Payment Method */}
                        {step === 2 && (
                            <div className="checkout-step-content">
                                <h3><CreditCard size={18} /> Payment Method</h3>
                                <div className="payment-options">
                                    {/* Razorpay option */}
                                    <label className={`payment-option ${paymentMethod === 'razorpay' ? 'selected' : ''}`} onClick={() => setPaymentMethod('razorpay')}>
                                        <input type="radio" name="payment" value="razorpay" checked={paymentMethod === 'razorpay'} onChange={() => setPaymentMethod('razorpay')} />
                                        <div className="payment-option-content">
                                            <div className="payment-option-header">
                                                <div className="razorpay-logo-badge">
                                                    <Shield size={18} />
                                                    <span>Razorpay</span>
                                                </div>
                                                <strong>Pay Online</strong>
                                                <span className="payment-recommended">Recommended</span>
                                            </div>
                                            <p>Pay securely using UPI, Credit/Debit Card, Net Banking, or Wallets. Instant confirmation.</p>
                                            <div className="payment-methods-strip">
                                                <span className="pay-method-tag">UPI</span>
                                                <span className="pay-method-tag">Cards</span>
                                                <span className="pay-method-tag">Net Banking</span>
                                                <span className="pay-method-tag">Wallets</span>
                                            </div>
                                        </div>
                                    </label>

                                    {/* Cash on Delivery option */}
                                    <label className={`payment-option ${paymentMethod === 'cod' ? 'selected' : ''}`} onClick={() => setPaymentMethod('cod')}>
                                        <input type="radio" name="payment" value="cod" checked={paymentMethod === 'cod'} onChange={() => setPaymentMethod('cod')} />
                                        <div className="payment-option-content">
                                            <div className="payment-option-header">
                                                <Truck size={20} />
                                                <strong>Cash on Delivery</strong>
                                            </div>
                                            <p>Pay when your order is delivered to your doorstep. No advance payment required.</p>
                                        </div>
                                    </label>
                                </div>

                                {/* Loyalty Points Redemption */}
                                {isAuthenticated && (
                                    <div className="loyalty-redeem-section">
                                        <h4><Award size={16} /> Loyalty Points</h4>
                                        {loyaltyLoading ? (
                                            <p className="loyalty-redeem-loading">
                                                <Loader2 size={14} className="spin-animation" /> Loading your points...
                                            </p>
                                        ) : availablePoints > 0 ? (
                                            <>
                                                <label className="loyalty-redeem-toggle">
                                                    <input
                                                        type="checkbox"
                                                        checked={redeemEnabled}
                                                        onChange={(e) => {
                                                            setRedeemEnabled(e.target.checked);
                                                            if (e.target.checked) {
                                                                setPointsInput(availablePoints);
                                                                setLoyaltyPointsToRedeem(availablePoints);
                                                            } else {
                                                                setPointsInput(0);
                                                                setLoyaltyPointsToRedeem(0);
                                                            }
                                                        }}
                                                    />
                                                    <span>Use my loyalty points</span>
                                                    <span className="loyalty-redeem-available mono">
                                                        {availablePoints} pts (worth {formatCurrency(calculateRedemptionValue(availablePoints))})
                                                    </span>
                                                </label>

                                                {redeemEnabled && (
                                                    <div className="loyalty-redeem-controls">
                                                        <div className="loyalty-redeem-input-row">
                                                            <label htmlFor="pointsInput">Points to redeem:</label>
                                                            <input
                                                                id="pointsInput"
                                                                type="number"
                                                                className="input-field mono loyalty-redeem-input"
                                                                min={0}
                                                                max={availablePoints}
                                                                value={pointsInput}
                                                                onChange={(e) => {
                                                                    const val = Math.max(0, Math.min(availablePoints, parseInt(e.target.value) || 0));
                                                                    setPointsInput(val);
                                                                    setLoyaltyPointsToRedeem(val);
                                                                }}
                                                            />
                                                        </div>
                                                        <div className="loyalty-redeem-value">
                                                            <Gift size={14} />
                                                            Discount: <strong className="mono">{formatCurrency(calculateRedemptionValue(pointsInput))}</strong>
                                                        </div>
                                                    </div>
                                                )}
                                            </>
                                        ) : (
                                            <p className="loyalty-redeem-empty">No loyalty points available. Earn points on delivered orders!</p>
                                        )}
                                    </div>
                                )}

                                {/* Delivery address summary */}
                                <div className="address-summary">
                                    <h4>Delivering to:</h4>
                                    <p><strong>{address.name}</strong></p>
                                    <p>{address.line1}{address.line2 ? `, ${address.line2}` : ''}</p>
                                    <p>{address.city}, {address.state} — {address.pincode}</p>
                                    <p>Phone: {address.phone}</p>
                                </div>
                            </div>
                        )}

                        {/* Navigation buttons */}
                        <div className="checkout-nav">
                            {step > 0 && (
                                <Button variant="ghost" icon={ArrowLeft} onClick={() => goToStep(step - 1)}>
                                    BACK
                                </Button>
                            )}
                            <div style={{ flex: 1 }} />
                            {step < 2 && (
                                <Button variant="primary" onClick={() => goToStep(step + 1)}>
                                    {step === 0 ? 'CONTINUE TO ADDRESS' : 'CONTINUE TO PAYMENT'}
                                    <ArrowRight size={16} style={{ marginLeft: 6 }} />
                                </Button>
                            )}
                            {step === 2 && (
                                <Button variant="primary" onClick={handlePlaceOrder} disabled={placing}>
                                    {placing
                                        ? 'PROCESSING...'
                                        : paymentMethod === 'razorpay'
                                            ? `PAY ${formatCurrency(grandTotal)} — Razorpay`
                                            : 'PLACE ORDER — Cash on Delivery'
                                    }
                                </Button>
                            )}
                        </div>
                    </div>

                    {/* ── RIGHT: Order Summary ── */}
                    <div className="checkout-summary">
                        <h3>Order Summary</h3>
                        <div className="summary-rows">
                            <div className="summary-row">
                                <span>Subtotal</span>
                                <span className="mono">{formatCurrency(subtotal)}</span>
                            </div>
                            <div className="summary-row">
                                <span>Making Charges</span>
                                <span className="mono">{formatCurrency(totalMaking)}</span>
                            </div>
                            <div className="summary-row">
                                <span>GST (3%)</span>
                                <span className="mono">{formatCurrency(totalGst)}</span>
                            </div>
                            {loyaltyDiscount > 0 && (
                                <div className="summary-row summary-discount">
                                    <span>Loyalty Discount</span>
                                    <span className="mono">-{formatCurrency(loyaltyDiscount)}</span>
                                </div>
                            )}
                            <div className="summary-row summary-total">
                                <span>Grand Total</span>
                                <span className="mono">{formatCurrency(grandTotal)}</span>
                            </div>
                        </div>

                        <div className={`summary-payment-badge ${paymentMethod === 'razorpay' ? 'badge-razorpay' : ''}`}>
                            {paymentMethod === 'razorpay' ? <Shield size={15} /> : <Truck size={15} />}
                            {paymentMethod === 'razorpay' ? 'Pay Online — Razorpay' : 'Cash on Delivery'}
                        </div>

                        {pointsEarned > 0 && (
                            <div className="summary-points">
                                You will earn <strong>{pointsEarned} loyalty points</strong> with this order
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Checkout;
