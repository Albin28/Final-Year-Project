import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Printer, Banknote, CreditCard, QrCode, CheckCircle2 } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import api from '../../api/axios';
import ThermalReceiptModal from '../../components/ThermalReceiptModal';

const emptyItem = { product_id: '', quantity: 1 };

const POS = () => {
  const [products, setProducts] = useState([]);
  const [items, setItems] = useState([{ ...emptyItem }]);
  const [recentBills, setRecentBills] = useState([]);
  const [billIdToExport, setBillIdToExport] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [activeReceipt, setActiveReceipt] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('CASH');
  const [upiId, setUpiId] = useState(import.meta.env.VITE_MERCHANT_UPI_ID || 'nexuserp@upi');
  const [storeQrImage, setStoreQrImage] = useState(null);
  const [paymentReference, setPaymentReference] = useState('');
  const [upiConfirmed, setUpiConfirmed] = useState(false);
  const [quickSearch, setQuickSearch] = useState('');
  const navigate = useNavigate();

  const filteredQuickProducts = useMemo(() => {
    const q = quickSearch.trim().toLowerCase();
    return products.filter(
      (p) => !q || p.name.toLowerCase().includes(q) || (p.category || '').toLowerCase().includes(q)
    );
  }, [products, quickSearch]);

  const cartQtyMap = useMemo(() => {
    const map = new Map();
    items.forEach((it) => {
      if (it.product_id && Number(it.quantity) > 0) {
        map.set(Number(it.product_id), Number(it.quantity));
      }
    });
    return map;
  }, [items]);

  const handleQuickAdd = (product) => {
    setItems((prev) => {
      const existingIdx = prev.findIndex((it) => Number(it.product_id) === product.id);
      if (existingIdx !== -1) {
        return prev.map((it, idx) =>
          idx === existingIdx
            ? { ...it, quantity: Math.min(product.quantity_in_stock, (Number(it.quantity) || 0) + 1) }
            : it
        );
      }
      const emptyIdx = prev.findIndex((it) => !it.product_id);
      if (emptyIdx !== -1) {
        return prev.map((it, idx) => (idx === emptyIdx ? { product_id: String(product.id), quantity: 1 } : it));
      }
      return [...prev, { product_id: String(product.id), quantity: 1 }];
    });
  };

  const productMap = useMemo(() => {
    const map = new Map();
    products.forEach((product) => map.set(product.id, product));
    return map;
  }, [products]);

  const estimatedTotal = useMemo(() => {
    return items.reduce((sum, item) => {
      const product = productMap.get(Number(item.product_id));
      if (!product) return sum;
      const qty = Number(item.quantity) || 0;
      return sum + product.price * qty;
    }, 0);
  }, [items, productMap]);

  const fetchProducts = async () => {
    try {
      const res = await api.get('/products');
      setProducts(res.data);
    } catch (err) {
      setError('Failed to load products.');
      console.error(err);
    }
  };

  const fetchRecentBills = async () => {
    try {
      const res = await api.get('/pos/bills/recent?limit=5');
      setRecentBills(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchStoreQr = async () => {
    try {
      const res = await api.get('/settings/qr');
      if (res.data?.qr_image) setStoreQrImage(res.data.qr_image);
      if (res.data?.upi_id) setUpiId(res.data.upi_id);
    } catch (err) {
      console.error('Failed to load store QR settings', err);
    }
  };

  useEffect(() => {
    fetchProducts();
    fetchRecentBills();
    fetchStoreQr();
  }, []);

  const updateItem = (index, key, value) => {
    const next = [...items];
    next[index] = { ...next[index], [key]: value };
    setItems(next);
  };

  const addRow = () => {
    setItems([...items, { ...emptyItem }]);
  };

  const removeRow = (index) => {
    if (items.length === 1) {
      setItems([{ ...emptyItem }]);
      return;
    }
    setItems(items.filter((_, i) => i !== index));
  };

  const upiUri = useMemo(() => {
    const amount = estimatedTotal > 0 ? estimatedTotal.toFixed(2) : '0.00';
    return `upi://pay?pa=${encodeURIComponent(upiId.trim() || 'nexuserp@upi')}&pn=NexusERP&am=${amount}&cu=INR`;
  }, [upiId, estimatedTotal]);

  const createBill = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');

    const payloadItems = items
      .map((item) => ({ product_id: Number(item.product_id), quantity: Number(item.quantity) }))
      .filter((item) => item.product_id && item.quantity > 0);

    if (payloadItems.length === 0) {
      setError('Add at least one valid bill item.');
      return;
    }

    if (paymentMethod === 'UPI_QR' && !upiConfirmed) {
      setError('Please confirm that the UPI QR payment is completed before creating the bill.');
      return;
    }

    try {
      setSubmitting(true);
      const res = await api.post('/pos/bills', {
        items: payloadItems,
        payment_method: paymentMethod,
        payment_status: 'COMPLETED',
        payment_reference: paymentReference.trim() || null,
      });
      setMessage(`Bill #${res.data.id} created (${res.data.payment_method}). Total: Rs. ${Number(res.data.total_amount).toFixed(2)}`);
      setActiveReceipt(res.data);
      setItems([{ ...emptyItem }]);
      setPaymentReference('');
      setUpiConfirmed(false);
      fetchProducts();
      fetchRecentBills();
    } catch (err) {
      const detail = err?.response?.data?.detail;
      setError(typeof detail === 'string' ? detail : 'Failed to create bill.');
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenReceipt = async (billId) => {
    try {
      const res = await api.get(`/pos/bills/${billId}`);
      setActiveReceipt(res.data);
    } catch (err) {
      setError('Failed to load bill receipt.');
    }
  };

  const downloadExcel = async (billId) => {
    setMessage('');
    setError('');

    if (!billId) {
      setError('Enter a bill ID first.');
      return;
    }

    try {
      const res = await api.get(`/pos/bills/${billId}/excel`, { responseType: 'blob' });
      const blob = new Blob([res.data], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `bill_${billId}.xlsx`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      setMessage(`Bill #${billId} exported.`);
    } catch (err) {
      setError('Could not export bill. Check the bill ID.');
      console.error(err);
    }
  };

  return (
    <div className="page-container" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <div className="action-bar">
        <h1>Point Of Sale</h1>
      </div>

      {message && <div style={{ background: '#E8F7EE', color: '#1E7A3A', border: '1px solid #B9E6C8', padding: '0.75rem 1rem', borderRadius: '6px' }}>{message}</div>}
      {error && <div style={{ background: '#FDECEA', color: '#A12A2A', border: '1px solid #F5B5AD', padding: '0.75rem 1rem', borderRadius: '6px' }}>{error}</div>}

      <div className="card" style={{ background: 'var(--card-bg)', border: '1px solid var(--border-color)', borderRadius: '8px' }}>
        <div style={{ padding: '0.85rem 1rem 0.4rem', fontWeight: 600, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
          <span>Select Products (Tap to Add — {filteredQuickProducts.length} items)</span>
          <input
            type="text"
            value={quickSearch}
            onChange={(e) => setQuickSearch(e.target.value)}
            placeholder="Search product or category..."
            style={{ maxWidth: '240px', padding: '0.35rem 0.6rem', fontSize: '0.85rem' }}
          />
        </div>
        <div className="pos-product-grid">
          {filteredQuickProducts.map((p) => {
            const qtyInCart = cartQtyMap.get(p.id) || 0;
            const outOfStock = p.quantity_in_stock <= 0;
            return (
              <button
                key={p.id}
                type="button"
                disabled={outOfStock}
                onClick={() => handleQuickAdd(p)}
                className={`pos-product-card ${qtyInCart > 0 ? 'in-cart' : ''}`}
              >
                {qtyInCart > 0 && (
                  <span style={{
                    position: 'absolute', top: '4px', right: '4px',
                    background: '#10b981', color: '#ffffff', borderRadius: '999px',
                    fontSize: '0.68rem', fontWeight: 700, padding: '1px 6px',
                  }}>
                    x{qtyInCart}
                  </span>
                )}
                <img src={`/products/${p.id}.png`} alt={p.name} className="pos-product-icon" />
                <span style={{
                  fontWeight: 600, fontSize: '0.76rem', lineHeight: 1.2,
                  display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden',
                }}>
                  {p.name}
                </span>
                <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                  Rs.{Number(p.price).toFixed(0)} · {outOfStock ? 'Out' : `Stk: ${p.quantity_in_stock}`}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="card" style={{ background: 'var(--card-bg)', border: '1px solid var(--border-color)', borderRadius: '8px' }}>
        <div style={{ padding: '1rem 1rem 0.5rem', fontWeight: 600 }}>Current Bill</div>
        <form onSubmit={createBill} style={{ padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {items.filter((it) => it.product_id).length === 0 ? (
            <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem', padding: '0.5rem 0' }}>
              Tap any product above to add it to the bill.
            </div>
          ) : (
            items.map((item, index) => {
              if (!item.product_id) return null;
              const product = productMap.get(Number(item.product_id));
              if (!product) return null;
              const qty = Number(item.quantity) || 1;
              return (
                <div key={product.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap', padding: '0.45rem 0.65rem', border: '1px solid var(--border-color)', borderRadius: '6px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flex: 1, minWidth: '160px' }}>
                    <img src={`/products/${product.id}.png`} alt={product.name} style={{ width: '28px', height: '28px', borderRadius: '4px' }} />
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>{product.name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Rs. {Number(product.price).toFixed(2)} each</div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      style={{ padding: '0.2rem 0.55rem', fontSize: '0.85rem' }}
                      onClick={() => (qty <= 1 ? removeRow(index) : updateItem(index, 'quantity', qty - 1))}
                    >
                      -
                    </button>
                    <span style={{ minWidth: '24px', textAlign: 'center', fontWeight: 600, fontSize: '0.88rem' }}>{qty}</span>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      style={{ padding: '0.2rem 0.55rem', fontSize: '0.85rem' }}
                      onClick={() => updateItem(index, 'quantity', Math.min(product.quantity_in_stock, qty + 1))}
                    >
                      +
                    </button>
                    <span style={{ minWidth: '72px', textAlign: 'right', fontWeight: 600, fontSize: '0.85rem' }}>
                      Rs. {(product.price * qty).toFixed(2)}
                    </span>
                    <button type="button" className="btn btn-secondary" style={{ padding: '0.2rem 0.5rem', fontSize: '0.75rem' }} onClick={() => removeRow(index)}>
                      Remove
                    </button>
                  </div>
                </div>
              );
            })
          )}

          {/* Payment Mode Tabs */}
          <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '0.85rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
              <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-muted)', marginRight: '0.25rem' }}>Payment Mode:</span>
              {[
                { id: 'CASH', label: 'Cash', Icon: Banknote },
                { id: 'CARD', label: 'Card', Icon: CreditCard },
                { id: 'UPI_QR', label: 'UPI QR', Icon: QrCode },
              ].map(({ id, label, Icon }) => {
                const active = paymentMethod === id;
                return (
                  <button
                    key={id}
                    type="button"
                    className={active ? 'btn btn-primary' : 'btn btn-secondary'}
                    style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', padding: '0.4rem 0.75rem', fontSize: '0.85rem' }}
                    onClick={() => {
                      setPaymentMethod(id);
                      if (id !== 'UPI_QR') setUpiConfirmed(false);
                    }}
                  >
                    <Icon size={15} /> {label}
                  </button>
                );
              })}
            </div>

            {paymentMethod === 'CARD' && (
              <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap', padding: '0.65rem 0.85rem', background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-color)', borderRadius: '6px' }}>
                <input
                  type="text"
                  value={paymentReference}
                  onChange={(e) => setPaymentReference(e.target.value)}
                  placeholder="Card Last 4 Digits / Auth Ref (optional)"
                  style={{ maxWidth: '280px' }}
                />
              </div>
            )}

            {paymentMethod === 'UPI_QR' && (
              <div style={{ display: 'flex', gap: '1.25rem', alignItems: 'center', flexWrap: 'wrap', padding: '0.85rem', background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-color)', borderRadius: '8px' }}>
                <div style={{ background: '#ffffff', padding: '10px', borderRadius: '8px', display: 'inline-flex' }}>
                  {storeQrImage ? (
                    <img src={storeQrImage} alt="Store UPI QR" style={{ width: '136px', height: '136px', objectFit: 'contain', display: 'block' }} />
                  ) : (
                    <QRCodeSVG value={upiUri} size={136} level="M" />
                  )}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', flex: 1, minWidth: '220px' }}>
                  <div style={{ fontWeight: 600, fontSize: '0.95rem' }}>
                    Scan to Pay: Rs. {estimatedTotal.toFixed(2)}
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    {storeQrImage ? 'Store QR (Managed by Admin)' : `Merchant UPI ID: ${upiId}`}
                  </div>
                  <input
                    type="text"
                    value={paymentReference}
                    onChange={(e) => setPaymentReference(e.target.value)}
                    placeholder="UTR / UPI Transaction ID (optional)"
                    style={{ maxWidth: '280px', fontSize: '0.85rem' }}
                  />
                  <div>
                    <button
                      type="button"
                      className={upiConfirmed ? 'btn btn-primary' : 'btn btn-secondary'}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem', borderColor: upiConfirmed ? '#10b981' : undefined, background: upiConfirmed ? '#059669' : undefined }}
                      onClick={() => setUpiConfirmed((prev) => !prev)}
                    >
                      <CheckCircle2 size={15} />
                      {upiConfirmed ? 'Payment Marked Completed' : 'Mark UPI Payment Completed'}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ fontWeight: 600 }}>Estimated Total: Rs. {estimatedTotal.toFixed(2)}</div>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button type="button" className="btn btn-secondary" onClick={() => setItems([{ ...emptyItem }])}>Clear</button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={submitting || (paymentMethod === 'UPI_QR' && !upiConfirmed)}
              >
                {submitting ? 'Creating...' : 'Create Bill'}
              </button>
            </div>
          </div>
        </form>
      </div>

      <div className="card" style={{ background: 'var(--card-bg)', border: '1px solid var(--border-color)', borderRadius: '8px' }}>
        <div style={{ padding: '1rem', fontWeight: 600, borderBottom: '1px solid var(--border-color)' }}>Export Bill to Excel (by ID)</div>
        <div style={{ padding: '1rem', display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          <input
            type="number"
            min="1"
            value={billIdToExport}
            onChange={(e) => setBillIdToExport(e.target.value)}
            placeholder="Enter Bill ID"
            style={{ maxWidth: '220px' }}
          />
          <button type="button" className="btn btn-primary" onClick={() => downloadExcel(billIdToExport)}>Download Excel</button>
        </div>
      </div>

      <div className="table-container" style={{ background: 'var(--card-bg)' }}>
        <div style={{ padding: '1rem', fontWeight: 600 }}>Recent Bills</div>
        <table>
          <thead>
            <tr>
              <th>Bill ID</th>
              <th>Date</th>
              <th>Payment</th>
              <th>Total</th>
              <th style={{ width: '120px', textAlign: 'right' }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {recentBills.map((bill) => (
              <tr key={bill.id}>
                <td>#{bill.id}</td>
                <td>{new Date(bill.created_at).toLocaleString()}</td>
                <td>
                  <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>
                    {bill.payment_method || 'CASH'}
                  </span>
                </td>
                <td>Rs.{Number(bill.total_amount).toFixed(2)}</td>
                <td style={{ textAlign: 'right', display: 'flex', gap: '0.4rem', justifyContent: 'flex-end', flexWrap: 'nowrap' }}>
                  <button
                    className="btn btn-primary"
                    style={{ display: 'flex', alignItems: 'center', gap: '0.2rem', padding: '0.3rem 0.6rem', fontSize: '11px', whiteSpace: 'nowrap' }}
                    onClick={() => handleOpenReceipt(bill.id)}
                  >
                    <Printer size={12} /> Thermal Slip
                  </button>
                  <button
                    className="btn btn-secondary"
                    style={{ padding: '0.3rem 0.6rem', fontSize: '11px', whiteSpace: 'nowrap' }}
                    onClick={() => navigate(`/invoice/${bill.id}`)}
                  >
                    Invoice
                  </button>
                  <button
                    className="btn btn-secondary"
                    style={{ padding: '0.3rem 0.6rem', fontSize: '11px', whiteSpace: 'nowrap' }}
                    onClick={() => downloadExcel(bill.id)}
                  >
                    Excel
                  </button>
                </td>
              </tr>
            ))}
            {recentBills.length === 0 && (
              <tr>
                <td colSpan="5" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem' }}>
                  No bills yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {activeReceipt && (
        <ThermalReceiptModal
          bill={activeReceipt}
          onClose={() => setActiveReceipt(null)}
        />
      )}
    </div>
  );
};

export default POS;
