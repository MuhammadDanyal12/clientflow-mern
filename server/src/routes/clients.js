const express = require('express');
const Client = require('../models/Client');
const Project = require('../models/Project');
const Task = require('../models/Task');
const Invoice = require('../models/Invoice');
const { protect } = require('../middleware/auth');

const router = express.Router();
router.use(protect);

router.get('/', async (req, res, next) => {
  try {
    const clients = await Client.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.json({ clients });
  } catch (error) {
    next(error);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const client = await Client.create({ ...req.body, user: req.user._id });
    res.status(201).json({ client });
  } catch (error) {
    next(error);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const client = await Client.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { ...req.body, user: req.user._id },
      { new: true, runValidators: true }
    );
    if (!client) return res.status(404).json({ message: 'Client not found.' });
    return res.json({ client });
  } catch (error) {
    return next(error);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const client = await Client.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!client) return res.status(404).json({ message: 'Client not found.' });
    const projects = await Project.find({ user: req.user._id, client: client._id }).select('_id');
    await Task.deleteMany({ user: req.user._id, project: { $in: projects.map((p) => p._id) } });
    await Project.deleteMany({ user: req.user._id, client: client._id });
    await Invoice.deleteMany({ user: req.user._id, client: client._id });
    return res.json({ message: 'Client and related records deleted.' });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
