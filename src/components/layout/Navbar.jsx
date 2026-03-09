import { Link, useLocation } from 'react-router-dom';
import { ShoppingCart, User, LogOut, Menu, X } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import { useSilverRate } from '../../context/SilverRateContext';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import './Navbar.css';

const NAV_LINKS = [
    { to: '/', label: 'Home' },
    { to: '/catalog', label: 'Catalog' },
    { to: '/size-guide', label: 'Size Guide' },
    { to: '/about', label: 'About', external: true },
];

const Navbar = () => {
    const [mobileOpen, setMobileOpen] = useState(false);
    const [userMenuOpen, setUserMenuOpen] = useState(false);
    const { ratePerGram } = useSilverRate();
    const { itemCount, setIsOpen } = useCart();
    const { isAuthenticated, user, isAdmin, isStaff, logout } = useAuth();
    const location = useLocation();
    const menuRef = useRef(null);

    // Close user menu on outside click
    useEffect(() => {
        const handleClick = (e) => {
            if (menuRef.current && !menuRef.current.contains(e.target)) {
                setUserMenuOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClick);
        return () => document.removeEventListener('mousedown', handleClick);
    }, []);

    // Close menu on route change
    useEffect(() => {
        setUserMenuOpen(false);
    }, [location.pathname]);

    return (
        <nav className="store-navbar">
            <div className="container">
                <div className="navbar-inner">
                    {/* Logo */}
                    <Link to="/" className="navbar-logo">
                        <img src="/assets/logo.png" alt="Radha Velli Mahaal" className="navbar-logo-img" onError={(e) => e.target.style.display = 'none'} />
                        <div className="navbar-logo-text">
                            <span className="logo-text">RADHA VELLI MAHAAL</span>
                            <span className="logo-accent">ராதா வெள்ளி மஹால்</span>
                        </div>
                    </Link>

                    {/* Desktop nav */}
                    <div className={`navbar-links ${mobileOpen ? 'open' : ''}`}>
                        {NAV_LINKS.map(link => (
                            link.external ? (
                                <a
                                    key={link.to}
                                    href="/about-us.html"
                                    className="navbar-link"
                                    onClick={() => setMobileOpen(false)}
                                >
                                    {link.label}
                                </a>
                            ) : (
                                <Link
                                    key={link.to}
                                    to={link.to}
                                    className={`navbar-link ${location.pathname === link.to ? 'active' : ''}`}
                                    onClick={() => setMobileOpen(false)}
                                >
                                    {link.label}
                                </Link>
                            )
                        ))}
                    </div>

                    {/* Right section */}
                    <div className="navbar-right">
                        {/* Silver rate */}
                        <div className="navbar-rate mono">
                            Silver Today: ₹{ratePerGram.toFixed(2)}/g
                        </div>

                        {/* Cart */}
                        <button className="navbar-cart-btn" onClick={() => setIsOpen(true)} aria-label="Open cart">
                            <ShoppingCart size={20} />
                            {itemCount > 0 && <span className="cart-count">{itemCount}</span>}
                        </button>

                        {/* Account */}
                        {isAuthenticated ? (
                            <div className="navbar-user-menu" ref={menuRef}>
                                <button
                                    className="navbar-account-btn"
                                    onClick={() => setUserMenuOpen(!userMenuOpen)}
                                    aria-label="Account menu"
                                >
                                    <User size={20} />
                                </button>
                                {userMenuOpen && (
                                    <div className="navbar-dropdown">
                                        <div className="navbar-dropdown-header">
                                            <span className="navbar-dropdown-name">{user?.name}</span>
                                            <span className="navbar-dropdown-role">{user?.role}</span>
                                        </div>
                                        <div className="navbar-dropdown-divider" />
                                        {(isAdmin || isStaff) && (
                                            <Link to="/admin" className="navbar-dropdown-item">
                                                Admin Panel
                                            </Link>
                                        )}
                                        <Link to="/account" className="navbar-dropdown-item">
                                            My Account
                                        </Link>
                                        <Link to="/account/orders" className="navbar-dropdown-item">
                                            My Orders
                                        </Link>
                                        <div className="navbar-dropdown-divider" />
                                        <button className="navbar-dropdown-item navbar-dropdown-logout" onClick={logout}>
                                            <LogOut size={14} />
                                            Sign Out
                                        </button>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <Link to="/login" className="navbar-account-btn" aria-label="Login">
                                <User size={20} />
                            </Link>
                        )}

                        {/* Mobile toggle */}
                        <button className="navbar-mobile-toggle" onClick={() => setMobileOpen(!mobileOpen)} aria-label="Toggle menu">
                            {mobileOpen ? <X size={22} /> : <Menu size={22} />}
                        </button>
                    </div>
                </div>
            </div>
        </nav>
    );
};

export default Navbar;
