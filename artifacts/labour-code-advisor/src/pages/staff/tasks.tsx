import { useState, type FormEvent } from 'react';
import { cn } from '@/lib/utils';
import { useSearch } from 'wouter';
import { addDays, due, iso, num, overdue, short, taskOpen, text, useSave, weekStart, weekday, type Rec, type StaffData } from './data';
import { Chip, Nothing, Pill, Title } from './ui';

const columns = [['todo', 'To do'], ['in_progress', 'In progress'], ['done', 'Done']] as const;

function when(task: Rec): [string, string] {
  if (task.status === 'done') {
    const done = text(task.data.completedAt, task.updatedAt);
    return [`Done ${short(done)}${num(task.data.hours) ? ` · ${num(task.data.hours)} h` : ''}`, 'text-[#1f7a45]'];
  }
  if (!due(task)) return ['No due date', 'text-[#6b7d8d]'];
  if (overdue(task)) return [`Overdue · ${short(due(task))}`, 'text-[#a11d1d]'];
  if (due(task) === iso()) return ['Due today', 'text-[#96560b]'];
  return [`Due ${weekday(due(task))} ${short(due(task))}`, 'text-[#6b7d8d]'];
}

export function TasksPage({ data }: { data: StaffData }) {
  const searchTerm = (new URLSearchParams(useSearch()).get('search') ?? '').toLocaleLowerCase();
  const save = useSave();
  const [view, setView] = useState<'board' | 'list'>('board');
  const [filter, setFilter] = useState<'all' | 'overdue' | 'today' | 'week'>('all');
  const [clientId, setClientId] = useState('');
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ title: '', clientId: '', dueAt: iso() });
  const monday = weekStart();

  const tasks = data.tasks
    .filter((task) => task.status !== 'cancelled' && (!searchTerm || task.title.toLocaleLowerCase().includes(searchTerm)) && (!clientId || String(task.clientId) === clientId))
    .filter((task) => filter === 'all' || (filter === 'overdue' ? overdue(task) : filter === 'today' ? due(task) === iso() : due(task) >= monday && due(task) <= addDays(monday, 6)))
    .sort((a, b) => due(a).localeCompare(due(b)));
  const clientName = (id: number | null) => data.clients.find((client) => client.id === id)?.title ?? 'Internal';

  const action = (task: Rec) => {
    const [label, changes] = task.status === 'todo' ? ['Start', { status: 'in_progress' }]
      : task.status === 'in_progress' ? ['Mark done', { status: 'done', data: { completedAt: iso() } }]
        : ['Reopen', { status: 'todo', data: { completedAt: null } }];
    return <button type="button" className="sw-button !min-h-8" disabled={save.busy} onClick={() => save.patch(task, changes)} data-testid={`button-task-action-${task.id}`}>{label}</button>;
  };

  const add = (event: FormEvent) => {
    event.preventDefault();
    save.add({ kind: 'task', title: form.title.trim(), status: 'todo', clientId: form.clientId ? Number(form.clientId) : null, data: { dueAt: form.dueAt } }, () => {
      setForm({ title: '', clientId: '', dueAt: iso() });
      setAdding(false);
    });
  };

  return (
    <>
      <Title title="My tasks" sub={`${data.tasks.filter(taskOpen).length} open · ${data.tasks.filter((task) => taskOpen(task) && due(task) === iso()).length} due today · ${data.tasks.filter(overdue).length} overdue · assigned to you`}>
        <div className="flex rounded-lg border border-[#d7dfe5] bg-white p-1">
          {(['board', 'list'] as const).map((value) => <button key={value} type="button" aria-pressed={view === value} onClick={() => setView(value)} className={cn('rounded-md px-3 py-1.5 text-[11.5px] font-bold capitalize', view === value ? 'bg-navy text-white' : 'text-[#41576b]')}>{value}</button>)}
        </div>
        <button type="button" className="sw-button sw-button-primary" onClick={() => setAdding(!adding)}>+ Add my task</button>
      </Title>

      {adding && (
        <form onSubmit={add} className="sw-panel mb-4 grid gap-2 p-4 sm:grid-cols-[1fr_200px_160px_auto]">
          <input required aria-label="Task" placeholder="What needs doing?" className="sw-field" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <select aria-label="Client" className="sw-field" value={form.clientId} onChange={(e) => setForm({ ...form, clientId: e.target.value })}><option value="">Internal</option>{data.clients.map((client) => <option key={client.id} value={client.id}>{client.title}</option>)}</select>
          <input required type="date" aria-label="Due date" className="sw-field" value={form.dueAt} onChange={(e) => setForm({ ...form, dueAt: e.target.value })} />
          <button type="submit" className="sw-button sw-button-primary" disabled={save.busy}>Add task</button>
        </form>
      )}

      <div className="mb-3 flex flex-wrap items-center gap-2">
        {([['all', 'All'], ['overdue', 'Overdue'], ['today', 'Due today'], ['week', 'This week']] as const).map(([value, label]) => <Pill key={value} active={filter === value} onClick={() => setFilter(value)}>{label}</Pill>)}
        <select aria-label="Filter by client" className="sw-field !w-auto" value={clientId} onChange={(e) => setClientId(e.target.value)}><option value="">All my clients</option>{data.clients.map((client) => <option key={client.id} value={client.id}>{client.title}</option>)}</select>
      </div>

      {view === 'board' ? (
        <div className="grid items-start gap-3 md:grid-cols-3">
          {columns.map(([status, heading]) => {
            const group = tasks.filter((task) => task.status === status);
            return (
              <section key={status} className="rounded-xl bg-[#e9eef2] p-2.5">
                <div className="mb-2 flex justify-between px-1"><h2 className="text-[13px] font-bold text-navy">{heading}</h2><span className="rounded-full bg-white px-2 text-[11px] font-bold">{group.length}</span></div>
                <div className="space-y-2">
                  {group.map((task) => {
                    const [label, tone] = when(task);
                    return (
                      <article key={task.id} className="sw-panel p-3" data-testid={`card-task-${task.id}`}>
                        <div className="mb-1.5 flex gap-1.5">{task.data.category ? <Chip>{text(task.data.category)}</Chip> : null}{task.data.recurring ? <Chip tone="amber">Monthly</Chip> : null}</div>
                        <p className="text-[12.5px] font-bold text-navy">{task.title}</p>
                        <p className="mt-1 text-[11px] text-[#6b7d8d]">{clientName(task.clientId)}{task.data.ticketId ? ` · TCK-${String(task.data.ticketId).padStart(4, '0')}` : ''}</p>
                        <div className="mt-2.5 flex items-center justify-between gap-2"><span className={cn('text-[11px] font-bold', tone)}>{label}</span>{action(task)}</div>
                      </article>
                    );
                  })}
                  {!group.length && <Nothing>No tasks match this filter</Nothing>}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <div className="sw-panel divide-y divide-[#edf0f2]">
          {tasks.sort((a, b) => columns.findIndex(([s]) => s === a.status) - columns.findIndex(([s]) => s === b.status)).map((task) => {
            const [label, tone] = when(task);
            return (
              <div key={task.id} className="grid items-center gap-2 px-4 py-3 sm:grid-cols-[1fr_110px_160px_100px]">
                <div><p className="text-[12.5px] font-bold text-navy">{task.title}</p><p className="text-[11px] text-[#6b7d8d]">{clientName(task.clientId)}</p></div>
                <span className="text-[11.5px] text-[#41576b]">{columns.find(([s]) => s === task.status)?.[1]}</span>
                <span className={cn('text-[11.5px] font-bold', tone)}>{label}</span>
                {action(task)}
              </div>
            );
          })}
          {!tasks.length && <Nothing>No tasks match this filter</Nothing>}
        </div>
      )}
    </>
  );
}
