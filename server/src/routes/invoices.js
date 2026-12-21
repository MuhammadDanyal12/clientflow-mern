const express = require('express');
const Invoice = require('../models/Invoice');
const Client = require('../models/Client');
const Project = require('../models/Project');
const { protect } = require('../middleware/auth');
const { calculateInvoiceTotals, withEffectiveStatus } = require('../utils/finance');

const router = express.Router();
router.use(protect);

async function validateRefs(userId, body) {
  const client = await Client.findOne({ _id: body.client, user: userId });
  if (!client) return 'Please choose one of your clients.';
  if (body.project) {
    const project = await Project.findOne({ _id: body.project, user: userId });
    if (!project) return 'Please choose one of your projects.';
  }
  if (!Array.isArray(body.items) || body.items.length === 0) {
    return 'Add at least one invoice item.';
  }
  return null;
}

function prepare(body, existing = {}) {
  const items = body.items ?? existing.items;
  const taxRate = body.taxRate ?? existing.taxRate ?? 0;
  const totals = calculateInvoiceTotals(items, taxRate);
  const status = body.status ?? existing.status ?? 'draft';
  return {
    ...body,
    items,
    taxRate,
    ...totals,
    status,
    paidAt: status === 'paid' ? body.paidAt || existing.paidAt || new Date() : null,
    project: body.project || null,
  };
}

router.get('/', async (req, res, next) => {
  try {
    const invoices = await Invoice.find({ user: req.user._id })
      .populate('client', 'name company email')
      .populate('project', 'title')
      .sort({ createdAt: -1 });
    res.json({ invoices: invoices.map((invoice) => withEffectiveStatus(invoice)) });
  } catch (error) {
    next(error);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const error = await validateRefs(req.user._id, req.body);
    if (error) return res.status(400).json({ message: error });
    const invoice = await Invoice.create({ ...prepare(req.body), user: req.user._id });
    await invoice.populate([
      { path: 'client', select: 'name company email' },
      { path: 'project', select: 'title' },
    ]);
    return res.status(201).json({ invoice: withEffectiveStatus(invoice) });
  } catch (error) {
    return next(error);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const existing = await Invoice.findOne({ _id: req.params.id, user: req.user._id });
    if (!existing) return res.status(404).json({ message: 'Invoice not found.' });
    const merged = { ...existing.toObject(), ...req.body };
    const error = await validateRefs(req.user._id, merged);
    if (error) return res.status(400).json({ message: error });
    Object.assign(existing, prepare(req.body, existing), { user: req.user._id });
    await existing.save();
    await existing.populate([
      { path: 'client', select: 'name company email' },
      { path: 'project', select: 'title' },
    ]);
    return res.json({ invoice: withEffectiveStatus(existing) });
  } catch (error) {
    return next(error);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const invoice = await Invoice.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!invoice) return res.status(404).json({ message: 'Invoice not found.' });
    return res.json({ message: 'Invoice deleted.' });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
