const test = require('node:test');
const assert = require('node:assert/strict');
const {
  calculateInvoiceTotals,
  effectiveInvoiceStatus,
  monthlyPaidEarnings,
  summarize,
} = require('./finance');

test('invoice totals include quantity, rate and tax', () => {
  const totals = calculateInvoiceTotals(
    [
      { description: 'Website', quantity: 1, rate: 500 },
      { description: 'Hosting setup', quantity: 2, rate: 25 },
    ],
    10
  );
  assert.deepEqual(totals, { subtotal: 550, taxAmount: 55, total: 605 });
});

test('sent invoice past due date is overdue, paid is not', () => {
  const now = new Date('2026-12-21T00:00:00Z');
  assert.equal(
    effectiveInvoiceStatus({ status: 'sent', dueDate: '2026-12-01' }, now),
    'overdue'
  );
  assert.equal(
    effectiveInvoiceStatus({ status: 'paid', dueDate: '2026-12-01' }, now),
    'paid'
  );
  assert.equal(
    effectiveInvoiceStatus({ status: 'sent', dueDate: '2027-01-01' }, now),
    'sent'
  );
});

test('monthly paid earnings only counts paid invoices in range', () => {
  const now = new Date('2026-12-21T00:00:00Z');
  const result = monthlyPaidEarnings(
    [
      { status: 'paid', total: 300, paidAt: '2026-12-05' },
      { status: 'paid', total: 200, paidAt: '2026-11-10' },
      { status: 'sent', total: 999, paidAt: '2026-12-05' },
      { status: 'paid', total: 999, paidAt: '2025-01-05' },
    ],
    6,
    now
  );
  assert.equal(result.length, 6);
  assert.equal(result[5].earnings, 300);
  assert.equal(result[4].earnings, 200);
});

test('dashboard summary separates paid, pending and overdue money', () => {
  const now = new Date('2026-12-21T00:00:00Z');
  const summary = summarize(
    {
      clients: [{}, {}],
      projects: [
        { status: 'in-progress', timeSpentMinutes: 120, deadline: '2026-12-28' },
        { status: 'paid', timeSpentMinutes: 60, deadline: '2026-12-01' },
      ],
      invoices: [
        { status: 'paid', total: 500, dueDate: '2026-12-01', paidAt: '2026-12-02' },
        { status: 'sent', total: 150, dueDate: '2027-01-05' },
        { status: 'sent', total: 75, dueDate: '2026-12-10' },
      ],
    },
    now
  );
  assert.equal(summary.totalClients, 2);
  assert.equal(summary.activeProjects, 1);
  assert.equal(summary.totalTimeMinutes, 180);
  assert.equal(summary.paidEarnings, 500);
  assert.equal(summary.pendingAmount, 150);
  assert.equal(summary.overdueAmount, 75);
  assert.equal(summary.upcomingDeadlines.length, 1);
});
