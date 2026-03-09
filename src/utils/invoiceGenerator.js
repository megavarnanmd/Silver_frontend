/**
 * Invoice PDF Generator
 * Generates a printable/downloadable invoice in a new window using window.print()
 * Works for both admin (from order data) and customer (after placing order) flows.
 */

const STORE_DEFAULTS = {
  name: 'Radha Velli Mahaal',
  tagline: "Perundurai's Finest Silver Jewellery",
  address: '132, Kunnathur Nall Road, Perundurai, Tamil Nadu – 638052',
  phone: '+91 98657 23388',
  email: 'info@radhavellimahaal.com',
  gstNumber: '33AABCR1234F1ZG',
  returnPolicy: 'Exchange within 7 days of purchase with original invoice. No cash refunds.',
};

/**
 * Fetches store settings from backend, falls back to defaults.
 */
const getStoreInfo = async () => {
  try {
    const token = localStorage.getItem('token');
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    const res = await fetch('http://localhost:5000/api/store-settings', { headers });
    if (res.ok) return await res.json();
  } catch { /* fallback */ }
  return STORE_DEFAULTS;
};

/**
 * Format a number as INR currency string.
 */
const fmt = (n) => `₹${Number(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/**
 * Format a date string as "DD MMM YYYY".
 */
const fmtDate = (d) => {
  const date = new Date(d);
  return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

/**
 * Generate an invoice PDF for a given order.
 * Opens a new browser window with styled HTML, triggers print dialog.
 *
 * @param {Object} order — the order object from the API
 * @param {Object} [storeInfo] — optional store info override
 */
export const generateInvoice = async (order, storeInfo = null) => {
  const store = storeInfo || await getStoreInfo();

  const itemRows = order.items.map((item, i) => `
    <tr>
      <td style="text-align:center">${i + 1}</td>
      <td>
        <strong>${item.name}</strong>
        ${item.variation ? `<br><span style="color:#777;font-size:11px">${item.variation}</span>` : ''}
        <br><span style="color:#999;font-size:11px;font-family:monospace">${item.sku}</span>
      </td>
      <td style="text-align:center;font-family:monospace">${item.weightGrams}g</td>
      <td style="text-align:center;font-family:monospace">${item.purity}%</td>
      <td style="text-align:center;font-family:monospace">${fmt(item.silverRateAtOrder)}/g</td>
      <td style="text-align:center">${item.quantity}</td>
      <td style="text-align:right;font-family:monospace">${fmt(item.unitPrice)}</td>
      <td style="text-align:right;font-family:monospace">${fmt(item.gst)}</td>
      <td style="text-align:right;font-family:monospace;font-weight:600">${fmt(item.total)}</td>
    </tr>
  `).join('');

  const html = `<!DOCTYPE html>
