import { useState } from 'react';
import Modal from '../ui/Modal';
import Input from '../ui/Input';
import Button from '../ui/Button';
import { useSilverRate } from '../../context/SilverRateContext';

const RateUpdateModal = ({ isOpen, onClose }) => {
    const { ratePerGram, overrideRate } = useSilverRate();
    const [newRate, setNewRate] = useState('');

    const handleSubmit = (e) => {
        e.preventDefault();
        const rate = parseFloat(newRate);
        if (isNaN(rate) || rate <= 0) return;
        overrideRate(rate);
        setNewRate('');
        onClose();
    };

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title="Override Silver Rate"
            footer={
                <>
                    <Button variant="secondary" onClick={onClose}>Cancel</Button>
                    <Button variant="primary" onClick={handleSubmit}>Update Rate</Button>
                </>
            }
        >
            <div style={{ marginBottom: '16px' }}>
                <p style={{ fontSize: '0.875rem', color: 'var(--silver-600)', marginBottom: '8px' }}>
                    Current rate: <strong className="mono">₹{ratePerGram.toFixed(2)}/g</strong>
                </p>
                <p style={{ fontSize: '0.75rem', color: 'var(--status-warning)' }}>
                    This will manually override the live API rate. All product prices will update immediately.
                </p>
            </div>
            <form onSubmit={handleSubmit}>
                <Input
                    label="New Rate (₹/gram)"
                    id="new-rate"
                    type="number"
                    step="0.01"
                    min="0"
                    value={newRate}
                    onChange={(e) => setNewRate(e.target.value)}
                    placeholder={ratePerGram.toFixed(2)}
                />
            </form>
        </Modal>
    );
};

export default RateUpdateModal;
