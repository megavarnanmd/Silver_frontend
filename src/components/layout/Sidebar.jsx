import { NavLink, useLocation } from 'react-router-dom';
import { LayoutDashboard, Package, ShoppingBag, Users, FileText, LogOut, AlertTriangle, Ruler } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { MOCK_PRODUCTS } from '../../utils/mockData';
import './Sidebar.css';

const Sidebar = () => {
    const { user, isAdmin, logout } = useAuth();
    const location = useLocation();

    const lowStockCount = MOCK_PRODUCTS.filter(p => p.stock > 0 && p.stock <= p.reorderLevel).length;

    const navItems = [
        { to: '/admin', icon: LayoutDashboard, label: 'Dashboard', end: true },
        { to: '/admin/products', icon: Package, label: 'Products' },
        { to: '/admin/orders', icon: ShoppingBag, label: 'Orders' },
        { to: '/admin/customers', icon: Users, label: 'Customers' },
        { to: '/admin/size-guides', icon: Ruler, label: 'Size Guides' },
    ];

    // Only admin can see analytics/reports
    if (isAdmin) {
        navItems.push({ to: '/admin/reports', icon: FileText, label: 'Reports' });
    }

    return (
        <aside className="admin-sidebar">
            <div className="sidebar-header">
                <div className="sidebar-user">
                    <div className="sidebar-user-avatar">
                        {user?.name?.charAt(0) || 'A'}
                    </div>
                    <div className="sidebar-user-info">
                        <span className="sidebar-user-name">{user?.name}</span>
                        <span className="sidebar-user-role">{user?.role}</span>
                    </div>
                </div>
            </div>

            <nav className="sidebar-nav">
                {navItems.map(item => (
                    <NavLink
                        key={item.to}
                        to={item.to}
                        end={item.end}
                        className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
                    >
                        <item.icon size={18} />
                        <span>{item.label}</span>
                    </NavLink>
                ))}
            </nav>

            {/* Low stock alert */}
            {lowStockCount > 0 && (
                <div className="sidebar-alert">
                    <AlertTriangle size={16} />
                    <span>{lowStockCount} low stock items</span>
                </div>
            )}

            <div className="sidebar-footer">
                <button className="sidebar-link" onClick={logout}>
                    <LogOut size={18} />
                    <span>Logout</span>
                </button>
            </div>
        </aside>
    );
};

export default Sidebar;
