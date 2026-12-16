import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Receipt,
  ArrowLeftRight,
  PiggyBank,
  Users,
  Wallet,
} from 'lucide-react';
import { api } from './api.js';
import { config } from './config.js';
import DashboardView from './components/DashboardView.jsx';
import BillsView from './components/BillsView.jsx';
import DebtsView from './components/DebtsView.jsx';
import GoalsView from './components/GoalsView.jsx';
import UsersView from './components/UsersView.jsx';

const TABS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'bills', label: 'Bills', icon: Receipt },
  { id: 'debts', label: 'Debts', icon: ArrowLeftRight },
  { id: 'goals', label: 'Goals', icon: PiggyBank },
  { id: 'users', label: 'Users', icon: Users },
];

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [users, setUsers] = useState([]);
  const [activeUserId, setActiveUserId] = useState(1);
  const [openNewBillOnSwitch, setOpenNewBillOnSwitch] = useState(false);

  const loadUsers = async () => {
    const data = await api.getUsers();
    setUsers(data);
    if (data.length > 0 && !data.some((u) => u.id === activeUserId)) {
      setActiveUserId(data[0].id);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const activeUser = users.find((u) => u.id === activeUserId) || users[0];

  const handleQuickNewBill = () => {
    setOpenNewBillOnSwitch(true);
    setActiveTab('bills');
  };

  return (
    <div>
      <header className="navbar">
        <div className="navbar-inner">
          <div className="brand">
            <div className="brand-icon">
              <Wallet size={20} />
            </div>
            <span>{config.appName}</span>
            {config.isDevelopment && <span className="env-badge">DEV</span>}
          </div>

          <nav className="nav-tabs" aria-label="Primary Navigation">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  className={`nav-tab ${activeTab === tab.id ? 'active' : ''}`}
                  onClick={() => setActiveTab(tab.id)}
                >
                  <Icon size={16} />
                  {tab.label}
                </button>
              );
            })}
          </nav>

          <div className="user-switcher">
            <div className="user-avatar">
              {activeUser ? activeUser.name.charAt(0).toUpperCase() : 'L'}
            </div>
            <select
              value={activeUserId}
              onChange={(e) => setActiveUserId(Number(e.target.value))}
              aria-label="Active User"
            >
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </header>

      <main className="main-content">
        {activeTab === 'dashboard' && (
          <DashboardView
            activeUserId={activeUserId}
            onNavigate={setActiveTab}
            onQuickNewBill={handleQuickNewBill}
          />
        )}
        {activeTab === 'bills' && (
          <BillsView
            users={users}
            activeUserId={activeUserId}
            autoOpenModal={openNewBillOnSwitch}
            onModalHandled={() => setOpenNewBillOnSwitch(false)}
          />
        )}
        {activeTab === 'debts' && <DebtsView users={users} />}
        {activeTab === 'goals' && <GoalsView users={users} activeUserId={activeUserId} />}
        {activeTab === 'users' && <UsersView users={users} onUsersChanged={loadUsers} />}
      </main>
    </div>
  );
}
