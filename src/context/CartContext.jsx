import { createContext, useContext, useState, useCallback, useMemo } from 'react';
import { calculatePrice } from '../utils/priceCalculator';
import { calculatePointsEarned, calculateRedemptionValue } from '../utils/loyaltyEngine';
import { useSilverRate } from './SilverRateContext';

const CartContext = createContext(null);

export const useCart = () => {
    const context = useContext(CartContext);
    if (!context) throw new Error('useCart must be used within CartProvider');
    return context;
};

export const CartProvider = ({ children }) => {
    const [items, setItems] = useState([]);
    const [isOpen, setIsOpen] = useState(false);
    const [loyaltyPointsToRedeem, setLoyaltyPointsToRedeem] = useState(0);
    const { ratePerGram } = useSilverRate();

    const addItem = useCallback((product, selectedVariation = null) => {
        setItems(prev => {
            const key = `${product._id}-${selectedVariation || 'default'}`;
            const existing = prev.find(item => item.key === key);
            if (existing) {
                return prev.map(item =>
                    item.key === key ? { ...item, quantity: item.quantity + 1 } : item
                );
            }
            return [...prev, {
                key,
                product,
                selectedVariation,
                quantity: 1,
            }];
        });
        setIsOpen(true);
    }, []);

    const removeItem = useCallback((key) => {
        setItems(prev => prev.filter(item => item.key !== key));
    }, []);

    const updateQuantity = useCallback((key, quantity) => {
        if (quantity <= 0) {
            setItems(prev => prev.filter(item => item.key !== key));
            return;
        }
        setItems(prev => prev.map(item =>
            item.key === key ? { ...item, quantity } : item
        ));
    }, []);

    const clearCart = useCallback(() => {
        setItems([]);
        setLoyaltyPointsToRedeem(0);
    }, []);

    const cartSummary = useMemo(() => {
        let subtotal = 0;
        let totalGst = 0;
        let totalMaking = 0;

        const itemsWithPricing = items.map(item => {
            const { product, quantity } = item;
            let pricing;

            if (product.pricingType === 'fixed') {
                const gst = product.fixedPrice * 0.03;
                pricing = {
                    basePrice: product.fixedPrice,
                    making: 0,
                    gst,
                    total: product.fixedPrice + gst,
                };
            } else {
                pricing = calculatePrice(
                    product.weightGrams,
                    product.makingCharge,
                    product.purity,
                    ratePerGram
                );
            }

            const lineTotal = pricing.total * quantity;
            subtotal += pricing.subtotal * quantity;
            totalGst += pricing.gst * quantity;
            totalMaking += pricing.making * quantity;

            return { ...item, pricing, lineTotal };
        });

        const loyaltyDiscount = calculateRedemptionValue(loyaltyPointsToRedeem);
        const grandTotal = subtotal + totalGst - loyaltyDiscount;
        const pointsEarned = calculatePointsEarned(grandTotal);

        return {
            items: itemsWithPricing,
            itemCount: items.reduce((sum, item) => sum + item.quantity, 0),
            subtotal,
            totalGst,
            totalMaking,
            loyaltyDiscount,
            grandTotal: Math.max(0, grandTotal),
            pointsEarned,
        };
    }, [items, ratePerGram, loyaltyPointsToRedeem]);

    return (
        <CartContext.Provider value={{
            items,
            isOpen,
            setIsOpen,
            addItem,
            removeItem,
            updateQuantity,
            clearCart,
            loyaltyPointsToRedeem,
            setLoyaltyPointsToRedeem,
            ...cartSummary,
        }}>
            {children}
        </CartContext.Provider>
    );
};

export default CartContext;
