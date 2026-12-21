import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { jsPDF } from 'jspdf';
import api, { errorMessage } from '../api';
import { useAuth } from '../context/AuthContext';
import type {
  Client, EffectiveInvoiceStatus, Invoice, InvoiceItem, InvoiceStatus, Project,
} from '../types';
import { clientId, clientName, formatDate, money } from '../types';

const statusBadge: Record<EffectiveInvoiceStatus, string> = {
  draft: 'bg-slate-100 text-slate-700',
  sent: 'bg-indigo-100 text-indigo-800',
  paid: 'bg-emerald-100 text-emerald-800',
  overdue: 'bg-red-100 text-red-800',
};

const emptyItem = (): InvoiceItem => ({ description: '', quantity: 1, rate: 0 });

export default function Invoices() {
  const { user } = useAuth();
  const currency = user?.currency || 'USD';
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [editing, setEditing] = useState<Invoice | null>(null);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    client: '', project: '', invoiceNumber: '', taxRate: '0',
    dueDate: '', status: 'draft' as InvoiceStatus, notes: '',
  });
  const [items, setItems] = useState<InvoiceItem[]>([emptyItem()]);

  async function load() {
    const [invoiceRes, clientRes, projectRes] = await Promise.all([
      api.get<{ invoices: Invoice[] }>('/invoices'),
      api.get<{ clients: Client[] }>('/clients'),
      api.get<{ projects: Project[] }>('/projects'),
    ]);
    setInvoices(invoiceRes.data.invoices);
    setClients(clientRes.data.clients);
    setProjects(projectRes.data.projects);
  }

  useEffect(() => {
    load().catch((err) => setError(errorMessage(err)));
  }, []);

  const preview = useMemo(() => {
    const subtotal = items.reduce((sum, item) => sum + item.quantity * item.rate, 0);
    const tax = (subtotal * Number(form.taxRate || 0)) / 100;
    return { subtotal, tax, total: subtotal + tax };
  }, [items, form.taxRate]);

  const clientProjects = useMemo(
    () => projects.filter((project) => !form.client || clientId(project.client) === form.client),
    [projects, form.client]
  );

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError('');
    const payload = {
      client: form.client,
      project: form.project || null,
      invoiceNumber: form.invoiceNumber,
      items,
      taxRate: Number(form.taxRate || 0),
      dueDate: form.dueDate,
      status: form.status,
      notes: form.notes,
    };
    try {
      if (editing) await api.put(`/invoices/${editing._id}`, payload);
      else await api.post('/invoices', payload);
      resetForm();
      await load();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  function resetForm() {
    setEditing(null);
    setItems([emptyItem()]);
    setForm({
      client: '', project: '', invoiceNumber: '', taxRate: '0',
      dueDate: '', status: 'draft', notes: '',
    });
  }

  function startEdit(invoice: Invoice) {
    setEditing(invoice);
    setItems(invoice.items.map((item) => ({ ...item })));
    setForm({
      client: clientId(invoice.client),
      project: invoice.project
        ? typeof invoice.project === 'string' ? invoice.project : invoice.project._id
        : '',
      invoiceNumber: invoice.invoiceNumber,
      taxRate: String(invoice.taxRate),
      dueDate: invoice.dueDate.slice(0, 10),
      status: invoice.status,
      notes: invoice.notes,
    });
  }

  async function markPaid(invoice: Invoice) {
    await api.put(`/invoices/${invoice._id}`, { status: 'paid' });
    await load();
  }

  async function remove(invoice: Invoice) {
    if (!window.confirm(`Delete invoice ${invoice.invoiceNumber}?`)) return;
    await api.delete(`/invoices/${invoice._id}`);
    await load();
  }

  function downloadPdf(invoice: Invoice) {
    const doc = new jsPDF();
    const business = user?.businessName || user?.name || 'Freelancer';
    doc.setFillColor(15, 23, 42);
    doc.rect(0, 0, 210, 38, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(24);
    doc.text('INVOICE', 14, 18);
    doc.setFontSize(12);
    doc.text(business, 14, 28);
    doc.text(invoice.invoiceNumber, 196, 18, { align: 'right' });
    doc.text(invoice.effectiveStatus.toUpperCase(), 196, 28, { align: 'right' });

    doc.setTextColor(30, 41, 59);
    doc.setFontSize(12);
    doc.text(`Billed to: ${clientName(invoice.client)}`, 14, 52);
    if (typeof invoice.client !== 'string' && invoice.client.email) {
      doc.text(invoice.client.email, 14, 59);
    }
    doc.text(`Issue date: ${formatDate(invoice.issueDate)}`, 14, 68);
    doc.text(`Due date: ${formatDate(invoice.dueDate)}`, 14, 75);

    let y = 90;
    doc.setFont('helvetica', 'bold');
    doc.text('Description', 14, y);
    doc.text('Qty', 130, y);
    doc.text('Rate', 150, y);
    doc.text('Amount', 196, y, { align: 'right' });
    doc.setFont('helvetica', 'normal');
    y += 4;
    doc.line(14, y, 196, y);
    for (const item of invoice.items) {
      y += 9;
      doc.text(item.description, 14, y);
      doc.text(String(item.quantity), 130, y);
      doc.text(money(item.rate, currency), 150, y);
      doc.text(money(item.quantity * item.rate, currency), 196, y, { align: 'right' });
    }
    y += 14;
    doc.text(`Subtotal: ${money(invoice.subtotal, currency)}`, 196, y, { align: 'right' });
    y += 8;
    doc.text(`Tax (${invoice.taxRate}%): ${money(invoice.taxAmount, currency)}`, 196, y, { align: 'right' });
    y += 10;
    doc.setFontSize(15);
    doc.setFont('helvetica', 'bold');
    doc.text(`Total: ${money(invoice.total, currency)}`, 196, y, { align: 'right' });
    if (invoice.notes) {
      doc.setFontSize(11);
      doc.setFont('helvetica', 'normal');
      doc.text(invoice.notes, 14, y + 16);
    }
    doc.save(`${invoice.invoiceNumber}.pdf`);
  }

  const set = (key: string, value: string) => setForm((prev) => ({ ...prev, [key]: value }));
  const setItem = (index: number, patch: Partial<InvoiceItem>) =>
    setItems((prev) => prev.map((item, i) => (i === index ? { ...item, ...patch } : item)));

  return (
    <main className="mx-auto grid max-w-7xl gap-6 px-4 py-8 xl:grid-cols-[420px_1fr]">
      <form onSubmit={submit} className="card h-fit space-y-3">
        <h1 className="text-xl font-bold">{editing ? 'Edit invoice' : 'Create invoice'}</h1>
        {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <div className="grid grid-cols-2 gap-3">
          <input className="input" placeholder="Invoice no. e.g. INV-1004" required
            value={form.invoiceNumber} onChange={(e) => set('invoiceNumber', e.target.value)} />
          <select className="input" value={form.status}
            onChange={(e) => set('status', e.target.value)}>
            <option value="draft">Draft</option>
            <option value="sent">Sent</option>
            <option value="paid">Paid</option>
          </select>
        </div>
        <select className="input" required value={form.client}
          onChange={(e) => setForm((prev) => ({ ...prev, client: e.target.value, project: '' }))}>
          <option value="">Choose a client…</option>
          {clients.map((client) => (
            <option key={client._id} value={client._id}>{client.company || client.name}</option>
          ))}
        </select>
        <select className="input" value={form.project}
          onChange={(e) => set('project', e.target.value)}>
          <option value="">Project (optional)</option>
          {clientProjects.map((project) => (
            <option key={project._id} value={project._id}>{project.title}</option>
          ))}
        </select>

        <div className="space-y-2">
          <p className="text-sm font-semibold">Items</p>
          {items.map((item, index) => (
            <div key={index} className="grid grid-cols-[1fr_64px_88px_32px] gap-2">
              <input className="input" placeholder="Description" required value={item.description}
                onChange={(e) => setItem(index, { description: e.target.value })} />
              <input className="input" type="number" min="0.01" step="0.01" value={item.quantity}
                onChange={(e) => setItem(index, { quantity: Number(e.target.value) })}
                aria-label="Quantity" />
              <input className="input" type="number" min="0" step="0.01" value={item.rate}
                onChange={(e) => setItem(index, { rate: Number(e.target.value) })}
                aria-label="Rate" />
              <button type="button" className="font-bold text-red-600"
                onClick={() => setItems((prev) => prev.filter((_, i) => i !== index))}
                disabled={items.length === 1} aria-label="Remove item">
                ×
              </button>
            </div>
          ))}
          <button type="button" className="text-sm font-medium text-indigo-700"
            onClick={() => setItems((prev) => [...prev, emptyItem()])}>
            + Add item
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="text-sm text-slate-600">Tax %
            <input className="input mt-1" type="number" min="0" max="100" step="0.01"
              value={form.taxRate} onChange={(e) => set('taxRate', e.target.value)} />
          </label>
          <label className="text-sm text-slate-600">Due date
            <input className="input mt-1" type="date" required value={form.dueDate}
              onChange={(e) => set('dueDate', e.target.value)} />
          </label>
        </div>
        <textarea className="input" placeholder="Notes / payment instructions" rows={2}
          value={form.notes} onChange={(e) => set('notes', e.target.value)} />
        <div className="rounded-xl bg-slate-50 p-3 text-sm">
          <p className="flex justify-between"><span>Subtotal</span><span>{money(preview.subtotal, currency)}</span></p>
          <p className="flex justify-between"><span>Tax</span><span>{money(preview.tax, currency)}</span></p>
          <p className="flex justify-between text-base font-bold">
            <span>Total</span><span>{money(preview.total, currency)}</span>
          </p>
        </div>
        <div className="flex gap-2">
          <button className="btn" type="submit">{editing ? 'Save invoice' : 'Create invoice'}</button>
          {editing && (
            <button className="btn-secondary" type="button" onClick={resetForm}>Cancel</button>
          )}
        </div>
      </form>

      <section className="card h-fit overflow-x-auto">
        <h2 className="mb-4 text-xl font-bold">Invoices ({invoices.length})</h2>
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b text-slate-500">
              <th className="py-2">Invoice</th><th>Client</th><th>Due</th>
              <th>Total</th><th>Status</th><th />
            </tr>
          </thead>
          <tbody>
            {invoices.map((invoice) => (
              <tr key={invoice._id} className="border-b last:border-0">
                <td className="py-3 font-semibold">{invoice.invoiceNumber}</td>
                <td>{clientName(invoice.client)}</td>
                <td>{formatDate(invoice.dueDate)}</td>
                <td className="font-semibold">{money(invoice.total, currency)}</td>
                <td>
                  <span className={`rounded-full px-2 py-1 text-xs font-medium ${statusBadge[invoice.effectiveStatus]}`}>
                    {invoice.effectiveStatus}
                  </span>
                </td>
                <td className="whitespace-nowrap text-right">
                  <button className="mr-2 font-medium text-indigo-700" onClick={() => downloadPdf(invoice)}>
                    PDF
                  </button>
                  {invoice.status !== 'paid' && (
                    <button className="mr-2 font-medium text-emerald-700" onClick={() => markPaid(invoice)}>
                      Mark paid
                    </button>
                  )}
                  <button className="mr-2 font-medium text-indigo-700" onClick={() => startEdit(invoice)}>
                    Edit
                  </button>
                  <button className="font-medium text-red-600" onClick={() => remove(invoice)}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {invoices.length === 0 && (
          <p className="py-6 text-slate-500">No invoices yet. Create your first invoice.</p>
        )}
      </section>
    </main>
  );
}
