import { useState, useEffect } from 'react';
import { Ruler, Save, Plus, Trash2, ChevronLeft, Star, AlertCircle, Check } from 'lucide-react';
import './SizeGuideManager.css';

const API = 'http://localhost:5000/api/sizeguides';

const CATEGORIES = [
    { key: 'ring', label: 'Rings' },
    { key: 'necklace', label: 'Necklaces' },
    { key: 'bracelet', label: 'Bracelets' },
    { key: 'bangle', label: 'Bangles' },
    { key: 'anklet', label: 'Anklets' },
    { key: 'chain', label: 'Chains' },
];

const SizeGuideManager = () => {
    const [guidesList, setGuidesList] = useState([]);
    const [editing, setEditing] = useState(null); // category key or null
    const [form, setForm] = useState(null);
    const [saving, setSaving] = useState(false);
    const [saveMsg, setSaveMsg] = useState('');
    const [loading, setLoading] = useState(true);

    const token = localStorage.getItem('token');
    const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };

    // Fetch all guides
    useEffect(() => {
        fetchList();
    }, []);

    const fetchList = async () => {
        setLoading(true);
        try {
            const res = await fetch(API, { headers: { Authorization: `Bearer ${token}` } });
            if (res.ok) setGuidesList(await res.json());
        } catch { /* silent */ }
        setLoading(false);
    };

    // Open editor for a category
    const openEditor = async (catKey) => {
        try {
            const res = await fetch(`${API}/${catKey}`, { headers: { Authorization: `Bearer ${token}` } });
            if (res.ok) {
                const data = await res.json();
                setForm({
                    category: data.category,
                    displayName: data.displayName,
                    icon: data.icon || 'ruler',
                    steps: data.steps || [],
                    tips: data.tips || [],
                    sizeChart: data.sizeChart || [],
                });
            } else {
                // Not found — create blank
                const cat = CATEGORIES.find(c => c.key === catKey);
                setForm({
                    category: catKey,
                    displayName: cat?.label || catKey,
                    icon: 'ruler',
                    steps: [''],
                    tips: [''],
                    sizeChart: [{ label: '', us: '', uk: '', eu: '', circumference: '', diameter: '', innerDia: '', length: '', isPopular: false }],
                });
            }
        } catch {
            const cat = CATEGORIES.find(c => c.key === catKey);
            setForm({
                category: catKey,
                displayName: cat?.label || catKey,
                icon: 'ruler',
                steps: [''],
                tips: [''],
                sizeChart: [{ label: '', us: '', uk: '', eu: '', circumference: '', diameter: '', innerDia: '', length: '', isPopular: false }],
            });
        }
        setEditing(catKey);
        setSaveMsg('');
    };

    // Save
    const handleSave = async () => {
        if (!form) return;
        setSaving(true);
        setSaveMsg('');
        try {
            const res = await fetch(`${API}/${form.category}`, {
                method: 'PUT',
                headers,
                body: JSON.stringify(form),
            });
            if (res.ok) {
                setSaveMsg('Saved successfully!');
                fetchList();
            } else {
                const err = await res.json();
                setSaveMsg(`Error: ${err.error}`);
            }
        } catch (e) {
            setSaveMsg(`Error: ${e.message}`);
        }
        setSaving(false);
    };

    // Steps / Tips helpers
    const updateStep = (i, val) => {
        const s = [...form.steps]; s[i] = val; setForm({ ...form, steps: s });
    };
    const addStep = () => setForm({ ...form, steps: [...form.steps, ''] });
    const removeStep = (i) => setForm({ ...form, steps: form.steps.filter((_, j) => j !== i) });

    const updateTip = (i, val) => {
        const t = [...form.tips]; t[i] = val; setForm({ ...form, tips: t });
    };
    const addTip = () => setForm({ ...form, tips: [...form.tips, ''] });
    const removeTip = (i) => setForm({ ...form, tips: form.tips.filter((_, j) => j !== i) });

    // Size chart row helpers
    const updateRow = (i, field, val) => {
        const rows = [...form.sizeChart];
        rows[i] = { ...rows[i], [field]: val };
        setForm({ ...form, sizeChart: rows });
    };
    const togglePopular = (i) => {
        const rows = [...form.sizeChart];
        rows[i] = { ...rows[i], isPopular: !rows[i].isPopular };
        setForm({ ...form, sizeChart: rows });
    };
    const addRow = () => {
        setForm({
            ...form,
            sizeChart: [...form.sizeChart, { label: '', us: '', uk: '', eu: '', circumference: '', diameter: '', innerDia: '', length: '', isPopular: false }],
        });
    };
    const removeRow = (i) => {
        setForm({ ...form, sizeChart: form.sizeChart.filter((_, j) => j !== i) });
    };

    // List view
    if (!editing) {
        return (
            <div className="sgm-container">
                <div className="sgm-header">
                    <Ruler size={24} />
                    <h1 className="sgm-title">SIZE GUIDE MANAGER</h1>
                </div>
                <p className="sgm-desc">Manage size charts for all 6 jewellery categories. Click any category to edit.</p>

                {loading ? (
                    <p className="sgm-loading">Loading…</p>
                ) : (
                    <div className="sgm-cat-grid">
                        {CATEGORIES.map(cat => {
                            const found = guidesList.find(g => g.category === cat.key);
                            return (
                                <button key={cat.key} className="sgm-cat-card" onClick={() => openEditor(cat.key)}>
                                    <div className="sgm-cat-icon"><Ruler size={20} /></div>
                                    <div className="sgm-cat-info">
                                        <span className="sgm-cat-name">{cat.label}</span>
                                        <span className="sgm-cat-date">
                                            {found ? `Updated ${new Date(found.updatedAt).toLocaleDateString()}` : 'Not configured'}
                                        </span>
                                    </div>
                                    <ChevronLeft size={16} className="sgm-cat-arrow" />
                                </button>
                            );
                        })}
                    </div>
                )}
            </div>
        );
    }

    // Edit view
    return (
        <div className="sgm-container">
            <div className="sgm-header">
                <button className="sgm-back" onClick={() => { setEditing(null); setForm(null); }}>
                    <ChevronLeft size={20} /> Back
                </button>
                <h1 className="sgm-title">EDIT — {form?.displayName?.toUpperCase()}</h1>
                <button className="sgm-save-btn" onClick={handleSave} disabled={saving}>
                    <Save size={16} />
                    {saving ? 'Saving…' : 'Save'}
                </button>
            </div>

            {saveMsg && (
                <div className={`sgm-msg ${saveMsg.startsWith('Error') ? 'error' : 'success'}`}>
                    {saveMsg.startsWith('Error') ? <AlertCircle size={14} /> : <Check size={14} />}
                    {saveMsg}
                </div>
            )}

            {/* Display Name */}
            <div className="sgm-field">
                <label className="sgm-label">Display Name</label>
                <input className="sgm-input" value={form?.displayName || ''} onChange={e => setForm({ ...form, displayName: e.target.value })} />
            </div>

            {/* Steps */}
            <div className="sgm-section">
                <div className="sgm-section-header">
                    <h3 className="sgm-section-title">Measurement Steps</h3>
                    <button className="sgm-add-btn" onClick={addStep}><Plus size={14} /> Add Step</button>
                </div>
                {form?.steps?.map((s, i) => (
                    <div key={i} className="sgm-list-row">
                        <span className="sgm-row-num">{i + 1}.</span>
                        <input className="sgm-input" value={s} onChange={e => updateStep(i, e.target.value)} placeholder="Step description" />
                        <button className="sgm-del-btn" onClick={() => removeStep(i)}><Trash2 size={14} /></button>
                    </div>
                ))}
            </div>

            {/* Tips */}
            <div className="sgm-section">
                <div className="sgm-section-header">
                    <h3 className="sgm-section-title">Tips</h3>
                    <button className="sgm-add-btn" onClick={addTip}><Plus size={14} /> Add Tip</button>
                </div>
                {form?.tips?.map((t, i) => (
                    <div key={i} className="sgm-list-row">
                        <span className="sgm-row-num">•</span>
                        <input className="sgm-input" value={t} onChange={e => updateTip(i, e.target.value)} placeholder="Tip" />
                        <button className="sgm-del-btn" onClick={() => removeTip(i)}><Trash2 size={14} /></button>
                    </div>
                ))}
            </div>

            {/* Size Chart Table */}
            <div className="sgm-section">
                <div className="sgm-section-header">
                    <h3 className="sgm-section-title">Size Chart</h3>
                    <button className="sgm-add-btn" onClick={addRow}><Plus size={14} /> Add Row</button>
                </div>
                <div className="sgm-table-scroll">
                    <table className="sgm-table">
                        <thead>
                            <tr>
                                <th>Label</th>
                                <th>US</th>
                                <th>UK</th>
                                <th>EU</th>
                                <th>Circumference</th>
                                <th>Diameter</th>
                                <th>Inner Dia</th>
                                <th>Length</th>
                                <th>Popular</th>
                                <th></th>
                            </tr>
                        </thead>
                        <tbody>
                            {form?.sizeChart?.map((row, i) => (
                                <tr key={i}>
                                    <td><input className="sgm-cell-input" value={row.label} onChange={e => updateRow(i, 'label', e.target.value)} /></td>
                                    <td><input className="sgm-cell-input" value={row.us} onChange={e => updateRow(i, 'us', e.target.value)} /></td>
                                    <td><input className="sgm-cell-input" value={row.uk} onChange={e => updateRow(i, 'uk', e.target.value)} /></td>
                                    <td><input className="sgm-cell-input" value={row.eu} onChange={e => updateRow(i, 'eu', e.target.value)} /></td>
                                    <td><input className="sgm-cell-input" value={row.circumference} onChange={e => updateRow(i, 'circumference', e.target.value)} /></td>
                                    <td><input className="sgm-cell-input" value={row.diameter} onChange={e => updateRow(i, 'diameter', e.target.value)} /></td>
                                    <td><input className="sgm-cell-input" value={row.innerDia} onChange={e => updateRow(i, 'innerDia', e.target.value)} /></td>
                                    <td><input className="sgm-cell-input" value={row.length} onChange={e => updateRow(i, 'length', e.target.value)} /></td>
                                    <td>
                                        <button className={`sgm-pop-toggle ${row.isPopular ? 'active' : ''}`} onClick={() => togglePopular(i)}>
                                            <Star size={14} />
                                        </button>
                                    </td>
                                    <td>
                                        <button className="sgm-del-btn" onClick={() => removeRow(i)}><Trash2 size={14} /></button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default SizeGuideManager;
