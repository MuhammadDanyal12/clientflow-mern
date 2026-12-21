import { useEffect, useMemo, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { DndContext, PointerSensor, useDraggable, useDroppable, useSensor, useSensors } from '@dnd-kit/core';
import type { DragEndEvent } from '@dnd-kit/core';
import api, { errorMessage } from '../api';
import { useAuth } from '../context/AuthContext';
import type { Client, Priority, Project, ProjectStatus, Task } from '../types';
import {
  clientId, clientName, formatDate, formatMinutes, money, PROJECT_STATUSES,
} from '../types';

const priorityBadge: Record<Priority, string> = {
  high: 'bg-red-100 text-red-800',
  medium: 'bg-amber-100 text-amber-800',
  low: 'bg-slate-100 text-slate-700',
};

function Column({ status, label, children }: {
  status: ProjectStatus; label: string; children: ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: status });
  return (
    <section
      ref={setNodeRef}
      className={`min-h-64 rounded-2xl border p-3 transition ${
        isOver ? 'border-indigo-400 bg-indigo-50' : 'border-slate-200 bg-slate-100/70'
      }`}
    >
      <h3 className="mb-3 px-1 text-sm font-bold uppercase tracking-wide text-slate-600">{label}</h3>
      <div className="space-y-3">{children}</div>
    </section>
  );
}

