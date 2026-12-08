import React, { useEffect, useState } from 'react';
import { QrCode, Upload, RotateCcw, Save } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import api from '../../api/axios';

const QRSettings = () => {
  const [qrImage, setQrImage] = useState(null);
  const [upiId, setUpiId] = useState('nexuserp@upi');
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const fetchSettings = async () => {
    try {
      setLoading(true);
      const res = await api.get('/settings/qr');
      setQrImage(res.data.qr_image || null);
      setUpiId(res.data.upi_id || 'nexuserp@upi');
    } catch {
      setError('Failed to load store QR settings.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    setError('');
    setMessage('');
    if (!file) {
      setSelectedFile(null);
      setPreviewUrl(null);
      return;
    }
    if (!['image/png', 'image/jpeg', 'image/jpg', 'image/webp'].includes(file.type)) {
      setError('Please select a PNG, JPG, or WebP image.');
      return;
    }
    if (file.size > 512 * 1024) {
      setError('QR image must be under 500 KB.');
      return;
    }
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      setSaving(true);
      const formData = new FormData();
      if (selectedFile) formData.append('file', selectedFile);
      formData.append('upi_id', upiId.trim() || 'nexuserp@upi');

      const res = await api.put('/settings/qr', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setQrImage(res.data.qr_image || null);
      setUpiId(res.data.upi_id || 'nexuserp@upi');
      setSelectedFile(null);
      setPreviewUrl(null);
      setMessage('Store QR settings saved. POS cashiers will see the updated QR immediately.');
    } catch (err) {
      setError(err?.response?.data?.detail || 'Failed to update store QR.');
    } finally {
      setSaving(false);
    }
  };

  const handleResetImage = async () => {
    setError('');
    setMessage('');
    try {
      setSaving(true);
      await api.delete('/settings/qr');
      setQrImage(null);
      setSelectedFile(null);
      setPreviewUrl(null);
      setMessage('Custom QR image removed. POS will use dynamic UPI QR.');
    } catch (err) {
      setError(err?.response?.data?.detail || 'Failed to reset QR image.');
    } finally {
      setSaving(false);
    }
  };

  const activePreview = previewUrl || qrImage;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', maxWidth: '760px' }}>
      <div>
        <h2 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <QrCode size={22} /> Store UPI QR Settings (Admin Only)
        </h2>
        <p style={{ margin: '0.35rem 0 0', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
          Upload your store&apos;s payment QR image (GPay, PhonePe, Paytm) or configure the fallback dynamic UPI ID.
        </p>
      </div>

      {message && <div className="alert alert-success">{message}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      <div className="card" style={{ background: 'var(--card-bg)', border: '1px solid var(--border-color)', borderRadius: '8px', padding: '1.25rem' }}>
        {loading ? (
          <div>Loading QR configuration...</div>
        ) : (
          <form onSubmit={handleSave} style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '1.5rem', alignItems: 'start' }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem' }}>
              <div style={{ background: '#ffffff', padding: '12px', borderRadius: '8px', border: '1px solid #e5e7eb' }}>
                {activePreview ? (
                  <img src={activePreview} alt="Store Payment QR" style={{ width: '160px', height: '160px', objectFit: 'contain', display: 'block' }} />
                ) : (
                  <QRCodeSVG value={`upi://pay?pa=${encodeURIComponent(upiId)}&pn=NexusERP&cu=INR`} size={160} level="M" />
                )}
              </div>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                {activePreview ? 'Custom Uploaded QR' : 'Dynamic UPI Fallback'}
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                  Upload New QR Image (PNG / JPG / WebP, max 500 KB)
                </label>
                <label className="btn btn-secondary" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer' }}>
                  <Upload size={15} /> {selectedFile ? selectedFile.name : 'Choose QR Image'}
                  <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleFileChange} style={{ display: 'none' }} />
                </label>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                  Fallback Merchant UPI ID
                </label>
                <input
                  type="text"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="merchant@upi"
                  style={{ maxWidth: '300px' }}
                />
              </div>

              <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', marginTop: '0.25rem' }}>
                <button type="submit" className="btn btn-primary" disabled={saving} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Save size={15} /> {saving ? 'Saving...' : 'Save Store QR'}
                </button>
                {qrImage && (
                  <button type="button" className="btn btn-secondary" onClick={handleResetImage} disabled={saving} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                    <RotateCcw size={15} /> Reset to Dynamic QR
                  </button>
                )}
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default QRSettings;
