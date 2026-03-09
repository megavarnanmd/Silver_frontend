import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { productsAPI } from '../../utils/api';
import { useSilverRate } from '../../context/SilverRateContext';
import ProductCard from '../../components/products/ProductCard';
import { ArrowRight, Shield, Award, Truck } from 'lucide-react';
import './Home.css';

const Home = () => {
    const { ratePerGram } = useSilverRate();
    const [featured, setFeatured] = useState([]);
    const [latest, setLatest] = useState([]);

    useEffect(() => {
        productsAPI.getAll().then(products => {
            setFeatured(products.filter(p => p.isFeatured).slice(0, 3));
            setLatest(products.slice(0, 4));
        }).catch(console.error);
    }, []);

    return (
        <div className="home-page">
            {/* Hero Section */}
            <section className="hero">
                <div className="container">
                    <div className="hero-content">
                        <h1 className="hero-title">
                            HANDCRAFTED<br />
                            <span className="hero-title-accent">SILVER</span> JEWELLERY
                        </h1>
                        <p className="hero-subtitle">
                            Premium sterling silver pieces crafted with precision. Live silver rate pricing, loyalty rewards, and GST-ready billing.
                        </p>
                        <div className="hero-rate mono">
                            Silver Rate Today: ₹{ratePerGram.toFixed(2)}/g
                        </div>
                        <div className="hero-actions">
                            <Link to="/catalog" className="btn btn-primary btn-lg">
                                BROWSE CATALOG
                                <ArrowRight size={18} />
                            </Link>
                            <Link to="/catalog" className="btn btn-secondary btn-lg">
                                VIEW ALL
                            </Link>
                        </div>
                    </div>
                    <div className="hero-visual">
                        <div className="hero-visual-inner">
                            <img src="/assets/logo.png" alt="Radha Velli Mahaal" className="hero-logo-img" />
                        </div>
                    </div>
                </div>
            </section>

            {/* Features */}
            <section className="features">
                <div className="container">
                    <div className="features-grid">
                        <div className="feature-item">
                            <Shield size={28} />
                            <h4>925 Certified Silver</h4>
                            <p>Every piece tested for purity. 92.5% and 99.9% options available.</p>
                        </div>
                        <div className="feature-item">
                            <Award size={28} />
                            <h4>Loyalty Rewards</h4>
                            <p>Earn points on every purchase. Bronze, Silver & Gold tiers.</p>
                        </div>
                        <div className="feature-item">
                            <Truck size={28} />
                            <h4>In-Store & Online</h4>
                            <p>Browse online, pick up in store. Real-time stock availability.</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* Featured Products */}
            <section className="section-featured">
                <div className="container">
                    <div className="section-header">
                        <h2>Featured Pieces</h2>
                        <Link to="/catalog" className="btn btn-ghost">
                            View All <ArrowRight size={16} />
                        </Link>
                    </div>
                    <div className="products-grid-featured">
                        {featured.map(product => (
                            <ProductCard key={product._id} product={product} featured={false} />
                        ))}
                    </div>
                </div>
            </section>

            {/* New Arrivals */}
            <section className="section-new">
                <div className="container">
                    <div className="section-header">
                        <h2>New Arrivals</h2>
                        <Link to="/catalog" className="btn btn-ghost">
                            View All <ArrowRight size={16} />
                        </Link>
                    </div>
                    <div className="products-grid-new">
                        {latest.map(product => (
                            <ProductCard key={product._id} product={product} />
                        ))}
                    </div>
                </div>
            </section>
        </div>
    );
};

export default Home;
