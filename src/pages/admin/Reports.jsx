import { useState, useEffect, useCallback } from 'react';
import { ordersAPI, productsAPI, customersAPI } from '../../utils/api';
import { formatCurrency } from '../../utils/priceCalculator';
import Button from '../../components/ui/Button';
import { Download, RefreshCw, FileText } from 'lucide-react';
import { format } from 'date-fns';
import './Reports.css';

const REPORT_TYPES = [
    { value: 'sales', label: 'Sales Report' },
    { value: 'stock', label: 'Stock Report' },
    { value: 'customer', label: 'Customer Report' },
    { value: 'gst', label: 'GST Report' },
];

const Reports = () => {
    const [allOrders, setAllOrders] = useState([]);
    const [allProducts, setAllProducts] = useState([]);
    const [allCustomers, setAllCustomers] = useState([]);
    const [reportType, setReportType] = useState('sales');
    const [dateFrom, setDateFrom] = useState('2026-02-01');
    const [dateTo, setDateTo] = useState('2026-03-07');
    const [loading, setLoading] = useState(false);
    const [generated, setGenerated] = useState(false);

    const fetchOrders = useCallback(async () => {
        try {
            const data = await ordersAPI.getAll();
            setAllOrders(data);
        } catch (err) {
            console.error('Failed to fetch orders:', err);
        }
    }, []);

    const fetchProducts = useCallback(async () => {
        try {
            const data = await productsAPI.getAll();
            const products = Array.isArray(data) ? data : data.products || [];
            setAllProducts(products);
        } catch (err) {
            console.error('Failed to fetch products:', err);
        }
    }, []);

    const fetchCustomers = useCallback(async () => {
        try {
            const data = await customersAPI.getAll();
            const customers = Array.isArray(data) ? data : data.customers || [];
            setAllCustomers(customers);
        } catch (err) {
            console.error('Failed to fetch customers:', err);
        }
    }, []);

    useEffect(() => {
        fetchOrders();
        fetchProducts();
        fetchCustomers();
    }, [fetchOrders, fetchProducts, fetchCustomers]);

    // Date-filtered orders (for sales & gst reports)
    const filteredOrders = allOrders.filter(o => {
        const date = new Date(o.createdAt);
        return date >= new Date(dateFrom) && date <= new Date(dateTo + 'T23:59:59');
    });

    const needsDateFilter = reportType === 'sales' || reportType === 'gst';

    const handleGenerate = async () => {
        setLoading(true);
        try {
            if (reportType === 'sales' || reportType === 'gst') {
                await fetchOrders();
            } else if (reportType === 'stock') {
                await fetchProducts();
            } else if (reportType === 'customer') {
                await fetchCustomers();
            }
            setGenerated(true);
        } finally {
            setLoading(false);
        }
    };

    // ──────────────────────────────────────────────
    // SALES REPORT
    // ──────────────────────────────────────────────
    const renderSalesSummary = () => {
        const totalRevenue = filteredOrders.reduce((sum, o) => sum + (o.grandTotal || 0), 0);
        const avgOrderValue = filteredOrders.length > 0 ? totalRevenue / filteredOrders.length : 0;
        return (
            <div className="report-summary">
                <div className="report-stat">
                    <span className="input-label">Total Orders</span>
                    <span className="report-stat-value">{filteredOrders.length}</span>
                </div>
                <div className="report-stat">
                    <span className="input-label">Total Revenue</span>
                    <span className="report-stat-value mono">{formatCurrency(totalRevenue)}</span>
                </div>
                <div className="report-stat">
                    <span className="input-label">Avg Order Value</span>
                    <span className="report-stat-value mono">{formatCurrency(avgOrderValue)}</span>
                </div>
            </div>
        );
    };

    const renderSalesTable = () => (
        <div className="table-container">
            <table className="data-table">
                <thead>
                    <tr>
                        <th>Order ID</th>
                        <th>Date</th>
                        <th>Customer</th>
                        <th>Items</th>
                        <th>Subtotal</th>
                        <th>GST</th>
                        <th>Total</th>
                        <th>Status</th>
                    </tr>
                </thead>
                <tbody>
                    {filteredOrders.length === 0 ? (
                        <tr>
                            <td colSpan="8" className="empty-row">
                                {loading ? 'Loading orders...' : 'No orders found for the selected date range. Try adjusting the dates and click Generate.'}
                            </td>
                        </tr>
                    ) : (
                        filteredOrders.map(order => (
                            <tr key={order._id}>
                                <td className="mono" style={{ fontSize: '0.8125rem' }}>{order.orderId}</td>
                                <td>{format(new Date(order.createdAt), 'dd MMM yyyy')}</td>
                                <td>{order.customerName}</td>
                                <td>{order.items?.length || 0}</td>
                                <td className="mono">{formatCurrency(order.subtotal)}</td>
                                <td className="mono">{formatCurrency(order.gstTotal)}</td>
                                <td className="mono" style={{ fontWeight: 600 }}>{formatCurrency(order.grandTotal)}</td>
                                <td><span className={`status-badge status-${order.status}`}>{order.status}</span></td>
                            </tr>
                        ))
                    )}
                </tbody>
            </table>
        </div>
    );

    // ──────────────────────────────────────────────
    // STOCK REPORT
    // ──────────────────────────────────────────────
    const renderStockSummary = () => {
        const totalProducts = allProducts.length;
        const lowStock = allProducts.filter(p => p.stock > 0 && p.stock <= (p.reorderLevel || 5)).length;
        const outOfStock = allProducts.filter(p => p.stock === 0).length;
        return (
            <div className="report-summary">
                <div className="report-stat">
                    <span className="input-label">Total Products</span>
                    <span className="report-stat-value">{totalProducts}</span>
                </div>
                <div className="report-stat">
                    <span className="input-label">Low Stock Items</span>
                    <span className="report-stat-value report-warning">{lowStock}</span>
                </div>
                <div className="report-stat">
                    <span className="input-label">Out of Stock</span>
                    <span className="report-stat-value report-danger">{outOfStock}</span>
                </div>
            </div>
        );
    };

    const getStockStatus = (product) => {
        if (product.stock === 0) return { label: 'Out of Stock', className: 'stock-out' };
        if (product.stock <= (product.reorderLevel || 5)) return { label: 'Low Stock', className: 'stock-low' };
        return { label: 'In Stock', className: 'stock-ok' };
    };

    const renderStockTable = () => (
        <div className="table-container">
            <table className="data-table">
                <thead>
                    <tr>
                        <th>SKU</th>
                        <th>Product Name</th>
                        <th>Category</th>
                        <th>Weight (g)</th>
                        <th>Purity</th>
                        <th>Stock</th>
                        <th>Reorder Level</th>
                        <th>Status</th>
                    </tr>
                </thead>
                <tbody>
                    {allProducts.length === 0 ? (
                        <tr>
                            <td colSpan="8" className="empty-row">
                                {loading ? 'Loading products...' : 'No products found. Click Generate to load data.'}
                            </td>
                        </tr>
                    ) : (
                        allProducts.map(product => {
                            const status = getStockStatus(product);
                            return (
                                <tr key={product._id}>
                                    <td className="mono" style={{ fontSize: '0.8125rem' }}>{product.sku}</td>
                                    <td>{product.name}</td>
                                    <td style={{ textTransform: 'capitalize' }}>{product.category?.replace(/-/g, ' ')}</td>
                                    <td className="mono">{product.weightGrams}g</td>
                                    <td className="mono">{product.purity}%</td>
                                    <td className="mono" style={{ fontWeight: 600 }}>{product.stock}</td>
                                    <td className="mono">{product.reorderLevel || 5}</td>
                                    <td><span className={`stock-badge ${status.className}`}>{status.label}</span></td>
                                </tr>
                            );
                        })
                    )}
                </tbody>
            </table>
        </div>
    );

    // ──────────────────────────────────────────────
    // CUSTOMER REPORT
    // ──────────────────────────────────────────────
    const renderCustomerSummary = () => {
        const totalSpend = allCustomers.reduce((sum, c) => sum + (c.totalSpend || 0), 0);
        const avgSpend = allCustomers.length > 0 ? totalSpend / allCustomers.length : 0;
        return (
            <div className="report-summary">
                <div className="report-stat">
                    <span className="input-label">Total Customers</span>
                    <span className="report-stat-value">{allCustomers.length}</span>
                </div>
                <div className="report-stat">
                    <span className="input-label">Total Spend</span>
                    <span className="report-stat-value mono">{formatCurrency(totalSpend)}</span>
                </div>
                <div className="report-stat">
                    <span className="input-label">Avg Spend / Customer</span>
                    <span className="report-stat-value mono">{formatCurrency(avgSpend)}</span>
                </div>
            </div>
        );
    };

    const renderCustomerTable = () => (
        <div className="table-container">
            <table className="data-table">
                <thead>
                    <tr>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Phone</th>
                        <th>Tier</th>
                        <th>Total Orders</th>
                        <th>Total Spend</th>
                        <th>Loyalty Points</th>
                        <th>Join Date</th>
                    </tr>
                </thead>
                <tbody>
                    {allCustomers.length === 0 ? (
                        <tr>
                            <td colSpan="8" className="empty-row">
                                {loading ? 'Loading customers...' : 'No customers found. Click Generate to load data.'}
                            </td>
                        </tr>
                    ) : (
                        allCustomers.map(customer => (
                            <tr key={customer._id}>
                                <td>{customer.name}</td>
                                <td style={{ fontSize: '0.8125rem' }}>{customer.email}</td>
                                <td className="mono">{customer.phone}</td>
                                <td><span className={`tier-badge tier-${customer.tier}`}>{customer.tier}</span></td>
                                <td className="mono">{customer.totalOrders || 0}</td>
                                <td className="mono" style={{ fontWeight: 600 }}>{formatCurrency(customer.totalSpend || 0)}</td>
                                <td className="mono">{customer.loyaltyPoints || 0}</td>
                                <td>{customer.joinDate ? format(new Date(customer.joinDate), 'dd MMM yyyy') : '—'}</td>
                            </tr>
                        ))
                    )}
                </tbody>
            </table>
        </div>
    );

    // ──────────────────────────────────────────────
    // GST REPORT
    // ──────────────────────────────────────────────
    const renderGstSummary = () => {
        const totalTaxable = filteredOrders.reduce((sum, o) => sum + (o.subtotal || 0), 0);
        const totalGst = filteredOrders.reduce((sum, o) => sum + (o.gstTotal || 0), 0);
        const totalInvoice = filteredOrders.reduce((sum, o) => sum + (o.grandTotal || 0), 0);
        return (
            <div className="report-summary">
                <div className="report-stat">
                    <span className="input-label">Total Taxable Amount</span>
                    <span className="report-stat-value mono">{formatCurrency(totalTaxable)}</span>
                </div>
                <div className="report-stat">
                    <span className="input-label">Total GST Collected</span>
                    <span className="report-stat-value mono">{formatCurrency(totalGst)}</span>
                </div>
                <div className="report-stat">
                    <span className="input-label">Total Invoice Amount</span>
                    <span className="report-stat-value mono">{formatCurrency(totalInvoice)}</span>
                </div>
            </div>
        );
    };

    const renderGstTable = () => (
        <div className="table-container">
            <table className="data-table">
                <thead>
                    <tr>
                        <th>Order ID</th>
                        <th>Date</th>
                        <th>Customer</th>
                        <th>Taxable Amount</th>
                        <th>CGST (1.5%)</th>
                        <th>SGST (1.5%)</th>
                        <th>Total GST</th>
                        <th>Grand Total</th>
                        <th>Payment</th>
                    </tr>
                </thead>
                <tbody>
                    {filteredOrders.length === 0 ? (
                        <tr>
                            <td colSpan="9" className="empty-row">
                                {loading ? 'Loading orders...' : 'No orders found for the selected date range. Try adjusting the dates and click Generate.'}
                            </td>
                        </tr>
                    ) : (
                        filteredOrders.map(order => {
                            const halfGst = (order.gstTotal || 0) / 2;
                            return (
                                <tr key={order._id}>
                                    <td className="mono" style={{ fontSize: '0.8125rem' }}>{order.orderId}</td>
                                    <td>{format(new Date(order.createdAt), 'dd MMM yyyy')}</td>
                                    <td>{order.customerName}</td>
                                    <td className="mono">{formatCurrency(order.subtotal)}</td>
                                    <td className="mono">{formatCurrency(halfGst)}</td>
                                    <td className="mono">{formatCurrency(halfGst)}</td>
                                    <td className="mono" style={{ fontWeight: 600 }}>{formatCurrency(order.gstTotal)}</td>
                                    <td className="mono" style={{ fontWeight: 600 }}>{formatCurrency(order.grandTotal)}</td>
                                    <td><span className={`status-badge status-${order.paymentStatus || 'pending'}`}>{order.paymentStatus || 'pending'}</span></td>
                                </tr>
                            );
                        })
                    )}
                </tbody>
            </table>
        </div>
    );

    // ──────────────────────────────────────────────
    // RENDER DISPATCHER
    // ──────────────────────────────────────────────
    const renderSummary = () => {
        switch (reportType) {
            case 'sales': return renderSalesSummary();
            case 'stock': return renderStockSummary();
            case 'customer': return renderCustomerSummary();
            case 'gst': return renderGstSummary();
            default: return renderSalesSummary();
        }
    };

    const renderTable = () => {
        switch (reportType) {
            case 'sales': return renderSalesTable();
            case 'stock': return renderStockTable();
            case 'customer': return renderCustomerTable();
            case 'gst': return renderGstTable();
            default: return renderSalesTable();
        }
    };

    // ──────────────────────────────────────────────
    // CSV EXPORT
    // ──────────────────────────────────────────────
    const handleExportCSV = () => {
        let headers, rows, summaryRows;

        switch (reportType) {
            case 'sales': {
                if (filteredOrders.length === 0) { alert('No data to export. Please generate a report first.'); return; }
                const totalRevenue = filteredOrders.reduce((sum, o) => sum + (o.grandTotal || 0), 0);
                const avgOrderValue = filteredOrders.length > 0 ? totalRevenue / filteredOrders.length : 0;
                headers = ['Order ID', 'Date', 'Customer', 'Items', 'Subtotal', 'GST', 'Total', 'Status'];
                rows = filteredOrders.map(order => [
                    order.orderId || '', format(new Date(order.createdAt), 'dd MMM yyyy'),
                    order.customerName || '', order.items?.length || 0,
                    order.subtotal || 0, order.gstTotal || 0, order.grandTotal || 0, order.status || '',
                ]);
                summaryRows = [
                    ['Total Orders', filteredOrders.length],
                    ['Total Revenue', totalRevenue.toFixed(2)],
                    ['Avg Order Value', avgOrderValue.toFixed(2)],
                    ['Date Range', `${dateFrom} to ${dateTo}`],
                ];
                break;
            }
            case 'stock': {
                if (allProducts.length === 0) { alert('No data to export. Please generate a report first.'); return; }
                const lowStock = allProducts.filter(p => p.stock > 0 && p.stock <= (p.reorderLevel || 5)).length;
                const outOfStock = allProducts.filter(p => p.stock === 0).length;
                headers = ['SKU', 'Product Name', 'Category', 'Weight (g)', 'Purity', 'Stock', 'Reorder Level', 'Status'];
                rows = allProducts.map(product => {
                    const status = getStockStatus(product);
                    return [
                        product.sku, product.name, product.category?.replace(/-/g, ' '),
                        product.weightGrams, product.purity + '%', product.stock,
                        product.reorderLevel || 5, status.label,
                    ];
                });
                summaryRows = [
                    ['Total Products', allProducts.length],
                    ['Low Stock Items', lowStock],
                    ['Out of Stock Items', outOfStock],
                ];
                break;
            }
            case 'customer': {
                if (allCustomers.length === 0) { alert('No data to export. Please generate a report first.'); return; }
                const totalSpend = allCustomers.reduce((sum, c) => sum + (c.totalSpend || 0), 0);
                const avgSpend = allCustomers.length > 0 ? totalSpend / allCustomers.length : 0;
                headers = ['Name', 'Email', 'Phone', 'Tier', 'Total Orders', 'Total Spend', 'Loyalty Points', 'Join Date'];
                rows = allCustomers.map(c => [
                    c.name, c.email, c.phone, c.tier, c.totalOrders || 0,
                    c.totalSpend || 0, c.loyaltyPoints || 0,
                    c.joinDate ? format(new Date(c.joinDate), 'dd MMM yyyy') : '',
                ]);
                summaryRows = [
                    ['Total Customers', allCustomers.length],
                    ['Total Spend', totalSpend.toFixed(2)],
                    ['Avg Spend / Customer', avgSpend.toFixed(2)],
                ];
                break;
            }
            case 'gst': {
                if (filteredOrders.length === 0) { alert('No data to export. Please generate a report first.'); return; }
                const totalTaxable = filteredOrders.reduce((sum, o) => sum + (o.subtotal || 0), 0);
                const totalGst = filteredOrders.reduce((sum, o) => sum + (o.gstTotal || 0), 0);
                const totalInvoice = filteredOrders.reduce((sum, o) => sum + (o.grandTotal || 0), 0);
                headers = ['Order ID', 'Date', 'Customer', 'Taxable Amount', 'CGST (1.5%)', 'SGST (1.5%)', 'Total GST', 'Grand Total', 'Payment Status'];
                rows = filteredOrders.map(order => {
                    const halfGst = (order.gstTotal || 0) / 2;
                    return [
                        order.orderId || '', format(new Date(order.createdAt), 'dd MMM yyyy'),
                        order.customerName || '', order.subtotal || 0,
                        halfGst.toFixed(2), halfGst.toFixed(2),
                        order.gstTotal || 0, order.grandTotal || 0,
                        order.paymentStatus || 'pending',
                    ];
                });
                summaryRows = [
                    ['Total Taxable Amount', totalTaxable.toFixed(2)],
                    ['Total GST Collected', totalGst.toFixed(2)],
                    ['Total Invoice Amount', totalInvoice.toFixed(2)],
                    ['Date Range', `${dateFrom} to ${dateTo}`],
                ];
                break;
            }
            default:
                return;
        }

        // Add summary footer
        rows.push([]);
        rows.push(['Summary']);
        summaryRows.forEach(r => rows.push(r));
        rows.push(['Report Type', REPORT_TYPES.find(r => r.value === reportType)?.label || reportType]);

        const csvContent = [
            headers.join(','),
            ...rows.map(row =>
                row.map(cell => {
                    const str = String(cell);
                    return str.includes(',') || str.includes('"') || str.includes('\n')
                        ? `"${str.replace(/"/g, '""')}"`
                        : str;
                }).join(',')
            )
        ].join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${reportType}_report_${dateFrom}_to_${dateTo}.csv`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    return (
        <div className="reports-page">
            <div className="page-header">
                <h1>Reports</h1>
                <Button icon={Download} variant="secondary" onClick={handleExportCSV}>Export CSV</Button>
            </div>

            {/* Controls */}
            <div className="reports-controls">
                <div className="input-group">
                    <label className="input-label">Report Type</label>
                    <select
                        className="input-field"
                        value={reportType}
                        onChange={(e) => { setReportType(e.target.value); setGenerated(false); }}
                    >
                        {REPORT_TYPES.map(r => (
                            <option key={r.value} value={r.value}>{r.label}</option>
                        ))}
                    </select>
                </div>
                {needsDateFilter && (
                    <>
                        <div className="input-group">
                            <label className="input-label">From</label>
                            <input type="date" className="input-field" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
                        </div>
                        <div className="input-group">
                            <label className="input-label">To</label>
                            <input type="date" className="input-field" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
                        </div>
                    </>
                )}
                <Button
                    icon={RefreshCw}
                    variant="primary"
                    style={{ alignSelf: 'flex-end' }}
                    onClick={handleGenerate}
                    disabled={loading}
                >
                    {loading ? 'Generating...' : 'Generate'}
                </Button>
            </div>

            {/* Report type indicator */}
            <div className="report-type-banner">
                <FileText size={18} />
                <span>{REPORT_TYPES.find(r => r.value === reportType)?.label}</span>
            </div>

            {/* Summary */}
            {renderSummary()}

            {/* Report table */}
            {renderTable()}
        </div>
    );
};

export default Reports;
