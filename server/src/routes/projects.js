const express = require('express');
const Project = require('../models/Project');
const { PROJECT_STATUSES } = require('../models/Project');
const Client = require('../models/Client');
const Task = require('../models/Task');
const { protect } = require('../middleware/auth');

const router = express.Router();
router.use(protect);

async function ownedClient(userId, clientId) {
  return clientId ? Client.findOne({ _id: clientId, user: userId }) : null;
}

router.get('/', async (req, res, next) => {
  try {
    const projects = await Project.find({ user: req.user._id })
      .populate('client', 'name company email')
      .sort({ deadline: 1, createdAt: -1 });
    res.json({ projects });
  } catch (error) {
    next(error);
  }
});

router.post('/', async (req, res, next) => {
  try {
    if (!(await ownedClient(req.user._id, req.body.client))) {
      return res.status(400).json({ message: 'Please choose one of your clients.' });
    }
    const project = await Project.create({ ...req.body, user: req.user._id });
    await project.populate('client', 'name company email');
    return res.status(201).json({ project });
  } catch (error) {
    return next(error);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    if (req.body.client && !(await ownedClient(req.user._id, req.body.client))) {
      return res.status(400).json({ message: 'Please choose one of your clients.' });
    }
    const project = await Project.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { ...req.body, user: req.user._id },
      { new: true, runValidators: true }
    ).populate('client', 'name company email');
    if (!project) return res.status(404).json({ message: 'Project not found.' });
    return res.json({ project });
  } catch (error) {
    return next(error);
  }
});

router.patch('/:id/status', async (req, res, next) => {
  try {
    if (!PROJECT_STATUSES.includes(req.body.status)) {
      return res.status(400).json({ message: 'Invalid project status.' });
    }
    const project = await Project.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { status: req.body.status },
      { new: true, runValidators: true }
    ).populate('client', 'name company email');
    if (!project) return res.status(404).json({ message: 'Project not found.' });
    return res.json({ project });
  } catch (error) {
    return next(error);
  }
});

router.post('/:id/time', async (req, res, next) => {
  try {
    const minutes = Number(req.body.minutes);
    if (!Number.isFinite(minutes) || minutes <= 0 || minutes > 24 * 60) {
      return res.status(400).json({ message: 'Minutes must be between 1 and 1440.' });
    }
    const project = await Project.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { $inc: { timeSpentMinutes: minutes } },
      { new: true }
    ).populate('client', 'name company email');
    if (!project) return res.status(404).json({ message: 'Project not found.' });
    return res.json({ project });
  } catch (error) {
    return next(error);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const project = await Project.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!project) return res.status(404).json({ message: 'Project not found.' });
    await Task.deleteMany({ user: req.user._id, project: project._id });
    return res.json({ message: 'Project deleted.' });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
