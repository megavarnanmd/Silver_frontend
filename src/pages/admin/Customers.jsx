import { useState, useEffect } from 'react';
import { customersAPI } from '../../utils/api';
import { formatCurrency } from '../../utils/priceCalculator';
import { getTierLabel } from '../../utils/loyaltyEngine';
import Table from '../../components/ui/Table';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import Button from '../../components/ui/Button';
import { Eye, Search, Award, ShoppingBag, Calendar } from 'lucide-react';
import { format } from 'date-fns';
import './Customers.css';

const Customers = () => {
    const [customers, setCustomers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [selectedCustomer, setSelectedCustomer] = useState(null);
    const [activeTab, setActiveTab] = useState('history');

    useEffect(() => {
        customersAPI.getAll().then(data => { setCustomers(data); setLoading(false); }).catch(err => { console.error(err); setLoading(false); });
    }, []);

    const filtered = customers.filter(c => {
        const q = search.toLowerCase();
        return !q || c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q) || c.phone.includes(q);
    });

    const columns = [
        { header: 'Name', render: (row) => <span style={{ fontWeight: 600 }}>{row.name}</span> },
        { header: 'Email', accessor: 'email' },
        { header: 'Phone', accessor: 'phone' },
        { header: 'Tier', render: (row) => <Badge variant={row.tier}>{getTierLabel(row.tier)}</Badge> },
        { header: 'Points', render: (row) => <span className="mono">{row.loyaltyPoints}</span> },
        { header: 'Total Spend', render: (row) => <span className="mono">{formatCurrency(row.totalSpend)}</span> },
        { header: 'Orders', render: (row) => row.totalOrders },
    ];

    return (
        <div className="customers-page">
            <div className="page-header">
                <h1>Customers</h1>
            </div>

            <div className="products-controls">
                <div className="products-search">
                    <Search size={18} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--silver-400)', pointerEvents: 'none' }} />
                    <input
                        type="text"
                        className="input-field"
                        style={{ paddingLeft: '42px' }}
                        placeholder="Search by name, email, or phone..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>
            </div>

            <Table
                columns={columns}
                data={filtered}
                renderActions={(row) => (
                    <button className="btn btn-ghost btn-icon" title="View Profile" onClick={() => { setSelectedCustomer(row); setActiveTab('history'); }}>
                        <Eye size={16} />
                    </button>
                )}
            />

            {/* Customer Profile Modal */}
            <Modal
                isOpen={!!selectedCustomer}
                onClose={() => setSelectedCustomer(null)}
                title="Customer Profile"
                size="lg"
                footer={<Button variant="secondary" onClick={() => setSelectedCustomer(null)}>Close</Button>}
            >
                {selectedCustomer && (
                    <div className="customer-profile">
                        {/* Header */}
                        <div className="customer-header">
                            <div className="customer-avatar">{selectedCustomer.name.charAt(0)}</div>
                            <div>
                                <h3>{selectedCustomer.name}</h3>
                                <Badge variant={selectedCustomer.tier}>{getTierLabel(selectedCustomer.tier)}</Badge>
                            </div>
                        </div>

                        {/* Stats */}
                        <div className="customer-stats">
                            <div className="stat-item">
                                <ShoppingBag size={16} />
                                <span className="stat-value">{selectedCustomer.totalOrders}</span>
                                <span className="stat-label">Orders</span>
                            </div>
                            <div className="stat-item">
                                <span className="stat-value mono">{formatCurrency(selectedCustomer.totalSpend)}</span>
                                <span className="stat-label">Total Spend</span>
                            </div>
                            <div className="stat-item">
                                <Award size={16} />
                                <span className="stat-value">{selectedCustomer.loyaltyPoints}</span>
                                <span className="stat-label">Points</span>
                            </div>
                            <div className="stat-item">
                                <Calendar size={16} />
                                <span className="stat-value">{format(new Date(selectedCustomer.lastPurchase), 'dd MMM yy')}</span>
                                <span className="stat-label">Last Purchase</span>
                            </div>
                        </div>

                        {/* Tabs */}
                        <div className="customer-tabs">
                            <button className={`tab-btn ${activeTab === 'history' ? 'active' : ''}`} onClick={() => setActiveTab('history')}>Purchase History</button>
                            <button className={`tab-btn ${activeTab === 'loyalty' ? 'active' : ''}`} onClick={() => setActiveTab('loyalty')}>Loyalty Log</button>
                            <button className={`tab-btn ${activeTab === 'address' ? 'active' : ''}`} onClick={() => setActiveTab('address')}>Billing Address</button>
                        </div>

                        {/* Tab Content */}
                        <div className="tab-content">
                            {activeTab === 'history' && (
                                <p style={{ color: 'var(--silver-400)', fontSize: '0.875rem' }}>
                                    Purchase history loaded from orders. {selectedCustomer.totalOrders} orders on record.
                                </p>
                            )}
                            {activeTab === 'loyalty' && (
                                <div className="loyalty-log">
                                    {selectedCustomer.pointsHistory.length === 0 ? (
                                        <p style={{ color: 'var(--silver-400)', fontSize: '0.875rem' }}>No loyalty log entries.</p>
                                    ) : (
                                        selectedCustomer.pointsHistory.map((entry, i) => (
                                            <div key={i} className="loyalty-entry">
                                                <span>{format(new Date(entry.date), 'dd MMM yyyy')}</span>
                                                <span className="mono">{entry.orderId}</span>
                                                <Badge variant={entry.type === 'earned' ? 'success' : 'warning'}>
                                                    {entry.type === 'earned' ? '+' : '-'}{entry.points} pts
                                                </Badge>
                                                <span>{entry.note}</span>
                                            </div>
                                        ))
                                    )}
                                </div>
                            )}
                            {activeTab === 'address' && (
                                <p style={{ fontSize: '0.875rem' }}>{selectedCustomer.address}</p>
                            )}
                        </div>

                        <div className="customer-contact" style={{ marginTop: '16px', paddingTop: '16px', borderTop: '1px solid var(--silver-100)' }}>
                            <p style={{ fontSize: '0.8125rem', color: 'var(--silver-400)' }}>{selectedCustomer.email} · {selectedCustomer.phone}</p>
                            <p style={{ fontSize: '0.75rem', color: 'var(--silver-400)' }}>Joined {format(new Date(selectedCustomer.joinDate), 'dd MMM yyyy')}</p>
                        </div>
                    </div>
                )}
            </Modal>
        </div>
    );
};

export default Customers;
