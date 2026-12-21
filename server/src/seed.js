require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');
const Client = require('./models/Client');
const Project = require('./models/Project');
const Task = require('./models/Task');
const Invoice = require('./models/Invoice');
const { calculateInvoiceTotals } = require('./utils/finance');

const daysFromNow = (days) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date;
};

async function seed() {
  await connectDB();
  const email = 'demo@clientflow.dev';
  const existing = await User.findOne({ email });
  if (existing) {
    await Promise.all([
      Client.deleteMany({ user: existing._id }),
      Project.deleteMany({ user: existing._id }),
      Task.deleteMany({ user: existing._id }),
      Invoice.deleteMany({ user: existing._id }),
    ]);
    await existing.deleteOne();
  }

  const user = await User.create({
    name: 'Muhammad Danyal',
    email,
    password: 'demo1234',
    businessName: 'Danyal Dev Studio',
    currency: 'USD',
  });

  const [ahmed, sara, bilal] = await Client.create([
    {
      user: user._id, name: 'Ahmed Khan', email: 'ahmed@example.com',
      phone: '+92 300 0000001', company: 'Khan Traders',
      notes: 'Prefers WhatsApp updates. Pays on time.',
    },
    {
      user: user._id, name: 'Sara Malik', email: 'sara@example.com',
      phone: '+92 300 0000002', company: 'Bloom Boutique',
      notes: 'Wants a modern, mobile-first store.',
    },
    {
      user: user._id, name: 'Bilal Ahmed', email: 'bilal@example.com',
      phone: '+92 300 0000003', company: 'FitTrack Gym',
      notes: 'Interested in a booking system next quarter.',
    },
  ]);

  const [store, portfolio, booking, landing] = await Project.create([
    {
      user: user._id, client: sara._id, title: 'Bloom Boutique Online Store',
      description: 'MERN e-commerce store with product catalog and checkout.',
      status: 'in-progress', budget: 850, deadline: daysFromNow(12),
      priority: 'high', timeSpentMinutes: 1320,
    },
    {
      user: user._id, client: ahmed._id, title: 'Khan Traders Company Website',
      description: 'Modern company website with services and contact forms.',
      status: 'review', budget: 450, deadline: daysFromNow(4),
      priority: 'medium', timeSpentMinutes: 780,
    },
    {
      user: user._id, client: bilal._id, title: 'FitTrack Class Booking System',
      description: 'Member login, class schedule, and trainer dashboard.',
      status: 'lead', budget: 1200, deadline: daysFromNow(35),
      priority: 'medium', timeSpentMinutes: 0,
    },
    {
      user: user._id, client: ahmed._id, title: 'Ramadan Sale Landing Page',
      description: 'Animated landing page for a seasonal campaign.',
      status: 'paid', budget: 250, deadline: daysFromNow(-20),
      priority: 'low', timeSpentMinutes: 420,
    },
  ]);

  await Task.create([
    { user: user._id, project: store._id, title: 'Design product listing page', done: true },
    { user: user._id, project: store._id, title: 'Build cart and checkout flow', dueDate: daysFromNow(5) },
    { user: user._id, project: store._id, title: 'Connect payment gateway', dueDate: daysFromNow(9) },
    { user: user._id, project: portfolio._id, title: 'Collect client feedback', dueDate: daysFromNow(2) },
    { user: user._id, project: portfolio._id, title: 'Final deployment', dueDate: daysFromNow(4) },
  ]);

  const invoiceData = [
    {
      client: ahmed._id, project: landing._id, invoiceNumber: 'INV-1001',
      items: [{ description: 'Landing page design and development', quantity: 1, rate: 250 }],
      taxRate: 0, status: 'paid', issueDate: daysFromNow(-25),
      dueDate: daysFromNow(-18), paidAt: daysFromNow(-16),
    },
    {
      client: sara._id, project: store._id, invoiceNumber: 'INV-1002',
      items: [
        { description: 'Online store — first milestone', quantity: 1, rate: 400 },
        { description: 'Product photography setup', quantity: 2, rate: 25 },
      ],
      taxRate: 5, status: 'sent', issueDate: daysFromNow(-3), dueDate: daysFromNow(11),
    },
    {
      client: ahmed._id, project: portfolio._id, invoiceNumber: 'INV-1003',
      items: [{ description: 'Company website — final payment', quantity: 1, rate: 225 }],
      taxRate: 0, status: 'sent', issueDate: daysFromNow(-16), dueDate: daysFromNow(-2),
    },
  ];

  for (const data of invoiceData) {
    await Invoice.create({
      ...data,
      ...calculateInvoiceTotals(data.items, data.taxRate),
      user: user._id,
    });
  }

  console.log('Seed complete. Login: demo@clientflow.dev / demo1234');
  await mongoose.disconnect();
}

seed().catch(async (error) => {
  console.error(error);
  await mongoose.disconnect();
  process.exit(1);
});
