/**
 * Razorpay Service
 * Handles creating Razorpay orders and opening the checkout modal.
 */

const API_BASE = 'http://localhost:5000/api';

/**
 * Creates a Razorpay order on the backend.
 * @param {number} amount — Amount in INR
 * @returns {Promise<{ orderId, amount, currency, key_id }>}
 */
export const createRazorpayOrder = async (amount) => {
    const res = await fetch(`${API_BASE}/payment/create-order`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to create payment order');
    return data;
};

/**
 * Verifies a Razorpay payment on the backend.
 * @param {{ razorpay_order_id, razorpay_payment_id, razorpay_signature }} paymentData
 * @returns {Promise<{ verified, razorpay_order_id, razorpay_payment_id, razorpay_signature }>}
 */
export const verifyRazorpayPayment = async (paymentData) => {
    const res = await fetch(`${API_BASE}/payment/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(paymentData),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Payment verification failed');
    return data;
};

/**
 * Opens the Razorpay checkout modal.
 * @param {Object} options
 * @param {string} options.key_id — Razorpay key ID
 * @param {string} options.orderId — Razorpay order ID
 * @param {number} options.amount — Amount in paise
 * @param {string} options.currency — Currency code
 * @param {string} options.name — Business name
 * @param {string} options.description — Payment description
 * @param {string} options.customerName — Customer name
 * @param {string} options.customerEmail — Customer email
 * @param {string} options.customerPhone — Customer phone
 * @returns {Promise<{ razorpay_order_id, razorpay_payment_id, razorpay_signature }>}
 */
export const openRazorpayCheckout = ({ key_id, orderId, amount, currency, name, description, customerName, customerEmail, customerPhone }) => {
    return new Promise((resolve, reject) => {
        const options = {
            key: key_id,
            amount,
            currency,
            name: name || 'Radha Velli Mahaal',
            description: description || 'Silver Jewellery Purchase',
            order_id: orderId,
            prefill: {
                name: customerName || '',
                email: customerEmail || '',
                contact: customerPhone || '',
            },
            theme: {
                color: '#072654',
            },
            handler: function (response) {
                resolve({
                    razorpay_order_id: response.razorpay_order_id,
                    razorpay_payment_id: response.razorpay_payment_id,
                    razorpay_signature: response.razorpay_signature,
                });
            },
            modal: {
                ondismiss: function () {
                    reject(new Error('Payment was cancelled'));
                },
            },
        };

        const rzp = new window.Razorpay(options);
        rzp.on('payment.failed', function (response) {
            reject(new Error(response.error?.description || 'Payment failed'));
        });
        rzp.open();
    });
};
