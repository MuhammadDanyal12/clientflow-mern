export interface User {
  id: string;
  name: string;
  email: string;
  businessName: string;
  currency: string;
}

export interface Client {
  _id: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  notes: string;
  createdAt: string;
}

export type ProjectStatus = 'lead' | 'in-progress' | 'review' | 'delivered' | 'paid';
export type Priority = 'low' | 'medium' | 'high';

export interface Project {
  _id: string;
  client: Client | string;
  title: string;
  description: string;
  status: ProjectStatus;
  budget: number;
  deadline: string | null;
  priority: Priority;
  timeSpentMinutes: number;
  createdAt: string;
}

export interface Task {
  _id: string;
  project: string;
  title: string;
  done: boolean;
  dueDate: string | null;
}

export interface InvoiceItem {
  description: string;
  quantity: number;
  rate: number;
}

export type InvoiceStatus = 'draft' | 'sent' | 'paid';
export type EffectiveInvoiceStatus = InvoiceStatus | 'overdue';

export interface Invoice {
  _id: string;
  client: Client | string;
  project: Project | string | null;
  invoiceNumber: string;
  items: InvoiceItem[];
  taxRate: number;
  subtotal: number;
  taxAmount: number;
  total: number;
  issueDate: string;
  dueDate: string;
  paidAt: string | null;
  status: InvoiceStatus;
  effectiveStatus: EffectiveInvoiceStatus;
  notes: string;
}

export interface DashboardData {
  totalClients: number;
  totalProjects: number;
  activeProjects: number;
  totalTimeMinutes: number;
  paidEarnings: number;
  pendingAmount: number;
  overdueAmount: number;
  overdueInvoices: Invoice[];
  upcomingDeadlines: Project[];
  monthlyPaidEarnings: { month: string; earnings: number }[];
  projectStatusCounts: { status: ProjectStatus; count: number }[];
}

export const PROJECT_STATUSES: { value: ProjectStatus; label: string }[] = [
  { value: 'lead', label: 'Lead' },
  { value: 'in-progress', label: 'In Progress' },
  { value: 'review', label: 'Review' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'paid', label: 'Paid' },
];

export const clientName = (client: Client | string): string =>
  typeof client === 'string' ? 'Client' : client.company || client.name;

export const clientId = (client: Client | string): string =>
  typeof client === 'string' ? client : client._id;

export const money = (value: number, currency = 'USD'): string =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(value || 0);

export const formatMinutes = (minutes: number): string => {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hours === 0) return `${mins}m`;
  return mins ? `${hours}h ${mins}m` : `${hours}h`;
};

export const formatDate = (value: string | null): string =>
  value ? new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
