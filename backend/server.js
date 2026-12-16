import express from 'express';
import cors from 'cors';
import multer from 'multer';
import { config } from './config.js';
import { db, initDb, recalculateDebtsForBill } from './db.js';

initDb();

const app = express();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: config.uploadMaxSizeBytes },
});

app.use(cors({ origin: config.corsOrigin }));
app.use(express.json());

if (config.logLevel === 'debug') {
  app.use((req, _res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`);
    next();
  });
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: config.appName,
    environment: config.nodeEnv,
    protocol: 'HTTP/1.1',
  });
});

// ==================== DASHBOARD ====================
app.get('/api/dashboard', (req, res) => {
  const activeUserId = Number(req.query.userId) || 1;

  const owedRow = db
    .prepare(
      `SELECT COALESCE(SUM(amount), 0) AS total FROM debts WHERE creditor_id = ? AND status = 'UNPAID'`
    )
    .get(activeUserId);

  const oweRow = db
    .prepare(
      `SELECT COALESCE(SUM(amount), 0) AS total FROM debts WHERE debtor_id = ? AND status = 'UNPAID'`
    )
    .get(activeUserId);

  const savedRow = db
    .prepare(
      `SELECT COALESCE(SUM(d.amount), 0) AS total
       FROM deposits d
       JOIN goals g ON g.id = d.goal_id
       WHERE g.owner_id = ?`
    )
    .get(activeUserId);

  const unpaidDebts = db
    .prepare(
      `SELECT d.id, d.amount, d.status, d.bill_id,
              u1.name AS debtor_name, u2.name AS creditor_name,
              b.title AS bill_title
       FROM debts d
       JOIN users u1 ON u1.id = d.debtor_id
       JOIN users u2 ON u2.id = d.creditor_id
       JOIN bills b ON b.id = d.bill_id
       WHERE d.status = 'UNPAID'
       ORDER BY d.id DESC
       LIMIT 5`
    )
    .all();

  const goals = db
    .prepare(
      `SELECT g.*, u.name AS owner_name,
              COALESCE((SELECT SUM(amount) FROM deposits WHERE goal_id = g.id), 0) AS saved_amount
       FROM goals g
       JOIN users u ON u.id = g.owner_id
       WHERE g.owner_id = ?
       ORDER BY g.id ASC`
    )
    .all(activeUserId)
    .map((g) => ({
      ...g,
      progress: g.target_amount > 0 ? Math.min(100, Math.round((g.saved_amount / g.target_amount) * 100)) : 0,
    }));

  const recentBills = db
    .prepare(
      `SELECT b.*, u.name AS paid_by_name
       FROM bills b
       JOIN users u ON u.id = b.paid_by
       ORDER BY b.bill_date DESC, b.id DESC
       LIMIT 5`
    )
    .all();

  res.json({
    summary: {
      youAreOwed: owedRow.total,
      youOwe: oweRow.total,
      totalSaved: savedRow.total,
    },
    unpaidDebts,
    goals,
    recentBills,
  });
});

// ==================== USERS CRUD ====================
app.get('/api/users', (_req, res) => {
  const users = db.prepare('SELECT * FROM users ORDER BY id ASC').all();
  res.json(users);
});

app.post('/api/users', (req, res) => {
  const { name, email } = req.body;
  if (!name?.trim() || !email?.trim()) {
    return res.status(400).json({ error: 'Name and email are required.' });
  }
  try {
    const result = db
      .prepare('INSERT INTO users (name, email) VALUES (?, ?)')
      .run(name.trim(), email.trim());
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(user);
  } catch (err) {
    res.status(400).json({ error: 'Email already exists or invalid input.' });
  }
});

app.put('/api/users/:id', (req, res) => {
  const { name, email } = req.body;
  if (!name?.trim() || !email?.trim()) {
    return res.status(400).json({ error: 'Name and email are required.' });
  }
  try {
    db.prepare('UPDATE users SET name = ?, email = ? WHERE id = ?').run(
      name.trim(),
      email.trim(),
      Number(req.params.id)
    );
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(Number(req.params.id));
    if (!user) return res.status(404).json({ error: 'User not found.' });
    res.json(user);
  } catch (err) {
    res.status(400).json({ error: 'Email already exists or invalid input.' });
  }
});

app.delete('/api/users/:id', (req, res) => {
  const result = db.prepare('DELETE FROM users WHERE id = ?').run(Number(req.params.id));
  if (result.changes === 0) return res.status(404).json({ error: 'User not found.' });
  res.json({ deleted: true, id: Number(req.params.id) });
});

// ==================== BILLS CRUD + MOCK OCR ====================
app.post('/api/bills/ocr', upload.single('receipt'), (req, res) => {
  const filename = (req.file?.originalname || req.body?.filename || '').toLowerCase();

  let merchant = 'Warung Makan Nusantara';
  let total = 180000;

  if (filename.includes('kopi') || filename.includes('coffee') || filename.includes('cafe')) {
    merchant = 'Kopi Kenangan';
    total = 95000;
  } else if (filename.includes('ayam') || filename.includes('resto') || filename.includes('food')) {
    merchant = 'Ayam Goreng Sempurna';
    total = 150000;
  } else if (filename.includes('bioskop') || filename.includes('cinema') || filename.includes('xxi')) {
    merchant = 'Bioskop XXI';
    total = 120000;
  } else if (filename.includes('mart') || filename.includes('grocery')) {
    merchant = 'Superindo Grocery';
    total = 240000;
  }

  res.json({
    merchant,
    total,
    confidence: 0.94,
    sourceFile: req.file?.originalname || 'sample-receipt.jpg',
    message: 'Simulated OCR extraction complete. Please review and edit if needed.',
  });
});

app.get('/api/bills', (req, res) => {
  const search = (req.query.search || '').trim().toLowerCase();
  let bills = db
    .prepare(
      `SELECT b.*, u.name AS paid_by_name
       FROM bills b
       JOIN users u ON u.id = b.paid_by
       ORDER BY b.bill_date DESC, b.id DESC`
    )
    .all()
    .map((b) => ({
      ...b,
      participant_ids: JSON.parse(b.participant_ids || '[]'),
    }));

  if (search) {
    bills = bills.filter(
      (b) =>
        b.title.toLowerCase().includes(search) ||
        b.paid_by_name.toLowerCase().includes(search)
    );
  }
  res.json(bills);
});

app.post('/api/bills', (req, res) => {
  const { title, total, paid_by, bill_date, participant_ids } = req.body;
  if (!title?.trim() || !total || !paid_by || !Array.isArray(participant_ids) || participant_ids.length === 0) {
    return res.status(400).json({ error: 'title, total, paid_by, and participant_ids are required.' });
  }
  const dateVal = bill_date || new Date().toISOString().slice(0, 10);
  const result = db
    .prepare('INSERT INTO bills (title, total, paid_by, bill_date, participant_ids) VALUES (?, ?, ?, ?, ?)')
    .run(title.trim(), Math.round(Number(total)), Number(paid_by), dateVal, JSON.stringify(participant_ids.map(Number)));

  const billId = result.lastInsertRowid;
  recalculateDebtsForBill(billId, total, paid_by, participant_ids);

  const bill = db
    .prepare('SELECT b.*, u.name AS paid_by_name FROM bills b JOIN users u ON u.id = b.paid_by WHERE b.id = ?')
    .get(billId);
  res.status(201).json({ ...bill, participant_ids: JSON.parse(bill.participant_ids) });
});

app.put('/api/bills/:id', (req, res) => {
  const billId = Number(req.params.id);
  const { title, total, paid_by, bill_date, participant_ids } = req.body;
  if (!title?.trim() || !total || !paid_by || !Array.isArray(participant_ids) || participant_ids.length === 0) {
    return res.status(400).json({ error: 'title, total, paid_by, and participant_ids are required.' });
  }
  const existing = db.prepare('SELECT * FROM bills WHERE id = ?').get(billId);
  if (!existing) return res.status(404).json({ error: 'Bill not found.' });

  db.prepare(
    'UPDATE bills SET title = ?, total = ?, paid_by = ?, bill_date = ?, participant_ids = ? WHERE id = ?'
  ).run(
    title.trim(),
    Math.round(Number(total)),
    Number(paid_by),
    bill_date || existing.bill_date,
    JSON.stringify(participant_ids.map(Number)),
    billId
  );

  recalculateDebtsForBill(billId, total, paid_by, participant_ids);

  const updated = db
    .prepare('SELECT b.*, u.name AS paid_by_name FROM bills b JOIN users u ON u.id = b.paid_by WHERE b.id = ?')
    .get(billId);
  res.json({ ...updated, participant_ids: JSON.parse(updated.participant_ids) });
});

app.delete('/api/bills/:id', (req, res) => {
  const result = db.prepare('DELETE FROM bills WHERE id = ?').run(Number(req.params.id));
  if (result.changes === 0) return res.status(404).json({ error: 'Bill not found.' });
  res.json({ deleted: true, id: Number(req.params.id) });
});

// ==================== DEBTS CRUD ====================
app.get('/api/debts', (req, res) => {
  const status = (req.query.status || 'ALL').toUpperCase();
  const userId = req.query.userId ? Number(req.query.userId) : null;

  let debts = db
    .prepare(
      `SELECT d.*,
              u1.name AS debtor_name,
              u2.name AS creditor_name,
              b.title AS bill_title
       FROM debts d
       JOIN users u1 ON u1.id = d.debtor_id
       JOIN users u2 ON u2.id = d.creditor_id
       JOIN bills b ON b.id = d.bill_id
       ORDER BY d.id ASC`
    )
    .all();

  if (status === 'UNPAID' || status === 'PAID') {
    debts = debts.filter((d) => d.status === status);
  }
  if (userId) {
    debts = debts.filter((d) => d.debtor_id === userId || d.creditor_id === userId);
  }

  const totalUnpaid = debts
    .filter((d) => d.status === 'UNPAID')
    .reduce((sum, d) => sum + d.amount, 0);

  res.json({ debts, totalUnpaid });
});

app.patch('/api/debts/:id', (req, res) => {
  const id = Number(req.params.id);
  const { status } = req.body;
  if (!['PAID', 'UNPAID'].includes(status)) {
    return res.status(400).json({ error: 'Status must be PAID or UNPAID.' });
  }
  const result = db.prepare('UPDATE debts SET status = ? WHERE id = ?').run(status, id);
  if (result.changes === 0) return res.status(404).json({ error: 'Debt not found.' });
  const updated = db.prepare('SELECT * FROM debts WHERE id = ?').get(id);
  res.json(updated);
});

app.delete('/api/debts/:id', (req, res) => {
  const result = db.prepare('DELETE FROM debts WHERE id = ?').run(Number(req.params.id));
  if (result.changes === 0) return res.status(404).json({ error: 'Debt not found.' });
  res.json({ deleted: true, id: Number(req.params.id) });
});

// ==================== GOALS & DEPOSITS CRUD ====================
app.get('/api/goals', (_req, res) => {
  const goals = db
    .prepare(
      `SELECT g.*, u.name AS owner_name,
              COALESCE((SELECT SUM(amount) FROM deposits WHERE goal_id = g.id), 0) AS saved_amount
       FROM goals g
       JOIN users u ON u.id = g.owner_id
       ORDER BY g.id ASC`
    )
    .all()
    .map((g) => {
      const deposits = db
        .prepare('SELECT * FROM deposits WHERE goal_id = ? ORDER BY deposit_date DESC, id DESC')
        .all(g.id);
      const progress =
        g.target_amount > 0 ? Math.min(100, Math.round((g.saved_amount / g.target_amount) * 100)) : 0;
      return { ...g, progress, deposits };
    });

  res.json(goals);
});

app.post('/api/goals', (req, res) => {
  const { owner_id, title, target_amount, deadline } = req.body;
  if (!owner_id || !title?.trim() || !target_amount || !deadline) {
    return res.status(400).json({ error: 'owner_id, title, target_amount, and deadline are required.' });
  }
  const result = db
    .prepare('INSERT INTO goals (owner_id, title, target_amount, deadline) VALUES (?, ?, ?, ?)')
    .run(Number(owner_id), title.trim(), Math.round(Number(target_amount)), deadline);
  const goal = db.prepare('SELECT * FROM goals WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(goal);
});

app.put('/api/goals/:id', (req, res) => {
  const id = Number(req.params.id);
  const { title, target_amount, deadline } = req.body;
  if (!title?.trim() || !target_amount || !deadline) {
    return res.status(400).json({ error: 'title, target_amount, and deadline are required.' });
  }
  const result = db
    .prepare('UPDATE goals SET title = ?, target_amount = ?, deadline = ? WHERE id = ?')
    .run(title.trim(), Math.round(Number(target_amount)), deadline, id);
  if (result.changes === 0) return res.status(404).json({ error: 'Goal not found.' });
  const goal = db.prepare('SELECT * FROM goals WHERE id = ?').get(id);
  res.json(goal);
});

app.delete('/api/goals/:id', (req, res) => {
  const result = db.prepare('DELETE FROM goals WHERE id = ?').run(Number(req.params.id));
  if (result.changes === 0) return res.status(404).json({ error: 'Goal not found.' });
  res.json({ deleted: true, id: Number(req.params.id) });
});

app.post('/api/goals/:goalId/deposits', (req, res) => {
  const goalId = Number(req.params.goalId);
  const { amount, deposit_date, note } = req.body;
  if (!amount || Number(amount) <= 0) {
    return res.status(400).json({ error: 'Positive deposit amount is required.' });
  }
  const dateVal = deposit_date || new Date().toISOString().slice(0, 10);
  const result = db
    .prepare('INSERT INTO deposits (goal_id, amount, deposit_date, note) VALUES (?, ?, ?, ?)')
    .run(goalId, Math.round(Number(amount)), dateVal, note || '');
  const deposit = db.prepare('SELECT * FROM deposits WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(deposit);
});

app.put('/api/deposits/:id', (req, res) => {
  const id = Number(req.params.id);
  const { amount, deposit_date, note } = req.body;
  if (!amount || Number(amount) <= 0) {
    return res.status(400).json({ error: 'Positive deposit amount is required.' });
  }
  const result = db
    .prepare('UPDATE deposits SET amount = ?, deposit_date = ?, note = ? WHERE id = ?')
    .run(Math.round(Number(amount)), deposit_date, note || '', id);
  if (result.changes === 0) return res.status(404).json({ error: 'Deposit not found.' });
  const deposit = db.prepare('SELECT * FROM deposits WHERE id = ?').get(id);
  res.json(deposit);
});

app.delete('/api/deposits/:id', (req, res) => {
  const result = db.prepare('DELETE FROM deposits WHERE id = ?').run(Number(req.params.id));
  if (result.changes === 0) return res.status(404).json({ error: 'Deposit not found.' });
  res.json({ deleted: true, id: Number(req.params.id) });
});

app.listen(config.port, config.host, () => {
  console.log(
    `${config.appName} [${config.nodeEnv}] listening on http://${config.host}:${config.port} (db: ${config.databasePath})`
  );
});
