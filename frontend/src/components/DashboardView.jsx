import React, { useEffect, useState } from 'react';
import { Plus, ArrowRight, CheckCircle2 } from 'lucide-react';
import { api, formatRp } from '../api.js';

export default function DashboardView({ activeUserId, onNavigate, onQuickNewBill }) {
  const [data, setData] = useState(null);

  const load = async () => {
    const res = await api.getDashboard(activeUserId);
    setData(res);
  };

  useEffect(() => {
    load();
  }, [activeUserId]);

  const handlePayDebt = async (debtId) => {
    await api.updateDebtStatus(debtId, 'PAID');
    load();
  };

  if (!data) return <div className="card">Loading dashboard...</div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Overview of your debts, savings progress, and recent bills</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn btn-primary" onClick={onQuickNewBill}>
            <Plus size={16} /> New Bill
          </button>
          <button className="btn btn-outline" onClick={() => onNavigate('goals')}>
            <Plus size={16} /> Deposit
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="kpi-grid">
        <div className="kpi-card owed">
          <div className="kpi-label">You Are Owed</div>
          <div className="kpi-value">{formatRp(data.summary.youAreOwed)}</div>
        </div>
        <div className="kpi-card owe">
          <div className="kpi-label">You Owe</div>
          <div className="kpi-value">{formatRp(data.summary.youOwe)}</div>
        </div>
        <div className="kpi-card saved">
          <div className="kpi-label">Total Saved</div>
          <div className="kpi-value">{formatRp(data.summary.totalSaved)}</div>
        </div>
      </div>

      {/* Unpaid Debts + Savings Progress */}
      <div className="two-col">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Unpaid Debts</h2>
            <button className="btn btn-outline btn-sm" onClick={() => onNavigate('debts')}>
              View all <ArrowRight size={14} />
            </button>
          </div>
          {data.unpaidDebts.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>All debts are settled!</p>
          ) : (
            data.unpaidDebts.map((d) => (
              <div key={d.id} className="list-row">
                <div>
                  <strong>{d.debtor_name}</strong> &rarr; <strong>{d.creditor_name}</strong>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{d.bill_title}</div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <strong>{formatRp(d.amount)}</strong>
                  <button className="btn btn-outline btn-sm" onClick={() => handlePayDebt(d.id)}>
                    <CheckCircle2 size={14} /> Pay
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Savings Progress</h2>
            <button className="btn btn-outline btn-sm" onClick={() => onNavigate('goals')}>
              View all <ArrowRight size={14} />
            </button>
          </div>
          {data.goals.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>No savings goals yet.</p>
          ) : (
            data.goals.map((g, idx) => (
              <div key={g.id} style={{ marginBottom: 18 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 14 }}>
                  <strong>{g.title}</strong>
                  <span style={{ fontWeight: 700, color: idx % 2 === 0 ? 'var(--color-primary)' : 'var(--color-secondary)' }}>
                    {g.progress}%
                  </span>
                </div>
                <div className="progress-track">
                  <div
                    className={`progress-fill ${idx % 2 === 1 ? 'green' : ''}`}
                    style={{ width: `${g.progress}%` }}
                  />
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
                  {formatRp(g.saved_amount)} of {formatRp(g.target_amount)}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Recent Bills */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Recent Bills</h2>
          <button className="btn btn-outline btn-sm" onClick={() => onNavigate('bills')}>
            Manage bills <ArrowRight size={14} />
          </button>
        </div>
        {data.recentBills.map((b) => (
          <div key={b.id} className="list-row">
            <div>
              <strong>{b.title}</strong>
              <span style={{ marginLeft: 12, fontSize: 13, color: 'var(--text-muted)' }}>{b.bill_date}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <strong>{formatRp(b.total)}</strong>
              <span className="badge badge-neutral">Paid by {b.paid_by_name}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
