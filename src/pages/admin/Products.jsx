import { useState, useEffect } from 'react';
import { CATEGORIES, CATEGORY_GROUPS, GENDER_OPTIONS } from '../../utils/mockData';
import { productsAPI } from '../../utils/api';
import { useSilverRate } from '../../context/SilverRateContext';
import { useAuth } from '../../context/AuthContext';
import { calculatePrice, formatCurrency } from '../../utils/priceCalculator';
import Table from '../../components/ui/Table';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import ImageUploader from '../../components/ui/ImageUploader';
import { Edit2, Trash2, Eye, Plus, Search, AlertTriangle } from 'lucide-react';
import './Products.css';

const Products = () => {
    const { ratePerGram } = useSilverRate();
    const { isAdmin } = useAuth();
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [categoryFilter, setCategoryFilter] = useState('');
    const [showAddModal, setShowAddModal] = useState(false);
    const [editingProduct, setEditingProduct] = useState(null);
    const [productImages, setProductImages] = useState([]);
    const [deletingProduct, setDeletingProduct] = useState(null);

    // Fetch products from API
    const fetchProducts = async () => {
        try {
            const data = await productsAPI.getAll({ active: 'false' });
            setProducts(data);
        } catch (err) {
            console.error('Error fetching products:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetchProducts(); }, []);

    const filtered = products.filter(p => {
        const q = search.toLowerCase();
        const matchesSearch = !q || p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q);
        const matchesCategory = !categoryFilter || p.category === categoryFilter;
        return matchesSearch && matchesCategory;
    });

    const getStockBadge = (product) => {
        if (product.stock === 0) return <Badge variant="danger">OUT OF STOCK</Badge>;
        if (product.stock <= product.reorderLevel) return <Badge variant="warning" pulse>LOW STOCK</Badge>;
        return <Badge variant="success">IN STOCK</Badge>;
    };

    const handleOpenAdd = () => {
        setProductImages([]);
        setShowAddModal(true);
    };

    const handleOpenEdit = (product) => {
        const existingImages = (product.images || []).map((url, i) => ({
            id: `existing-${i}`,
            file: null,
            preview: url.startsWith('http') ? url : `http://localhost:5000${url}`,
            name: url.split('/').pop() || `image-${i + 1}.jpg`,
            size: 0,
            isExisting: true,
            url,
        }));
        setProductImages(existingImages);
        setEditingProduct(product);
    };

    const handleCloseModal = () => {
        setShowAddModal(false);
        setEditingProduct(null);
        setProductImages([]);
    };

    const handleSave = async () => {
        const formData = new FormData();
        const nameEl = document.getElementById('prod-name');
        const skuEl = document.getElementById('prod-sku');
        const categoryEl = document.getElementById('prod-category');
        const purityEl = document.getElementById('prod-purity');
        const weightEl = document.getElementById('prod-weight');
        const makingEl = document.getElementById('prod-making');
        const stockEl = document.getElementById('prod-stock');
        const reorderEl = document.getElementById('prod-reorder');
        const genderEl = document.getElementById('prod-gender');

        formData.append('name', nameEl?.value || '');
        formData.append('sku', skuEl?.value || '');
        formData.append('category', categoryEl?.value || '');
        formData.append('gender', genderEl?.value || 'unisex');
        formData.append('purity', purityEl?.value || '92.5');
        formData.append('weightGrams', weightEl?.value || '0');
        formData.append('makingCharge', makingEl?.value || '0');
        formData.append('stock', stockEl?.value || '0');
        formData.append('reorderLevel', reorderEl?.value || '5');

        // Add new image files
        const existingUrls = [];
        productImages.forEach(img => {
            if (img.file) {
                formData.append('images', img.file);
            } else if (img.url) {
                existingUrls.push(img.url);
            }
        });
        if (existingUrls.length > 0) {
            formData.append('existingImages', JSON.stringify(existingUrls));
            formData.append('keepExistingImages', 'true');
        }

        try {
            if (editingProduct) {
                await productsAPI.update(editingProduct._id, formData);
            } else {
                await productsAPI.create(formData);
            }
            handleCloseModal();
            fetchProducts();
        } catch (err) {
            console.error('Save error:', err);
            alert(err.message);
        }
    };

    const handleDeleteConfirm = async () => {
        if (!deletingProduct) return;
        try {
            await productsAPI.delete(deletingProduct._id);
            setProducts(prev => prev.filter(p => p._id !== deletingProduct._id));
            setDeletingProduct(null);
        } catch (err) {
            console.error('Delete error:', err);
            alert(err.message);
        }
    };

    const columns = [
        { header: 'SKU', accessor: 'sku', mono: true },
        { header: 'Product', render: (row) => <span style={{ fontWeight: 600 }}>{row.name}</span> },
        { header: 'Category', render: (row) => <span style={{ textTransform: 'capitalize' }}>{row.category}</span> },
        { header: 'Purity', render: (row) => <span className="mono">{row.purity}%</span> },
        { header: 'Weight', render: (row) => <span className="mono">{row.weightGrams}g</span> },
        {
            header: 'Price',
            render: (row) => {
                if (row.pricingType === 'fixed') return <span className="mono">{formatCurrency(row.fixedPrice)}</span>;
                const p = calculatePrice(row.weightGrams, row.makingCharge, row.purity, ratePerGram);
                return <span className="mono">{formatCurrency(p.total)}</span>;
            }
        },
        { header: 'Stock', render: (row) => <span className="mono">{row.stock}</span> },
        { header: 'Status', render: (row) => getStockBadge(row) },
    ];

    if (loading) return <div className="products-page"><p>Loading products...</p></div>;

    return (
        <div className="products-page">
            <div className="page-header">
                <h1>Products</h1>
                {isAdmin && (
                    <Button icon={Plus} onClick={handleOpenAdd}>
                        Add Product
                    </Button>
                )}
            </div>

            <div className="products-controls">
                <div className="products-search">
                    <Search size={18} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--silver-400)', pointerEvents: 'none' }} />
                    <input
                        type="text"
                        className="input-field"
                        style={{ paddingLeft: '42px' }}
                        placeholder="Search by name or SKU..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>
                <select className="input-field" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} style={{ width: '220px' }}>
                    <option value="">All Categories</option>
                    {CATEGORY_GROUPS.map(g => (
                        <optgroup key={g.key} label={g.label}>
                            {CATEGORIES.filter(c => c.group === g.key).map(c => (
                                <option key={c.value} value={c.value}>{c.label}</option>
                            ))}
                        </optgroup>
                    ))}
                </select>
            </div>

            <Table
                columns={columns}
                data={filtered}
                renderActions={(row) => (
                    <>
                        <button className="btn btn-ghost btn-icon" title="View"><Eye size={16} /></button>
                        {isAdmin && (
                            <>
                                <button className="btn btn-ghost btn-icon" title="Edit" onClick={() => handleOpenEdit(row)}><Edit2 size={16} /></button>
                                <button className="btn btn-ghost btn-icon btn-delete-action" title="Delete" onClick={() => setDeletingProduct(row)}><Trash2 size={16} /></button>
                            </>
                        )}
                    </>
                )}
            />

            {/* Delete Confirmation Modal */}
            <Modal isOpen={!!deletingProduct} onClose={() => setDeletingProduct(null)} title="Delete Product" size="sm"
                footer={<><Button variant="secondary" onClick={() => setDeletingProduct(null)}>Cancel</Button><Button variant="danger" onClick={handleDeleteConfirm}>Delete Product</Button></>}
            >
                {deletingProduct && (
                    <div className="delete-confirm-content">
                        <AlertTriangle size={40} className="delete-confirm-icon" />
                        <p>Are you sure you want to delete <strong>{deletingProduct.name}</strong>?</p>
                        <p className="delete-confirm-sku">SKU: <span className="mono">{deletingProduct.sku}</span></p>
                        <p className="delete-confirm-warning">This action cannot be undone.</p>
                    </div>
                )}
            </Modal>

            {/* Add/Edit Modal */}
            <Modal isOpen={showAddModal || !!editingProduct} onClose={handleCloseModal}
                title={editingProduct ? 'Edit Product' : 'Add New Product'} size="lg"
                footer={<><Button variant="secondary" onClick={handleCloseModal}>Cancel</Button><Button variant="primary" onClick={handleSave}>{editingProduct ? 'Save Changes' : 'Add Product'}</Button></>}
            >
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                    <Input label="Product Name" id="prod-name" placeholder="e.g. Classic Sterling Band" defaultValue={editingProduct?.name || ''} />
                    <Input label="SKU" id="prod-sku" placeholder="e.g. SLV-RING-004" defaultValue={editingProduct?.sku || ''} />
                    <div className="input-group">
                        <label className="input-label">Category</label>
                        <select className="input-field" id="prod-category" defaultValue={editingProduct?.category || ''}>
                            <option value="">Select category</option>
                            {CATEGORY_GROUPS.map(g => (
                                <optgroup key={g.key} label={g.label}>
                                    {CATEGORIES.filter(c => c.group === g.key).map(c => (
                                        <option key={c.value} value={c.value}>{c.label}</option>
                                    ))}
                                </optgroup>
                            ))}
                        </select>
                    </div>
                    <div className="input-group">
                        <label className="input-label">Gender</label>
                        <select className="input-field" id="prod-gender" defaultValue={editingProduct?.gender || 'unisex'}>
                            {GENDER_OPTIONS.map(g => (
                                <option key={g.value} value={g.value}>{g.label}</option>
                            ))}
                        </select>
                    </div>
                    <Input label="Purity (%)" id="prod-purity" type="number" placeholder="92.5" defaultValue={editingProduct?.purity || ''} />
                    <Input label="Weight (grams)" id="prod-weight" type="number" step="0.1" defaultValue={editingProduct?.weightGrams || ''} />
                    <Input label="Making Charge (%)" id="prod-making" type="number" defaultValue={editingProduct?.makingCharge || ''} />
                    <Input label="Stock Quantity" id="prod-stock" type="number" defaultValue={editingProduct?.stock || ''} />
                    <Input label="Reorder Level" id="prod-reorder" type="number" defaultValue={editingProduct?.reorderLevel || ''} />
                    <ImageUploader images={productImages} onChange={setProductImages} maxImages={6} />
                </div>
            </Modal>
        </div>
    );
};

export default Products;
