import { useState, useEffect } from 'react';
import { ORDER_STATUSES, STATUS_BADGE_MAP } from '../../utils/mockData';
import { ordersAPI } from '../../utils/api';
import { generateInvoice } from '../../utils/invoiceGenerator';
import { formatCurrency } from '../../utils/priceCalculator';
import Table from '../../components/ui/Table';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import Button from '../../components/ui/Button';
import { Eye, FileText, Search } from 'lucide-react';
import { format } from 'date-fns';
import './Orders.css';

const Orders = () => {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [statusFilter, setStatusFilter] = useState('');
    const [search, setSearch] = useState('');
    const [selectedOrder, setSelectedOrder] = useState(null);

    useEffect(() => {
        ordersAPI.getAll().then(data => { setOrders(data); setLoading(false); }).catch(err => { console.error(err); setLoading(false); });
    }, []);

    const handleStatusChange = async (orderId, newStatus) => {
        try {
            const updated = await ordersAPI.updateStatus(orderId, newStatus);
            setOrders(prev => prev.map(o => o._id === updated._id ? updated : o));
            setSelectedOrder(updated);
        } catch (err) { console.error(err); }
    };

    const filtered = orders.filter(o => {
        const q = search.toLowerCase();
        const matchesSearch = !q || o.orderId.toLowerCase().includes(q) || o.customerName.toLowerCase().includes(q);
        const matchesStatus = !statusFilter || o.status === statusFilter;
        return matchesSearch && matchesStatus;
    });

    const columns = [
        { header: 'Order ID', render: (row) => <span className="mono" style={{ fontSize: '0.8125rem' }}>{row.orderId}</span> },
        { header: 'Customer', accessor: 'customerName' },
        { header: 'Items', render: (row) => row.items.length },
        { header: 'Total', render: (row) => <span className="mono">{formatCurrency(row.grandTotal)}</span> },
        {
            header: 'Status', render: (row) => (
                <Badge variant={STATUS_BADGE_MAP[row.status]}>{row.status}</Badge>
            )
        },
        { header: 'Date', render: (row) => format(new Date(row.createdAt), 'dd MMM yyyy') },
    ];

    return (
        <div className="orders-page">
            <div className="page-header">
                <h1>Orders</h1>
            </div>

            <div className="orders-controls">
                <div className="orders-search">
                    <Search size={18} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--silver-400)', pointerEvents: 'none' }} />
                    <input
                        type="text"
                        className="input-field"
                        style={{ paddingLeft: '42px' }}
                        placeholder="Search by Order ID or Customer..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>
                <select
                    className="input-field"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    style={{ width: '180px' }}
                >
                    <option value="">All Statuses</option>
                    {ORDER_STATUSES.map(s => (
                        <option key={s} value={s} style={{ textTransform: 'capitalize' }}>{s}</option>
                    ))}
                </select>
            </div>

            <Table
                columns={columns}
                data={filtered}
                renderActions={(row) => (
                    <>
                        <button className="btn btn-ghost btn-icon" title="View Details" onClick={() => setSelectedOrder(row)}>
                            <Eye size={16} />
                        </button>
                        <button className="btn btn-ghost btn-icon" title="Generate Invoice" onClick={() => generateInvoice(row)}>
                            <FileText size={16} />
                        </button>
                    </>
                )}
            />

            {/* Order Detail Modal */}
            <Modal
                isOpen={!!selectedOrder}
                onClose={() => setSelectedOrder(null)}
                title={`Order ${selectedOrder?.orderId}`}
                size="lg"
                footer={
                    <>
                        <Button variant="secondary" onClick={() => setSelectedOrder(null)}>Close</Button>
                        {selectedOrder && selectedOrder.status !== 'delivered' && selectedOrder.status !== 'cancelled' && (
                            <select className="input-field" style={{ width: '160px' }} value={selectedOrder.status} onChange={(e) => handleStatusChange(selectedOrder._id, e.target.value)}>
                                {ORDER_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                            </select>
                        )}
                    </>
                }
            >
                {selectedOrder && (
                    <div className="order-detail">
                        <div className="order-detail-grid">
                            <div>
                                <span className="input-label">Customer</span>
                                <p>{selectedOrder.customerName}</p>
                                <p style={{ fontSize: '0.8125rem', color: 'var(--silver-400)' }}>{selectedOrder.customerPhone}</p>
                                <p style={{ fontSize: '0.8125rem', color: 'var(--silver-400)' }}>{selectedOrder.customerEmail}</p>
                            </div>
                            <div>
                                <span className="input-label">Status</span>
                                <p><Badge variant={STATUS_BADGE_MAP[selectedOrder.status]}>{selectedOrder.status}</Badge></p>
                                <span className="input-label" style={{ marginTop: '12px', display: 'block' }}>Silver Rate at Order</span>
                                <p className="mono">₹{selectedOrder.silverRateAtOrder}/g</p>
                            </div>
                        </div>

                        <h4 style={{ marginTop: '20px', marginBottom: '12px', fontFamily: 'var(--font-body)', fontSize: '0.875rem' }}>Items</h4>
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>Product</th>
                                    <th>SKU</th>
                                    <th>Weight</th>
                                    <th>Qty</th>
                                    <th>Amount</th>
                                </tr>
                            </thead>
                            <tbody>
                                {selectedOrder.items.map((item, i) => (
                                    <tr key={i}>
                                        <td>{item.name} {item.variation && <span style={{ color: 'var(--silver-400)' }}>({item.variation})</span>}</td>
                                        <td className="mono">{item.sku}</td>
                                        <td className="mono">{item.weightGrams}g</td>
                                        <td>{item.quantity}</td>
                                        <td className="mono">{formatCurrency(item.total)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>

                        <div className="order-totals">
                            <div className="order-total-row"><span>Subtotal</span><span className="mono">{formatCurrency(selectedOrder.subtotal)}</span></div>
                            <div className="order-total-row"><span>GST (3%)</span><span className="mono">{formatCurrency(selectedOrder.gstTotal)}</span></div>
                            {selectedOrder.loyaltyDiscount > 0 && (
                                <div className="order-total-row" style={{ color: 'var(--status-success)' }}><span>Loyalty Discount</span><span className="mono">-{formatCurrency(selectedOrder.loyaltyDiscount)}</span></div>
                            )}
                            <div className="order-total-row order-grand-total"><span>Grand Total</span><span className="mono">{formatCurrency(selectedOrder.grandTotal)}</span></div>
                        </div>
                    </div>
                )}
            </Modal>
        </div>
    );
};

export default Orders;
