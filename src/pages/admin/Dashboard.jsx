import { useState, useEffect } from 'react';
import KPICard from '../../components/ui/KPICard';
import Badge from '../../components/ui/Badge';
import { useAuth } from '../../context/AuthContext';
import { analyticsAPI } from '../../utils/api';
import { productsAPI } from '../../utils/api';
import { formatCurrency } from '../../utils/priceCalculator';
import { LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { AlertTriangle } from 'lucide-react';
import './Dashboard.css';

const CHART_COLORS = ['#1a1f2e', '#5c677d', '#9aa3b2', '#c0c8d8', '#e2e6ed', '#1a4a8a'];

const Dashboard = () => {
    const { user } = useAuth();
    const [analytics, setAnalytics] = useState(null);
    const [lowStockProducts, setLowStockProducts] = useState([]);
    const [outOfStockProducts, setOutOfStockProducts] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [analyticsData, products] = await Promise.all([
                    analyticsAPI.getDashboard(),
                    productsAPI.getAll(),
                ]);
                setAnalytics(analyticsData);
                setLowStockProducts(products.filter(p => p.stock > 0 && p.stock <= p.reorderLevel));
                setOutOfStockProducts(products.filter(p => p.stock === 0));
            } catch (err) {
                console.error('Dashboard fetch error:', err);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, []);

    if (loading || !analytics) {
        return <div className="dashboard-page"><p>Loading dashboard...</p></div>;
    }

    const revenueTrend = analytics.yesterdayRevenue > 0
        ? ((analytics.todayRevenue - analytics.yesterdayRevenue) / analytics.yesterdayRevenue * 100).toFixed(1)
        : 0;
    const orderTrend = analytics.lastMonthOrders > 0
        ? ((analytics.monthOrders - analytics.lastMonthOrders) / analytics.lastMonthOrders * 100).toFixed(1)
        : 0;
    const customerTrend = analytics.lastMonthNewCustomers > 0
        ? ((analytics.newCustomers - analytics.lastMonthNewCustomers) / analytics.lastMonthNewCustomers * 100).toFixed(1)
        : 0;

    return (
        <div className="dashboard-page">
            <div className="dashboard-header">
                <h1>Dashboard</h1>
                <p>Welcome back, {user?.name}</p>
            </div>

            {/* KPI Cards */}
            <div className="kpi-grid">
                <KPICard
                    label="Today's Revenue"
                    value={formatCurrency(analytics.todayRevenue)}
                    trend={Number(revenueTrend)}
                    trendLabel="vs yesterday"
                    staggerIndex={0}
                />
                <KPICard
                    label="Orders This Month"
                    value={analytics.monthOrders}
                    trend={Number(orderTrend)}
                    trendLabel="vs last month"
                    staggerIndex={1}
                />
                <KPICard
                    label="New Customers"
                    value={analytics.newCustomers}
                    trend={Number(customerTrend)}
                    trendLabel="vs last month"
                    staggerIndex={2}
                />
                <KPICard
                    label="Low Stock Items"
                    value={analytics.lowStockCount}
                    staggerIndex={3}
                />
            </div>

            {/* Charts Row 1 */}
            <div className="charts-grid">
                <div className="chart-card chart-wide">
                    <h3>Revenue Trend (30 Days)</h3>
                    <ResponsiveContainer width="100%" height={280}>
                        <LineChart data={analytics.revenueData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="var(--silver-200)" />
                            <XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={d => d.slice(5)} stroke="var(--silver-400)" />
                            <YAxis tick={{ fontSize: 11 }} stroke="var(--silver-400)" />
                            <Tooltip formatter={(val) => formatCurrency(val)} />
                            <Line type="monotone" dataKey="revenue" stroke="var(--accent-contrast)" strokeWidth={2} dot={false} animationDuration={800} />
                        </LineChart>
                    </ResponsiveContainer>
                </div>

                <div className="chart-card">
                    <h3>Top 10 Products</h3>
                    <ResponsiveContainer width="100%" height={280}>
                        <BarChart data={analytics.topProducts} layout="vertical">
                            <CartesianGrid strokeDasharray="3 3" stroke="var(--silver-200)" />
                            <XAxis type="number" tick={{ fontSize: 11 }} stroke="var(--silver-400)" />
                            <YAxis dataKey="name" type="category" width={120} tick={{ fontSize: 11 }} stroke="var(--silver-400)" />
                            <Tooltip formatter={(val) => formatCurrency(val)} />
                            <Bar dataKey="revenue" fill="var(--accent-contrast)" radius={[0, 2, 2, 0]} animationDuration={800} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* Charts Row 2 */}
            <div className="charts-grid">
                <div className="chart-card">
                    <h3>Category Breakdown</h3>
                    <ResponsiveContainer width="100%" height={280}>
                        <PieChart>
                            <Pie
                                data={analytics.categoryBreakdown}
                                dataKey="value"
                                nameKey="category"
                                cx="50%"
                                cy="50%"
                                innerRadius={60}
                                outerRadius={100}
                                animationDuration={800}
                            >
                                {(analytics.categoryBreakdown || []).map((_, i) => (
                                    <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                                ))}
                            </Pie>
                            <Tooltip />
                            <Legend />
                        </PieChart>
                    </ResponsiveContainer>
                </div>

                <div className="chart-card">
                    <h3>Stock Health by Category</h3>
                    <ResponsiveContainer width="100%" height={280}>
                        <BarChart data={analytics.stockHealth}>
                            <CartesianGrid strokeDasharray="3 3" stroke="var(--silver-200)" />
                            <XAxis dataKey="category" tick={{ fontSize: 11 }} stroke="var(--silver-400)" />
                            <YAxis tick={{ fontSize: 11 }} stroke="var(--silver-400)" />
                            <Tooltip />
                            <Legend />
                            <Bar dataKey="inStock" stackId="a" fill="var(--status-success)" name="In Stock" animationDuration={800} />
                            <Bar dataKey="lowStock" stackId="a" fill="var(--status-warning)" name="Low Stock" animationDuration={800} />
                            <Bar dataKey="outOfStock" stackId="a" fill="var(--status-danger)" name="Out of Stock" animationDuration={800} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* Low Stock Alerts */}
            {(lowStockProducts.length > 0 || outOfStockProducts.length > 0) && (
                <div className="stock-alerts">
                    <h3><AlertTriangle size={18} /> Stock Alerts</h3>
                    <div className="stock-alert-list">
                        {outOfStockProducts.map(p => (
                            <div key={p._id} className="stock-alert-item">
                                <span className="mono">{p.sku}</span>
                                <span>{p.name}</span>
                                <Badge variant="danger">OUT OF STOCK</Badge>
                            </div>
                        ))}
                        {lowStockProducts.map(p => (
                            <div key={p._id} className="stock-alert-item">
                                <span className="mono">{p.sku}</span>
                                <span>{p.name}</span>
                                <Badge variant="warning" pulse>{p.stock} LEFT</Badge>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

export default Dashboard;
