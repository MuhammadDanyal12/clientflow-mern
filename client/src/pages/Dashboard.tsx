import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar, BarChart, CartesianGrid, Cell, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import api, { errorMessage } from '../api';
import { useAuth } from '../context/AuthContext';
import type { DashboardData } from '../types';
import { clientName, formatDate, formatMinutes, money, PROJECT_STATUSES } from '../types';

const COLORS = ['#94a3b8', '#6c63ff', '#f59e0b', '#00d4ff', '#16a34a'];

function Stat({ label, value, accent }: { label: string; value: string; accent?: string }) {
  return (
    <div className="card">
      <p className="text-sm text-slate-500">{label}</p>
      <p className={`mt-1 text-3xl font-bold ${accent || ''}`}>{value}</p>
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState('');
  const currency = user?.currency || 'USD';

  useEffect(() => {
    api.get<DashboardData>('/dashboard')
      .then(({ data: result }) => setData(result))
      .catch((err) => setError(errorMessage(err)));
  }, []);

  if (error) return <p className="mx-auto max-w-7xl px-4 py-8 text-red-700">{error}</p>;
  if (!data) return <p className="p-8 text-center text-slate-500">Loading dashboard…</p>;

  const pieData = PROJECT_STATUSES.map((status, index) => ({
    name: status.label,
    value: data.projectStatusCounts.find((row) => row.status === status.value)?.count || 0,
    fill: COLORS[index],
  })).filter((row) => row.value > 0);

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">Assalam-o-Alaikum, {user?.name.split(' ')[0]}</h1>
          <p className="text-slate-600">Here is your freelance business at a glance.</p>
        </div>
        <Link to="/projects" className="btn">Open project board</Link>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Paid earnings" value={money(data.paidEarnings, currency)} accent="text-emerald-600" />
        <Stat label="Pending payments" value={money(data.pendingAmount, currency)} accent="text-indigo-600" />
        <Stat label="Overdue" value={money(data.overdueAmount, currency)} accent="text-red-600" />
        <Stat label="Active projects" value={`${data.activeProjects}/${data.totalProjects}`} />
        <Stat label="Clients" value={String(data.totalClients)} />
        <Stat label="Time tracked" value={formatMinutes(data.totalTimeMinutes)} />
        <Stat label="Overdue invoices" value={String(data.overdueInvoices.length)} accent="text-red-600" />
        <Stat label="Upcoming deadlines" value={String(data.upcomingDeadlines.length)} />
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <div className="card lg:col-span-2">
          <h2 className="mb-4 text-lg font-semibold">Monthly paid earnings</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.monthlyPaidEarnings}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip formatter={(value) => money(Number(value), currency)} />
                <Bar dataKey="earnings" fill="#6c63ff" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="card">
          <h2 className="mb-4 text-lg font-semibold">Projects by status</h2>
          {pieData.length ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={pieData} dataKey="value" nameKey="name" outerRadius={85} label>
                    {pieData.map((row) => <Cell key={row.name} fill={row.fill} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-slate-500">Add your first project to see the pipeline chart.</p>
          )}
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="card">
          <h2 className="mb-3 text-lg font-semibold">Upcoming deadlines</h2>
          {data.upcomingDeadlines.length === 0 ? (
            <p className="text-slate-500">No upcoming deadlines. Nice and calm.</p>
          ) : (
            <ul className="space-y-2">
              {data.upcomingDeadlines.map((project) => (
                <li key={project._id} className="flex justify-between rounded-lg bg-slate-50 px-3 py-2">
                  <span><strong>{project.title}</strong> · {clientName(project.client)}</span>
                  <span className="font-medium text-indigo-700">{formatDate(project.deadline)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="card">
          <h2 className="mb-3 text-lg font-semibold">Overdue invoices</h2>
          {data.overdueInvoices.length === 0 ? (
            <p className="text-slate-500">Nothing overdue. Great cash flow.</p>
          ) : (
            <ul className="space-y-2">
              {data.overdueInvoices.map((invoice) => (
                <li key={invoice._id} className="flex justify-between rounded-lg bg-red-50 px-3 py-2">
                  <span><strong>{invoice.invoiceNumber}</strong> · {clientName(invoice.client)}</span>
                  <span className="font-medium text-red-700">
                    {money(invoice.total, currency)} · due {formatDate(invoice.dueDate)}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <Link to="/invoices" className="btn mt-4">Manage invoices</Link>
        </div>
      </section>
    </main>
  );
}
