import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { ordersAPI } from '../../utils/api';
import { generateInvoice } from '../../utils/invoiceGenerator';
import { formatCurrency } from '../../utils/priceCalculator';
import Badge from '../../components/ui/Badge';
import { STATUS_BADGE_MAP } from '../../utils/mockData';
import { ShoppingBag, FileText, ArrowLeft, XCircle, AlertTriangle, Award } from 'lucide-react';
import { format } from 'date-fns';
import './Account.css';

const MyOrders = () => {
    const { user } = useAuth();
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [cancellingId, setCancellingId] = useState(null);
    const [showCancelConfirm, setShowCancelConfirm] = useState(null);

    useEffect(() => {
        const fetchOrders = async () => {
            try {
                const data = await ordersAPI.getAll();
                // Filter orders by customer email (for customer users)
                const myOrders = user?.role === 'customer'
                    ? data.filter(o => o.customerEmail === user.email)
                    : data;
                setOrders(myOrders);
            } catch (err) {
                console.error('Failed to fetch orders:', err);
            } finally {
                setLoading(false);
            }
        };
        fetchOrders();
    }, [user]);

    const CANCELLABLE_STATUSES = ['pending', 'confirmed'];

    const handleCancelOrder = async (orderId, mongoId) => {
        setCancellingId(mongoId);
        try {
            await ordersAPI.updateStatus(mongoId, 'cancelled');
            setOrders(prev => prev.map(o => o._id === mongoId ? { ...o, status: 'cancelled' } : o));
        } catch (err) {
            console.error('Failed to cancel order:', err);
            alert('Failed to cancel order. Please try again.');
        } finally {
            setCancellingId(null);
            setShowCancelConfirm(null);
        }
    };

    if (loading) {
        return (
            <div className="my-orders-page">
                <div className="container"><p>Loading your orders...</p></div>
            </div>
        );
    }

    return (
        <div className="my-orders-page">
            <div className="container">
                <Link to="/account" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--silver-400)', fontSize: '0.875rem', marginBottom: 16 }}>
                    <ArrowLeft size={16} /> Back to Account
                </Link>
                <h1>My Orders</h1>

                {orders.length === 0 ? (
                    <div className="my-orders-empty">
                        <ShoppingBag size={48} strokeWidth={1} />
                        <h2>No orders yet</h2>
                        <p>Your order history will appear here after you place an order.</p>
                        <Link to="/catalog" className="btn btn-primary" style={{ marginTop: 16 }}>
                            BROWSE CATALOG
                        </Link>
                    </div>
                ) : (
                    <div className="my-orders-list">
                        {orders.map(order => (
                            <div key={order._id} className="my-order-card">
                                <div className="my-order-header">
                                    <div>
                                        <span className="my-order-id">{order.orderId}</span>
                                        <span className="my-order-date" style={{ marginLeft: 16 }}>
                                            {format(new Date(order.createdAt), 'dd MMM yyyy')}
                                        </span>
                                    </div>
                                    <Badge variant={STATUS_BADGE_MAP[order.status] || 'default'}>
                                        {order.status}
                                    </Badge>
                                </div>

                                <div className="my-order-items">
                                    {order.items.map((item, i) => (
                                        <div key={i} className="my-order-item">
                                            <span className="my-order-item-name">{item.name}</span>
                                            <span className="my-order-item-qty">
                                                x{item.quantity} · <span className="mono">{formatCurrency(item.total)}</span>
                                            </span>
                                        </div>
                                    ))}
                                </div>

                                {/* Loyalty points badges */}
                                {(order.status === 'delivered' || order.loyaltyPointsRedeemed > 0) && (
                                    <div className="my-order-loyalty">
                                        {order.status === 'delivered' && (
                                            <span className="my-order-points-earned">
                                                <Award size={14} />
                                                🏆 {Math.floor(order.grandTotal / 100)} points earned
                                            </span>
                                        )}
                                        {order.loyaltyPointsRedeemed > 0 && (
                                            <span className="my-order-points-redeemed">
                                                {order.loyaltyPointsRedeemed} points redeemed (-{formatCurrency(order.loyaltyDiscount || order.loyaltyPointsRedeemed * 0.25)})
                                            </span>
                                        )}
                                    </div>
                                )}

                                <div className="my-order-footer">
                                    <span className="my-order-total">{formatCurrency(order.grandTotal)}</span>
                                    <div className="my-order-actions">
                                        {CANCELLABLE_STATUSES.includes(order.status) && (
                                            <button
                                                className="my-order-cancel-btn"
                                                onClick={() => setShowCancelConfirm(order)}
                                                disabled={cancellingId === order._id}
                                            >
                                                <XCircle size={14} />
                                                {cancellingId === order._id ? 'Cancelling...' : 'Cancel Order'}
                                            </button>
                                        )}
                                        <button
                                            className="my-order-invoice-btn"
                                            onClick={() => generateInvoice(order)}
                                        >
                                            <FileText size={14} />
                                            Invoice
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {/* Cancel Confirmation Modal */}
                {showCancelConfirm && (
                    <div className="cancel-modal-overlay" onClick={() => setShowCancelConfirm(null)}>
                        <div className="cancel-modal" onClick={e => e.stopPropagation()}>
                            <div className="cancel-modal-icon">
                                <AlertTriangle size={32} />
                            </div>
                            <h3>Cancel Order?</h3>
                            <p>Are you sure you want to cancel order <strong>{showCancelConfirm.orderId}</strong>? This action cannot be undone.</p>
                            <div className="cancel-modal-actions">
                                <button
                                    className="cancel-modal-btn cancel-modal-btn-no"
                                    onClick={() => setShowCancelConfirm(null)}
                                >
                                    Keep Order
                                </button>
                                <button
                                    className="cancel-modal-btn cancel-modal-btn-yes"
                                    onClick={() => handleCancelOrder(showCancelConfirm.orderId, showCancelConfirm._id)}
                                    disabled={cancellingId === showCancelConfirm._id}
                                >
                                    {cancellingId === showCancelConfirm._id ? 'Cancelling...' : 'Yes, Cancel'}
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default MyOrders;
