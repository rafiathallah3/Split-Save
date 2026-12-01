import React, { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, X } from 'lucide-react';
import { api, formatRp } from '../api.js';

export default function GoalsView({ users, activeUserId }) {
  const [goals, setGoals] = useState([]);
  const [selectedGoalId, setSelectedGoalId] = useState(null);

  // Goal modal
  const [showGoalModal, setShowGoalModal] = useState(false);
  const [editingGoal, setEditingGoal] = useState(null);
  const [goalTitle, setGoalTitle] = useState('');
  const [goalTarget, setGoalTarget] = useState('');
  const [goalDeadline, setGoalDeadline] = useState('2027-06-01');

  // Inline deposit form
  const [depositAmount, setDepositAmount] = useState('');
  const [depositDate, setDepositDate] = useState(new Date().toISOString().slice(0, 10));

  const loadGoals = async () => {
    const data = await api.getGoals();
    setGoals(data);
    if (data.length > 0 && !data.some((g) => g.id === selectedGoalId)) {
      setSelectedGoalId(data[0].id);
    }
  };

  useEffect(() => {
    loadGoals();
  }, []);

  const selectedGoal = goals.find((g) => g.id === selectedGoalId) || goals[0];

  const openNewGoal = () => {
    setEditingGoal(null);
    setGoalTitle('');
    setGoalTarget('');
    setGoalDeadline('2027-06-01');
    setShowGoalModal(true);
  };

  const openEditGoal = (g) => {
    setEditingGoal(g);
    setGoalTitle(g.title);
    setGoalTarget(String(g.target_amount));
    setGoalDeadline(g.deadline);
    setShowGoalModal(true);
  };

  const saveGoal = async (e) => {
    e.preventDefault();
    if (!goalTitle.trim() || !goalTarget) return;
    if (editingGoal) {
      await api.updateGoal(editingGoal.id, {
        title: goalTitle.trim(),
        target_amount: Number(goalTarget),
        deadline: goalDeadline,
      });
    } else {
      await api.createGoal({
        owner_id: activeUserId || users[0]?.id || 1,
        title: goalTitle.trim(),
        target_amount: Number(goalTarget),
        deadline: goalDeadline,
      });
    }
    setShowGoalModal(false);
    loadGoals();
  };

  const deleteGoal = async (id) => {
    await api.deleteGoal(id);
    loadGoals();
  };

  const handleAddDeposit = async (e) => {
    e.preventDefault();
    if (!selectedGoal || !depositAmount || Number(depositAmount) <= 0) return;
    await api.addDeposit(selectedGoal.id, {
      amount: Number(depositAmount),
      deposit_date: depositDate,
    });
    setDepositAmount('');
    loadGoals();
  };

  const handleDeleteDeposit = async (id) => {
    await api.deleteDeposit(id);
    loadGoals();
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Goals &amp; Deposits</h1>
          <p className="page-subtitle">Manage savings goals and track deposits with auto-calculated progress</p>
        </div>
        <button className="btn btn-primary" onClick={openNewGoal}>
          <Plus size={16} /> New Goal
        </button>
      </div>

      {/* Goal Cards */}
      <div className="two-col">
        {goals.map((g, idx) => {
          const isSelected = selectedGoal?.id === g.id;
          return (
            <div
              key={g.id}
              className="card"
              style={{
                borderColor: isSelected ? 'var(--color-primary)' : 'var(--border-subtle)',
                boxShadow: isSelected ? '0 0 0 2px rgba(79,70,229,0.15)' : undefined,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: 10 }}>
                <div>
                  <h3 style={{ fontSize: 18, fontWeight: 700 }}>{g.title}</h3>
                  <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2 }}>
                    Owner: {g.owner_name} &middot; Target: {formatRp(g.target_amount)}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    Deadline: {g.deadline}
                  </div>
                </div>
                <div className="actions-cell">
                  <button className="btn btn-outline btn-sm" onClick={() => openEditGoal(g)}>
                    <Pencil size={13} /> Edit
                  </button>
                  <button className="btn btn-danger-outline btn-sm" onClick={() => deleteGoal(g.id)}>
                    <Trash2 size={13} /> Del
                  </button>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '14px 0' }}>
                <div className="progress-track">
                  <div
                    className={`progress-fill ${idx % 2 === 1 ? 'green' : ''}`}
                    style={{ width: `${g.progress}%` }}
                  />
                </div>
                <strong style={{ fontSize: 14, color: idx % 2 === 0 ? 'var(--color-primary)' : 'var(--color-secondary)' }}>
                  {g.progress}%
                </strong>
              </div>

              <button
                className={`btn btn-sm ${isSelected ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setSelectedGoalId(g.id)}
              >
                {isSelected ? 'Viewing Deposits' : 'Open Deposits'}
              </button>
            </div>
          );
        })}
      </div>

      {/* Inline Deposit Panel */}
      {selectedGoal && (
        <div className="card">
          <div className="card-header" style={{ flexWrap: 'wrap', gap: 12 }}>
            <div>
              <span className="card-title" style={{ color: 'var(--color-primary)' }}>
                GOAL DETAIL: {selectedGoal.title}
              </span>
              <span style={{ marginLeft: 16, fontSize: 14, fontWeight: 700 }}>
                Saved: {formatRp(selectedGoal.saved_amount)} / {formatRp(selectedGoal.target_amount)}
              </span>
            </div>
            <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
              Est. completion: {selectedGoal.deadline}
            </span>
          </div>

          <form
            onSubmit={handleAddDeposit}
            style={{ display: 'flex', gap: 12, alignItems: 'end', marginBottom: 20, flexWrap: 'wrap' }}
          >
            <div style={{ flex: 1, minWidth: 180 }}>
              <label className="form-label">Add Deposit Amount (Rp)</label>
              <input
                className="input"
                type="number"
                min="1"
                placeholder="500000"
                value={depositAmount}
                onChange={(e) => setDepositAmount(e.target.value)}
                required
              />
            </div>
            <div style={{ width: 180 }}>
              <label className="form-label">Date</label>
              <input
                className="input"
                type="date"
                value={depositDate}
                onChange={(e) => setDepositDate(e.target.value)}
                required
              />
            </div>
            <button type="submit" className="btn btn-primary">
              <Plus size={16} /> Deposit
            </button>
          </form>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Date</th>
                  <th>Amount</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {selectedGoal.deposits.map((dep) => (
                  <tr key={dep.id}>
                    <td><strong>P{dep.id}</strong></td>
                    <td>{dep.deposit_date}</td>
                    <td style={{ color: '#059669', fontWeight: 700 }}>+ {formatRp(dep.amount)}</td>
                    <td>
                      <button
                        className="btn btn-danger-outline btn-sm"
                        onClick={() => handleDeleteDeposit(dep.id)}
                      >
                        <Trash2 size={13} /> Del
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 14 }}>
            * Saved balance, progress percentage, and estimated completion date recalculate automatically after any change.
          </p>
        </div>
      )}

      {showGoalModal && (
        <div className="modal-backdrop">
          <div className="modal" style={{ maxWidth: 460 }}>
            <div className="modal-header">
              <h3 style={{ fontSize: 17, fontWeight: 700 }}>
                {editingGoal ? 'Edit Savings Goal' : 'Create New Savings Goal'}
              </h3>
              <button className="btn btn-outline btn-sm" onClick={() => setShowGoalModal(false)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={saveGoal}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Goal Title</label>
                  <input
                    className="input"
                    placeholder="e.g. Japan Trip"
                    value={goalTitle}
                    onChange={(e) => setGoalTitle(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Target Amount (Rp)</label>
                  <input
                    className="input"
                    type="number"
                    min="1"
                    placeholder="10000000"
                    value={goalTarget}
                    onChange={(e) => setGoalTarget(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Target Deadline</label>
                  <input
                    className="input"
                    type="date"
                    value={goalDeadline}
                    onChange={(e) => setGoalDeadline(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={() => setShowGoalModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Save Goal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
