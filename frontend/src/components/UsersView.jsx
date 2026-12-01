import React, { useState } from 'react';
import { Pencil, Trash2, UserPlus } from 'lucide-react';
import { api } from '../api.js';

export default function UsersView({ users, onUsersChanged }) {
  const [editingUser, setEditingUser] = useState(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');

  const startCreate = () => {
    setEditingUser(null);
    setName('');
    setEmail('');
    setError('');
  };

  const startEdit = (user) => {
    setEditingUser(user);
    setName(user.name);
    setEmail(user.email);
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      if (editingUser) {
        await api.updateUser(editingUser.id, { name, email });
      } else {
        await api.createUser({ name, email });
      }
      startCreate();
      onUsersChanged();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (id) => {
    await api.deleteUser(id);
    if (editingUser?.id === id) startCreate();
    onUsersChanged();
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Users</h1>
          <p className="page-subtitle">Manage group members for bill splitting and savings goals</p>
        </div>
        <button className="btn btn-primary" onClick={startCreate}>
          <UserPlus size={16} /> Add User
        </button>
      </div>

      <div className="split-layout">
        <div className="card">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td><strong>U{u.id}</strong></td>
                    <td><strong>{u.name}</strong></td>
                    <td style={{ color: 'var(--text-secondary)' }}>{u.email}</td>
                    <td>
                      <div className="actions-cell">
                        <button className="btn btn-outline btn-sm" onClick={() => startEdit(u)}>
                          <Pencil size={13} /> Edit
                        </button>
                        <button className="btn btn-danger-outline btn-sm" onClick={() => handleDelete(u.id)}>
                          <Trash2 size={13} /> Del
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">{editingUser ? `Edit User U${editingUser.id}` : 'Add / Edit User'}</h2>
          </div>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Name</label>
              <input
                className="input"
                placeholder="Enter member name..."
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Email</label>
              <input
                className="input"
                type="email"
                placeholder="member@mail.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            {error && (
              <div style={{ color: 'var(--color-danger)', fontSize: 13, marginBottom: 12 }}>
                {error}
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button type="button" className="btn btn-outline" onClick={startCreate}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">
                {editingUser ? 'Update User' : 'Save'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
