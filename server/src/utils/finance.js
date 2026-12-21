const round2 = (value) => Math.round((Number(value) + Number.EPSILON) * 100) / 100;

/** Totals for invoice line items plus a percentage tax rate. */
function calculateInvoiceTotals(items = [], taxRate = 0) {
  const subtotal = round2(
    items.reduce((sum, item) => sum + Number(item.quantity || 0) * Number(item.rate || 0), 0)
  );
  const taxAmount = round2((subtotal * Number(taxRate || 0)) / 100);
  return { subtotal, taxAmount, total: round2(subtotal + taxAmount) };
}

/** A sent invoice past its due date is effectively overdue. */
function effectiveInvoiceStatus(invoice, now = new Date()) {
  if (invoice.status === 'sent' && invoice.dueDate && new Date(invoice.dueDate) < now) {
    return 'overdue';
  }
  return invoice.status;
}

function withEffectiveStatus(invoice, now = new Date()) {
  const obj = invoice.toObject ? invoice.toObject() : { ...invoice };
  obj.effectiveStatus = effectiveInvoiceStatus(obj, now);
  return obj;
}

/** Paid earnings grouped by month for the last `months` months (oldest first). */
function monthlyPaidEarnings(invoices, months = 6, now = new Date()) {
  const buckets = [];
  for (let i = months - 1; i >= 0; i -= 1) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
    buckets.push({
      key: `${date.getFullYear()}-${date.getMonth()}`,
      month: date.toLocaleString('en-US', { month: 'short' }),
      earnings: 0,
    });
  }
  const byKey = new Map(buckets.map((bucket) => [bucket.key, bucket]));
  for (const invoice of invoices) {
    if (invoice.status !== 'paid') continue;
    const when = new Date(invoice.paidAt || invoice.updatedAt || invoice.issueDate);
    const bucket = byKey.get(`${when.getFullYear()}-${when.getMonth()}`);
    if (bucket) bucket.earnings = round2(bucket.earnings + Number(invoice.total || 0));
  }
  return buckets.map(({ month, earnings }) => ({ month, earnings }));
}

/** Headline numbers for the dashboard. */
function summarize({ clients = [], projects = [], invoices = [] }, now = new Date()) {
  const effective = invoices.map((invoice) => ({
    ...invoice,
    effectiveStatus: effectiveInvoiceStatus(invoice, now),
  }));
  const sumWhere = (predicate) =>
    round2(effective.filter(predicate).reduce((sum, inv) => sum + Number(inv.total || 0), 0));

  const statusCounts = {};
  for (const project of projects) {
    statusCounts[project.status] = (statusCounts[project.status] || 0) + 1;
  }

  const upcomingDeadlines = projects
    .filter((p) => p.deadline && new Date(p.deadline) >= now && p.status !== 'paid')
    .sort((a, b) => new Date(a.deadline) - new Date(b.deadline))
    .slice(0, 5);

  return {
    totalClients: clients.length,
    totalProjects: projects.length,
    activeProjects: projects.filter((p) => ['in-progress', 'review'].includes(p.status)).length,
    totalTimeMinutes: projects.reduce((sum, p) => sum + Number(p.timeSpentMinutes || 0), 0),
    paidEarnings: sumWhere((inv) => inv.status === 'paid'),
    pendingAmount: sumWhere((inv) => inv.effectiveStatus === 'sent'),
    overdueAmount: sumWhere((inv) => inv.effectiveStatus === 'overdue'),
    overdueInvoices: effective.filter((inv) => inv.effectiveStatus === 'overdue'),
    upcomingDeadlines,
    monthlyPaidEarnings: monthlyPaidEarnings(invoices, 6, now),
    projectStatusCounts: Object.entries(statusCounts).map(([status, count]) => ({
      status,
      count,
    })),
  };
}

module.exports = {
  round2,
  calculateInvoiceTotals,
  effectiveInvoiceStatus,
  withEffectiveStatus,
  monthlyPaidEarnings,
  summarize,
};
