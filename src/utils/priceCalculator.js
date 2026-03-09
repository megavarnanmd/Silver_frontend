// Price calculator for silver jewellery
// Always factors in: weight × rate × purity + making charges + GST (3%)

export const GST_PERCENT = 3;

export const calculatePrice = (weightGrams, makingChargePercent, purity, ratePerGram) => {
    const basePrice = weightGrams * ratePerGram * (purity / 100);
    const making = basePrice * (makingChargePercent / 100);
    const subtotal = basePrice + making;
    const gst = subtotal * (GST_PERCENT / 100);
    const total = subtotal + gst;

    return {
        basePrice: Math.round(basePrice * 100) / 100,
        making: Math.round(making * 100) / 100,
        subtotal: Math.round(subtotal * 100) / 100,
        gst: Math.round(gst * 100) / 100,
        total: Math.round(total * 100) / 100,
    };
};

export const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
    }).format(amount);
};

export const formatWeight = (grams) => {
    return `${grams}g`;
};
