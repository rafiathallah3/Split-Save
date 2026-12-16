import React, { useEffect, useState } from 'react';
import { Plus, Search, Upload, Sparkles, Pencil, Trash2, X } from 'lucide-react';
import { api, formatRp } from '../api.js';
import { config } from '../config.js';

export default function BillsView({ users, activeUserId, autoOpenModal, onModalHandled }) {
  const [bills, setBills] = useState([]);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingBill, setEditingBill] = useState(null);

  // Modal form state
  const [receiptFile, setReceiptFile] = useState(null);
  const [ocrStatus, setOcrStatus] = useState('');
  const [title, setTitle] = useState('');
  const [total, setTotal] = useState('');
  const [paidBy, setPaidBy] = useState(activeUserId || 1);
  const [billDate, setBillDate] = useState(new Date().toISOString().slice(0, 10));
  const [participants, setParticipants] = useState([]);

  const loadBills = async (q = search) => {
    const data = await api.getBills(q);
    setBills(data);
  };

  useEffect(() => {
    loadBills();
  }, []);

  useEffect(() => {
    if (autoOpenModal) {
      openCreateModal();
      onModalHandled?.();
    }
  }, [autoOpenModal]);

  const openCreateModal = () => {
    setEditingBill(null);
    setReceiptFile(null);
    setOcrStatus('');
    setTitle('');
    setTotal('');
    setPaidBy(activeUserId || users[0]?.id || 1);
    setBillDate(new Date().toISOString().slice(0, 10));
    setParticipants(users.map((u) => u.id));
    setShowModal(true);
  };

  const openEditModal = (bill) => {
    setEditingBill(bill);
    setReceiptFile(null);
    setOcrStatus('');
    setTitle(bill.title);
    setTotal(String(bill.total));
    setPaidBy(bill.paid_by);
    setBillDate(bill.bill_date);
    setParticipants(bill.participant_ids?.length ? bill.participant_ids : users.map((u) => u.id));
    setShowModal(true);
  };

  const handleScanOcr = async () => {
    setOcrStatus(`Scanning receipt via HTTP POST ${config.apiBaseUrl}/bills/ocr...`);
    try {
      const res = await api.scanReceiptOcr(receiptFile);
      setTitle(res.merchant);
      setTotal(String(res.total));
      setOcrStatus(`OCR extracted "${res.merchant}" (${formatRp(res.total)}) — ${Math.round(res.confidence * 100)}% confidence`);
    } catch (err) {
      setOcrStatus(`OCR error: ${err.message}`);
    }
  };

  const toggleParticipant = (uid) => {
    setParticipants((prev) =>
      prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid]
    );
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!title.trim() || !total || participants.length === 0) return;
    const payload = {
      title: title.trim(),
      total: Number(total),
      paid_by: Number(paidBy),
      bill_date: billDate,
      participant_ids: participants,
    };
    if (editingBill) {
      await api.updateBill(editingBill.id, payload);
    } else {
      await api.createBill(payload);
    }
    setShowModal(false);
    loadBills();
  };

  const handleDelete = async (id) => {
    await api.deleteBill(id);
    loadBills();
  };

  const perPersonShare =
    participants.length > 0 && Number(total) > 0
      ? Math.round(Number(total) / participants.length)
      : 0;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Bills</h1>
          <p className="page-subtitle">Scan receipts with OCR, split bills, and auto-recalculate debts</p>
        </div>

        <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          <form
            className="search-bar"
            onSubmit={(e) => {
              e.preventDefault();
              loadBills(search);
            }}
          >
            <input
              className="input"
              placeholder="Search bills or payer..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <button type="submit" className="btn btn-outline">
              <Search size={15} /> Go
            </button>
          </form>

          <button className="btn btn-primary" onClick={openCreateModal}>
            <Plus size={16} /> New Bill (Scan OCR)
          </button>
        </div>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Title</th>
                <th>Date</th>
                <th>Total</th>
                <th>Paid By</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {bills.map((b) => (
                <tr key={b.id}>
                  <td><strong>B{b.id}</strong></td>
                  <td><strong>{b.title}</strong></td>
                  <td style={{ color: 'var(--text-muted)' }}>{b.bill_date}</td>
                  <td><strong>{formatRp(b.total)}</strong></td>
                  <td><span className="badge badge-neutral">{b.paid_by_name}</span></td>
                  <td>
                    <div className="actions-cell">
                      <button className="btn btn-outline btn-sm" onClick={() => openEditModal(b)}>
                        <Pencil size={13} /> Edit
                      </button>
                      <button className="btn btn-danger-outline btn-sm" onClick={() => handleDelete(b.id)}>
                        <Trash2 size={13} /> Del
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {bills.length === 0 && (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 28 }}>
                    No bills found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="modal-backdrop">
          <div className="modal">
            <div className="modal-header">
              <div>
                <h3 style={{ fontSize: 17, fontWeight: 700 }}>
                  {editingBill ? `Edit Bill #B${editingBill.id}` : 'New Bill — OCR Scan & Split'}
                </h3>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                  1. Upload Receipt &rarr; 2. Review OCR &rarr; 3. Split Bill
                </div>
              </div>
              <button className="btn btn-outline btn-sm" onClick={() => setShowModal(false)}>
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSave}>
              <div className="modal-body">
                <div className="two-col" style={{ marginBottom: 0 }}>
                  <div>
                    <div className="ocr-dropzone">
                      <Upload size={26} color="var(--color-primary)" />
                      <div style={{ fontSize: 13, fontWeight: 600 }}>
                        {receiptFile ? receiptFile.name : 'Upload Receipt Image'}
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                        JPG, PNG receipt photo
                      </div>
                      <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
                        <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
                          Choose File
                          <input
                            type="file"
                            accept="image/*"
                            style={{ display: 'none' }}
                            onChange={(e) => setReceiptFile(e.target.files?.[0] || null)}
                          />
                        </label>
                        <button type="button" className="btn btn-primary btn-sm" onClick={handleScanOcr}>
                          <Sparkles size={14} /> Scan OCR
                        </button>
                      </div>
                    </div>
                    {ocrStatus && (
                      <div style={{ marginTop: 10, fontSize: 12, color: 'var(--color-primary)', fontWeight: 500 }}>
                        {ocrStatus}
                      </div>
                    )}
                  </div>

                  <div>
                    <div className="form-group">
                      <label className="form-label">Merchant / Bill Title</label>
                      <input
                        className="input"
                        placeholder="e.g. Ayam Goreng Sempurna"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        required
                      />
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                      <div className="form-group">
                        <label className="form-label">Total (Rp)</label>
                        <input
                          className="input"
                          type="number"
                          min="1"
                          placeholder="150000"
                          value={total}
                          onChange={(e) => setTotal(e.target.value)}
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Paid By</label>
                        <select
                          className="select"
                          value={paidBy}
                          onChange={(e) => setPaidBy(Number(e.target.value))}
                        >
                          {users.map((u) => (
                            <option key={u.id} value={u.id}>{u.name}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="form-group">
                      <label className="form-label">Split Among</label>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                        {users.map((u) => {
                          const checked = participants.includes(u.id);
                          return (
                            <label key={u.id} className={`checkbox-pill ${checked ? 'checked' : ''}`}>
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleParticipant(u.id)}
                              />
                              {u.name}
                            </label>
                          );
                        })}
                      </div>
                    </div>

                    <div className="split-banner">
                      Each pays: {formatRp(perPersonShare)} (auto-calculated across {participants.length} member{participants.length === 1 ? '' : 's'})
                    </div>
                  </div>
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingBill ? 'Update & Recalculate Debts' : 'Confirm & Create Debts'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