<html>
<head>
  <title>Invoice — ${order.orderId}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; color: #1a1f2e; padding: 40px; background: #fff; }
    .invoice { max-width: 800px; margin: 0 auto; }
    
    /* Header */
    .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 30px; padding-bottom: 20px; border-bottom: 3px solid #1a1f2e; }
    .store-name { font-size: 24px; font-weight: 700; letter-spacing: 1px; }
    .store-tagline { font-size: 11px; color: #666; margin-top: 4px; }
    .store-contact { font-size: 11px; color: #555; margin-top: 8px; line-height: 1.6; }
    .invoice-title { text-align: right; }
    .invoice-title h2 { font-size: 28px; font-weight: 700; color: #1a1f2e; letter-spacing: 2px; }
    .invoice-title .order-id { font-family: monospace; font-size: 13px; color: #555; margin-top: 4px; }
    .invoice-title .date { font-size: 12px; color: #555; margin-top: 4px; }
    
    /* Customer + Tax Info */
    .info-grid { display: flex; justify-content: space-between; margin-bottom: 24px; }
    .info-box { flex: 1; }
    .info-box h4 { font-size: 10px; text-transform: uppercase; letter-spacing: 1.5px; color: #999; margin-bottom: 8px; }
    .info-box p { font-size: 13px; line-height: 1.6; }
    
    /* Table */
    table { width: 100%; border-collapse: collapse; margin-bottom: 24px; font-size: 12px; }
    thead th { background: #1a1f2e; color: #fff; padding: 10px 8px; font-size: 10px; text-transform: uppercase; letter-spacing: 1px; font-weight: 600; }
    tbody td { padding: 10px 8px; border-bottom: 1px solid #e8e8e8; }
    tbody tr:nth-child(even) { background: #fafafa; }
    
    /* Totals */
    .totals { display: flex; justify-content: flex-end; margin-bottom: 30px; }
    .totals-table { width: 300px; }
    .totals-row { display: flex; justify-content: space-between; padding: 6px 0; font-size: 13px; }
    .totals-row.discount { color: #16a34a; }
    .totals-row.grand { font-size: 16px; font-weight: 700; border-top: 2px solid #1a1f2e; padding-top: 10px; margin-top: 6px; }
    
    /* Footer */
    .footer { border-top: 1px solid #ddd; padding-top: 20px; font-size: 11px; color: #777; text-align: center; }
    .gst-line { font-family: monospace; font-size: 12px; color: #333; margin-bottom: 8px; }
    .return-policy { font-style: italic; margin-top: 12px; }
    .thank-you { font-size: 14px; font-weight: 600; color: #1a1f2e; margin-top: 16px; }
    
    /* Print styles */
    @media print {
      body { padding: 20px; }
      .no-print { display: none; }
    }
  </style>
</head>
<body>
  <div class="invoice">
    <!-- Header -->
    <div class="header">
      <div>
        <div class="store-name">${store.name || STORE_DEFAULTS.name}</div>
        <div class="store-tagline">${store.tagline || STORE_DEFAULTS.tagline}</div>
        <div class="store-contact">
          ${store.address || STORE_DEFAULTS.address}<br>
          ${store.phone || STORE_DEFAULTS.phone} · ${store.email || STORE_DEFAULTS.email}
        </div>
      </div>
      <div class="invoice-title">
        <h2>INVOICE</h2>
        <div class="order-id">${order.orderId}</div>
        <div class="date">${fmtDate(order.createdAt)}</div>
      </div>
    </div>
    
    <!-- Customer + Silver Rate info -->
    <div class="info-grid">
      <div class="info-box">
        <h4>Bill To</h4>
        <p>
          <strong>${order.customerName}</strong><br>
          ${order.customerPhone ? order.customerPhone + '<br>' : ''}
          ${order.customerEmail ? order.customerEmail : ''}
        </p>
      </div>
      <div class="info-box" style="text-align:right">
        <h4>Silver Rate at Order</h4>
        <p style="font-family:monospace;font-size:16px;font-weight:700">${fmt(order.silverRateAtOrder)}/g</p>
        <p style="font-size:11px;color:#777;margin-top:4px">Status: <strong style="text-transform:capitalize">${order.status}</strong></p>
      </div>
    </div>
    
    <!-- Items Table -->
    <table>
      <thead>
        <tr>
          <th style="width:30px">#</th>
          <th style="text-align:left">Product</th>
          <th>Weight</th>
          <th>Purity</th>
          <th>Rate</th>
          <th>Qty</th>
          <th style="text-align:right">Price</th>
          <th style="text-align:right">GST</th>
          <th style="text-align:right">Total</th>
        </tr>
      </thead>
      <tbody>
        ${itemRows}
      </tbody>
    </table>
    
    <!-- Totals -->
    <div class="totals">
      <div class="totals-table">
        <div class="totals-row">
          <span>Subtotal</span>
          <span style="font-family:monospace">${fmt(order.subtotal)}</span>
        </div>
        <div class="totals-row">
          <span>GST (3%)</span>
          <span style="font-family:monospace">${fmt(order.gstTotal)}</span>
        </div>
        ${order.loyaltyDiscount > 0 ? `
        <div class="totals-row discount">
          <span>Loyalty Discount (${order.loyaltyPointsRedeemed} pts)</span>
          <span style="font-family:monospace">-${fmt(order.loyaltyDiscount)}</span>
        </div>` : ''}
        <div class="totals-row grand">
          <span>Grand Total</span>
          <span style="font-family:monospace">${fmt(order.grandTotal)}</span>
        </div>
      </div>
    </div>
    
    <!-- Footer -->
    <div class="footer">
      <div class="gst-line">GSTIN: ${store.gstNumber || STORE_DEFAULTS.gstNumber}</div>
      <p>This is a computer-generated invoice and does not require a signature.</p>
      <p class="return-policy">${store.returnPolicy || STORE_DEFAULTS.returnPolicy}</p>
      <p class="thank-you">Thank you for shopping with ${store.name || STORE_DEFAULTS.name}!</p>
    </div>
    
    <!-- Print Button (hidden in print) -->
    <div class="no-print" style="text-align:center;margin-top:30px">
      <button onclick="window.print()" style="padding:12px 32px;font-size:14px;font-weight:600;background:#1a1f2e;color:#fff;border:none;border-radius:6px;cursor:pointer;letter-spacing:1px">
        PRINT / SAVE AS PDF
      </button>
    </div>
  </div>
</body>
</html>`;

  const printWindow = window.open('', '_blank');
  if (printWindow) {
    printWindow.document.write(html);
    printWindow.document.close();
    // Auto-trigger print after the content loads
    printWindow.onload = () => {
      setTimeout(() => printWindow.print(), 300);
    };
  } else {
    alert('Please allow pop-ups to generate the invoice.');
  }
};