function ProjectCard({ project, currency, onSelect }: {
  project: Project; currency: string; onSelect: (project: Project) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: project._id,
  });
  const style = transform
    ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` }
    : undefined;

  return (
    <article
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      onClick={() => onSelect(project)}
      className={`cursor-grab rounded-xl border border-slate-200 bg-white p-3 shadow-sm active:cursor-grabbing ${
        isDragging ? 'z-10 opacity-80 shadow-lg' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <h4 className="font-semibold leading-snug">{project.title}</h4>
        <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${priorityBadge[project.priority]}`}>
          {project.priority}
        </span>
      </div>
      <p className="mt-1 text-sm text-indigo-700">{clientName(project.client)}</p>
      <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-500">
        <span>{money(project.budget, currency)}</span>
        <span>Due {formatDate(project.deadline)}</span>
        <span>{formatMinutes(project.timeSpentMinutes)} tracked</span>
      </div>
    </article>
  );
}

const emptyForm = {
  client: '', title: '', description: '', status: 'lead' as ProjectStatus,
  budget: '', deadline: '', priority: 'medium' as Priority,
};

export default function Projects() {
  const { user } = useAuth();
  const currency = user?.currency || 'USD';
  const [projects, setProjects] = useState<Project[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState<Project | null>(null);
  const [selected, setSelected] = useState<Project | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [taskTitle, setTaskTitle] = useState('');
  const [minutes, setMinutes] = useState('60');
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<'all' | Priority>('all');
  const [error, setError] = useState('');
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  async function load() {
    const [projectRes, clientRes] = await Promise.all([
      api.get<{ projects: Project[] }>('/projects'),
      api.get<{ clients: Client[] }>('/clients'),
    ]);
    setProjects(projectRes.data.projects);
    setClients(clientRes.data.clients);
    setSelected((prev) =>
      prev ? projectRes.data.projects.find((p) => p._id === prev._id) || null : null
    );
  }

  useEffect(() => {
    load().catch((err) => setError(errorMessage(err)));
  }, []);

  useEffect(() => {
    if (!selected) {
      setTasks([]);
      return;
    }
    api.get<{ tasks: Task[] }>('/tasks', { params: { project: selected._id } })
      .then(({ data }) => setTasks(data.tasks))
      .catch((err) => setError(errorMessage(err)));
  }, [selected?._id]);

  const visible = useMemo(() => {
    const query = search.trim().toLowerCase();
    return projects.filter((project) => {
      if (priorityFilter !== 'all' && project.priority !== priorityFilter) return false;
      if (!query) return true;
      return [project.title, project.description, clientName(project.client)]
        .join(' ').toLowerCase().includes(query);
    });
  }, [projects, search, priorityFilter]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError('');
    const payload = {
      ...form,
      budget: Number(form.budget || 0),
      deadline: form.deadline || null,
    };
    try {
      if (editing) await api.put(`/projects/${editing._id}`, payload);
      else await api.post('/projects', payload);
      setForm(emptyForm);
      setEditing(null);
      await load();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  async function onDragEnd(event: DragEndEvent) {
    const projectId = String(event.active.id);
    const status = event.over?.id as ProjectStatus | undefined;
    if (!status) return;
    const project = projects.find((p) => p._id === projectId);
    if (!project || project.status === status) return;
    setProjects((prev) => prev.map((p) => (p._id === projectId ? { ...p, status } : p)));
    try {
      await api.patch(`/projects/${projectId}/status`, { status });
      await load();
    } catch (err) {
      setError(errorMessage(err));
      await load();
    }
  }

  function startEdit(project: Project) {
    setEditing(project);
    setForm({
      client: clientId(project.client),
      title: project.title,
      description: project.description,
      status: project.status,
      budget: String(project.budget),
      deadline: project.deadline ? project.deadline.slice(0, 10) : '',
      priority: project.priority,
    });
  }

  async function remove(project: Project) {
    if (!window.confirm(`Delete project "${project.title}"?`)) return;
    await api.delete(`/projects/${project._id}`);
    if (selected?._id === project._id) setSelected(null);
    await load();
  }

  async function addTask(event: FormEvent) {
    event.preventDefault();
    if (!selected || !taskTitle.trim()) return;
    await api.post('/tasks', { project: selected._id, title: taskTitle.trim() });
    setTaskTitle('');
    const { data } = await api.get<{ tasks: Task[] }>('/tasks', {
      params: { project: selected._id },
    });
    setTasks(data.tasks);
  }

  async function toggleTask(task: Task) {
    const { data } = await api.patch<{ task: Task }>(`/tasks/${task._id}/toggle`);
    setTasks((prev) => prev.map((t) => (t._id === task._id ? data.task : t)));
  }

  async function deleteTask(task: Task) {
    await api.delete(`/tasks/${task._id}`);
    setTasks((prev) => prev.filter((t) => t._id !== task._id));
  }

  async function logTime(event: FormEvent) {
    event.preventDefault();
    if (!selected) return;
    try {
      await api.post(`/projects/${selected._id}/time`, { minutes: Number(minutes) });
      await load();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  const set = (key: string, value: string) => setForm((prev) => ({ ...prev, [key]: value }));

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">Project pipeline</h1>
          <p className="text-slate-600">Drag cards between columns. Click a card for tasks and time tracking.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <input className="input w-56" placeholder="Search projects…" value={search}
            onChange={(e) => setSearch(e.target.value)} />
          <select className="input w-40" value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as 'all' | Priority)}>
            <option value="all">All priorities</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>
      </div>

      {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <div className="grid gap-6 xl:grid-cols-[320px_1fr]">
        <div className="space-y-6">
          <form onSubmit={submit} className="card space-y-3">
            <h2 className="text-lg font-semibold">{editing ? 'Edit project' : 'New project'}</h2>
            <select className="input" required value={form.client}
              onChange={(e) => set('client', e.target.value)}>
              <option value="">Choose a client…</option>
              {clients.map((client) => (
                <option key={client._id} value={client._id}>
                  {client.company || client.name}
                </option>
              ))}
            </select>
            {clients.length === 0 && (
              <p className="text-sm text-amber-700">Add a client first on the Clients page.</p>
            )}
            <input className="input" placeholder="Project title" required value={form.title}
              onChange={(e) => set('title', e.target.value)} />
            <textarea className="input" placeholder="Description" rows={3} value={form.description}
              onChange={(e) => set('description', e.target.value)} />
            <div className="grid grid-cols-2 gap-3">
              <label className="text-sm text-slate-600">Budget
                <input className="input mt-1" type="number" min="0" step="0.01" value={form.budget}
                  onChange={(e) => set('budget', e.target.value)} />
              </label>
              <label className="text-sm text-slate-600">Deadline
                <input className="input mt-1" type="date" value={form.deadline}
                  onChange={(e) => set('deadline', e.target.value)} />
              </label>
              <label className="text-sm text-slate-600">Status
                <select className="input mt-1" value={form.status}
                  onChange={(e) => set('status', e.target.value)}>
                  {PROJECT_STATUSES.map((status) => (
                    <option key={status.value} value={status.value}>{status.label}</option>
                  ))}
                </select>
              </label>
              <label className="text-sm text-slate-600">Priority
                <select className="input mt-1" value={form.priority}
                  onChange={(e) => set('priority', e.target.value)}>
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </label>
            </div>
            <div className="flex gap-2">
              <button className="btn" type="submit">{editing ? 'Save changes' : 'Add project'}</button>
              {editing && (
                <button className="btn-secondary" type="button"
                  onClick={() => { setEditing(null); setForm(emptyForm); }}>
                  Cancel
                </button>
              )}
            </div>
          </form>

          {selected && (
            <section className="card space-y-4">
              <div>
                <h2 className="text-lg font-semibold">{selected.title}</h2>
                <p className="text-sm text-slate-600">
                  {clientName(selected.client)} · {money(selected.budget, currency)} ·{' '}
                  {formatMinutes(selected.timeSpentMinutes)} tracked
                </p>
                {selected.description && <p className="mt-1 text-sm text-slate-500">{selected.description}</p>}
                <div className="mt-2 flex gap-3 text-sm">
                  <button className="font-medium text-indigo-700" onClick={() => startEdit(selected)}>Edit</button>
                  <button className="font-medium text-red-600" onClick={() => remove(selected)}>Delete</button>
                </div>
              </div>

              <form onSubmit={logTime} className="flex gap-2">
                <input className="input" type="number" min="1" max="1440" value={minutes}
                  onChange={(e) => setMinutes(e.target.value)} aria-label="Minutes worked" />
                <button className="btn shrink-0" type="submit">Log time</button>
              </form>

              <div>
                <h3 className="mb-2 font-semibold">Tasks</h3>
                <form onSubmit={addTask} className="mb-3 flex gap-2">
                  <input className="input" placeholder="New task…" value={taskTitle}
                    onChange={(e) => setTaskTitle(e.target.value)} />
                  <button className="btn shrink-0" type="submit">Add</button>
                </form>
                <ul className="space-y-2">
                  {tasks.map((task) => (
                    <li key={task._id} className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2">
                      <input type="checkbox" checked={task.done} onChange={() => toggleTask(task)} />
                      <span className={task.done ? 'flex-1 text-slate-400 line-through' : 'flex-1'}>
                        {task.title}
                      </span>
                      <button className="text-sm font-medium text-red-600" onClick={() => deleteTask(task)}>
                        Delete
                      </button>
                    </li>
                  ))}
                </ul>
                {tasks.length === 0 && <p className="text-sm text-slate-500">No tasks yet for this project.</p>}
              </div>
            </section>
          )}
        </div>

        <DndContext sensors={sensors} onDragEnd={onDragEnd}>
          <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-5">
            {PROJECT_STATUSES.map((status) => (
              <Column key={status.value} status={status.value} label={status.label}>
                {visible
                  .filter((project) => project.status === status.value)
                  .map((project) => (
                    <ProjectCard key={project._id} project={project} currency={currency}
                      onSelect={setSelected} />
                  ))}
              </Column>
            ))}
          </div>
        </DndContext>
      </div>
    </main>
  );
}
