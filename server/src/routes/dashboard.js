const express = require('express');
const Client = require('../models/Client');
const Project = require('../models/Project');
const Invoice = require('../models/Invoice');
const { protect } = require('../middleware/auth');
const { summarize } = require('../utils/finance');

const router = express.Router();
router.use(protect);

router.get('/', async (req, res, next) => {
  try {
    const [clients, projects, invoices] = await Promise.all([
      Client.find({ user: req.user._id }).lean(),
      Project.find({ user: req.user._id }).populate('client', 'name company').lean(),
      Invoice.find({ user: req.user._id })
        .populate('client', 'name company')
        .populate('project', 'title')
        .lean(),
    ]);
    res.json(summarize({ clients, projects, invoices }));
  } catch (error) {
    next(error);
  }
});

module.exports = router;
