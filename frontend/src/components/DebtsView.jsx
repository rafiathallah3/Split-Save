import React, { useEffect, useState } from 'react';
import { Trash2, CheckCircle2, RotateCcw } from 'lucide-react';
import { api, formatRp } from '../api.js';

export default function DebtsView({ users }) {
  const [debts, setDebts] = useState([]);
  const [totalUnpaid, setTotalUnpaid] = useState(0);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [personFilter, setPersonFilter] = useState('');

  const loadDebts = async () => {
    const data = await api.getDebts(statusFilter, personFilter);
    setDebts(data.debts);
    setTotalUnpaid(data.totalUnpaid);
  };

  useEffect(() => {
    loadDebts();
  }, [statusFilter, personFilter]);

  const toggleStatus = async (debt) => {
    const nextStatus = debt.status === 'UNPAID' ? 'PAID' : 'UNPAID';
    await api.updateDebtStatus(debt.id, nextStatus);
    loadDebts();
  };

  const handleDelete = async (id) => {
    await api.deleteDebt(id);
    loadDebts();
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Debts</h1>
          <p className="page-subtitle">Track, filter, and settle shared bill debts</p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
          <div className="filter-pills">
            {['ALL', 'UNPAID', 'PAID'].map((st) => (
              <button
                key={st}
                className={`pill ${statusFilter === st ? 'active' : ''}`}
                onClick={() => setStatusFilter(st)}
              >
                {st === 'ALL' ? 'All' : st === 'UNPAID' ? 'Unpaid' : 'Paid'}
              </button>
            ))}
          </div>

          <select
            className="select"
            style={{ width: 170 }}
            value={personFilter}
            onChange={(e) => setPersonFilter(e.target.value)}
            aria-label="Filter by member"
          >
            <option value="">All Members</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>{u.name}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Debtor</th>
                <th>Owes To</th>
                <th>Amount</th>
                <th>Bill</th>
                <th>Status</th>
                <th>Row Actions</th>
              </tr>
            </thead>
            <tbody>
              {debts.map((d) => (
                <tr key={d.id}>
                  <td><strong>D{d.id}</strong></td>
                  <td><strong>{d.debtor_name}</strong></td>
                  <td>{d.creditor_name}</td>
                  <td><strong>{formatRp(d.amount)}</strong></td>
                  <td style={{ color: 'var(--text-secondary)' }}>B{d.bill_id} &middot; {d.bill_title}</td>
                  <td>
                    <span className={`badge ${d.status === 'PAID' ? 'badge-paid' : 'badge-unpaid'}`}>
                      {d.status}
                    </span>
                  </td>
                  <td>
                    <div className="actions-cell">
                      <button className="btn btn-outline btn-sm" onClick={() => toggleStatus(d)}>
                        {d.status === 'UNPAID' ? (
                          <>
                            <CheckCircle2 size={14} /> Mark Paid
                          </>
                        ) : (
                          <>
                            <RotateCcw size={14} /> Mark Unpaid
                          </>
                        )}
                      </button>
                      <button className="btn btn-danger-outline btn-sm" onClick={() => handleDelete(d.id)}>
                        <Trash2 size={14} /> Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {debts.length === 0 && (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 28 }}>
                    No debts matching this filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="summary-banner-unpaid">
          TOTAL UNPAID: {formatRp(totalUnpaid)}
        </div>
      </div>
    </div>
  );
}
