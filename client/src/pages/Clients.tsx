import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import api, { errorMessage } from '../api';
import type { Client } from '../types';

const empty = { name: '', email: '', phone: '', company: '', notes: '' };

export default function Clients() {
  const [clients, setClients] = useState<Client[]>([]);
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState<Client | null>(null);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');

  async function load() {
    const { data } = await api.get<{ clients: Client[] }>('/clients');
    setClients(data.clients);
  }

  useEffect(() => {
    load().catch((err) => setError(errorMessage(err)));
  }, []);

  const visible = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return clients;
    return clients.filter((client) =>
      [client.name, client.company, client.email, client.phone]
        .join(' ').toLowerCase().includes(query)
    );
  }, [clients, search]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError('');
    try {
      if (editing) await api.put(`/clients/${editing._id}`, form);
      else await api.post('/clients', form);
      setForm(empty);
      setEditing(null);
      await load();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  async function remove(client: Client) {
    if (!window.confirm(`Delete ${client.name} and their projects/invoices?`)) return;
    await api.delete(`/clients/${client._id}`);
    await load();
  }

  const set = (key: string, value: string) => setForm((prev) => ({ ...prev, [key]: value }));

  return (
    <main className="mx-auto grid max-w-7xl gap-6 px-4 py-8 lg:grid-cols-[360px_1fr]">
      <form onSubmit={submit} className="card h-fit space-y-3">
        <h1 className="text-xl font-bold">{editing ? 'Edit client' : 'Add client'}</h1>
        {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <input className="input" placeholder="Client name" required value={form.name}
          onChange={(e) => set('name', e.target.value)} />
        <input className="input" placeholder="Company" value={form.company}
          onChange={(e) => set('company', e.target.value)} />
        <input className="input" type="email" placeholder="Email" value={form.email}
          onChange={(e) => set('email', e.target.value)} />
        <input className="input" placeholder="Phone / WhatsApp" value={form.phone}
          onChange={(e) => set('phone', e.target.value)} />
        <textarea className="input" placeholder="Notes" rows={3} value={form.notes}
          onChange={(e) => set('notes', e.target.value)} />
        <div className="flex gap-2">
          <button className="btn" type="submit">{editing ? 'Save changes' : 'Add client'}</button>
          {editing && (
            <button className="btn-secondary" type="button"
              onClick={() => { setEditing(null); setForm(empty); }}>
              Cancel
            </button>
          )}
        </div>
      </form>

      <section className="card h-fit">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold">My clients ({visible.length})</h2>
          <input className="input max-w-xs" placeholder="Search clients…" value={search}
            onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {visible.map((client) => (
            <article key={client._id} className="rounded-xl border border-slate-200 p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-semibold">{client.name}</h3>
                  <p className="text-sm font-medium text-indigo-700">{client.company || '—'}</p>
                </div>
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-100 font-bold text-indigo-700">
                  {client.name.charAt(0).toUpperCase()}
                </span>
              </div>
              <p className="mt-2 text-sm text-slate-600">{client.email || 'No email'}</p>
              <p className="text-sm text-slate-600">{client.phone || 'No phone'}</p>
              {client.notes && <p className="mt-2 text-sm text-slate-500">{client.notes}</p>}
              <div className="mt-3 flex gap-3 text-sm">
                <button className="font-medium text-indigo-700"
                  onClick={() => {
                    setEditing(client);
                    setForm({
                      name: client.name, email: client.email, phone: client.phone,
                      company: client.company, notes: client.notes,
                    });
                  }}>
                  Edit
                </button>
                <button className="font-medium text-red-600" onClick={() => remove(client)}>
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
        {visible.length === 0 && <p className="py-6 text-slate-500">No clients found. Add your first client.</p>}
      </section>
    </main>
  );
}
