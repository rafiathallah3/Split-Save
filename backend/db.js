import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { config } from './config.js';

if (config.databasePath !== ':memory:') {
  fs.mkdirSync(path.dirname(config.databasePath), { recursive: true });
}

export const db = new DatabaseSync(config.databasePath);
db.exec('PRAGMA foreign_keys = ON;');

export function initDb() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS bills (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      total INTEGER NOT NULL,
      paid_by INTEGER NOT NULL,
      bill_date TEXT NOT NULL,
      participant_ids TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (paid_by) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS debts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      bill_id INTEGER NOT NULL,
      debtor_id INTEGER NOT NULL,
      creditor_id INTEGER NOT NULL,
      amount INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'UNPAID' CHECK(status IN ('UNPAID', 'PAID')),
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (bill_id) REFERENCES bills(id) ON DELETE CASCADE,
      FOREIGN KEY (debtor_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (creditor_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS goals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      owner_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      target_amount INTEGER NOT NULL,
      deadline TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS deposits (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      goal_id INTEGER NOT NULL,
      amount INTEGER NOT NULL,
      deposit_date TEXT NOT NULL,
      note TEXT DEFAULT '',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (goal_id) REFERENCES goals(id) ON DELETE CASCADE
    );
  `);

  const userCount = db.prepare('SELECT COUNT(*) AS count FROM users').get().count;
  if (config.seedDemoData && userCount === 0) {
    seedData();
  }
}

function seedData() {
  const insertUser = db.prepare('INSERT INTO users (name, email) VALUES (?, ?)');
  const louis = insertUser.run('Louis', 'louis@mail.com').lastInsertRowid;
  const dimas = insertUser.run('Dimas', 'dimas@mail.com').lastInsertRowid;
  const gavin = insertUser.run('Gavin', 'gavin@mail.com').lastInsertRowid;

  const insertBill = db.prepare(
    'INSERT INTO bills (title, total, paid_by, bill_date, participant_ids) VALUES (?, ?, ?, ?, ?)'
  );
  const b1 = insertBill.run(
    'Ayam Goreng Sempurna',
    150000,
    louis,
    '2026-11-12',
    JSON.stringify([louis, dimas, gavin])
  ).lastInsertRowid;
  const b2 = insertBill.run(
    'Kopi Kenangan',
    70000,
    dimas,
    '2026-11-10',
    JSON.stringify([louis, dimas])
  ).lastInsertRowid;
  const b3 = insertBill.run(
    'Bioskop XXI',
    120000,
    gavin,
    '2026-11-08',
    JSON.stringify([louis, dimas, gavin])
  ).lastInsertRowid;

  const insertDebt = db.prepare(
    'INSERT INTO debts (bill_id, debtor_id, creditor_id, amount, status) VALUES (?, ?, ?, ?, ?)'
  );
  // From B1 (Rp 150.000 split 3 ways = 50.000 each, paid by Louis)
  insertDebt.run(b1, dimas, louis, 50000, 'UNPAID');
  insertDebt.run(b1, gavin, louis, 50000, 'PAID');
  // From B2 (Rp 70.000 split 2 ways = 35.000 each, paid by Dimas)
  insertDebt.run(b2, louis, dimas, 35000, 'UNPAID');
  // From B3 (Rp 120.000 split 3 ways = 40.000 each, paid by Gavin)
  insertDebt.run(b3, louis, gavin, 40000, 'PAID');
  insertDebt.run(b3, dimas, gavin, 40000, 'PAID');

  const insertGoal = db.prepare(
    'INSERT INTO goals (owner_id, title, target_amount, deadline) VALUES (?, ?, ?, ?)'
  );
  const g1 = insertGoal.run(louis, 'Japan Trip', 10000000, '2027-03-15').lastInsertRowid;
  const g2 = insertGoal.run(louis, 'Laptop', 8000000, '2027-08-01').lastInsertRowid;

  const insertDeposit = db.prepare(
    'INSERT INTO deposits (goal_id, amount, deposit_date, note) VALUES (?, ?, ?, ?)'
  );
  insertDeposit.run(g1, 3000000, '2026-10-15', 'Initial savings');
  insertDeposit.run(g1, 1000000, '2026-11-01', 'Monthly deposit');
  insertDeposit.run(g1, 500000, '2026-11-12', 'Bonus transfer');
  insertDeposit.run(g2, 1600000, '2026-11-05', 'Laptop fund start');
}

export function recalculateDebtsForBill(billId, total, paidBy, participantIds) {
  db.prepare('DELETE FROM debts WHERE bill_id = ?').run(billId);
  const uniqueParticipants = [...new Set(participantIds.map(Number))];
  if (uniqueParticipants.length === 0) return;

  const share = Math.round(Number(total) / uniqueParticipants.length);
  const insertDebt = db.prepare(
    'INSERT INTO debts (bill_id, debtor_id, creditor_id, amount, status) VALUES (?, ?, ?, ?, ?)'
  );

  for (const participantId of uniqueParticipants) {
    if (participantId !== Number(paidBy)) {
      insertDebt.run(billId, participantId, Number(paidBy), share, 'UNPAID');
    }
  }
}
