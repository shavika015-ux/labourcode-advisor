import { useMemo, useState, type FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { BookOpen, FilePlus2, Filter, Layers3, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import {
  getGetPublicLibraryQueryKey, getListAdminLibraryQueryKey, useCreateLibraryEntry, useCreateLibraryFilter, useDeleteLibraryEntry,
  useDeleteLibraryFilter, useListAdminLibrary, useUpdateLibraryEntry, useUpdateLibraryFilter,
  type LibraryCollection, type LibraryEntry, type LibraryFilter,
} from '@workspace/api-client-react';
import { Modal, label } from './common';

type EntryDraft = { title: string; summary: string; body: string; resourceUrl: string; filterValues: Record<string, string> };
const COLLECTIONS: { id: LibraryCollection; label: string }[] = [
  { id: 'minimum-wage', label: 'Minimum wage' }, { id: 'e-library', label: 'E-library' },
];
const blankEntry = (): EntryDraft => ({ title: '', summary: '', body: '', resourceUrl: '', filterValues: {} });
const toDraft = (entry?: LibraryEntry): EntryDraft => entry ? ({
  title: entry.title, summary: entry.summary, body: entry.body, resourceUrl: entry.resourceUrl ?? '', filterValues: { ...entry.filterValues },
}) : blankEntry();
const errText = 'The change could not be saved. Please try again.';
function getErrorText(error: unknown) {
  if (!error || typeof error !== 'object') return errText;
  const value = error as { message?: unknown; data?: { error?: unknown }; response?: { data?: { error?: unknown } } };
  if (typeof value.data?.error === 'string') return value.data.error;
  if (typeof value.response?.data?.error === 'string') return value.response.data.error;
  if (typeof value.message === 'string') {
    try {
      const parsed = JSON.parse(value.message) as { error?: unknown };
      if (typeof parsed.error === 'string') return parsed.error;
    } catch {}
    return value.message;
  }
  return errText;
}

export default function LibraryAdmin({ readOnly = false }: { readOnly?: boolean }) {
  const [collection, setCollection] = useState<LibraryCollection>('minimum-wage');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [editing, setEditing] = useState<LibraryEntry | null | undefined>(undefined);
  const [draft, setDraft] = useState<EntryDraft>(blankEntry);
  const [filterEditor, setFilterEditor] = useState<LibraryFilter | null | undefined>(undefined);
  const [filterName, setFilterName] = useState('');
  const [filterOptions, setFilterOptions] = useState('');
  const [busyMessage, setBusyMessage] = useState('');
  const client = useQueryClient();
  const params = useMemo(() => ({ collection }), [collection]);
  const query = useListAdminLibrary(params, { query: { queryKey: getListAdminLibraryQueryKey(params) } });
  const createEntry = useCreateLibraryEntry();
  const updateEntry = useUpdateLibraryEntry();
  const deleteEntry = useDeleteLibraryEntry();
  const createFilter = useCreateLibraryFilter();
  const updateFilter = useUpdateLibraryFilter();
  const deleteFilter = useDeleteLibraryFilter();
  const filters = [...(query.data?.filters ?? [])].sort((a, b) => a.position - b.position);
  const entries = query.data?.entries ?? [];
  const shown = entries.filter((entry) => (status === 'all' || entry.status === status) && `${entry.title} ${entry.summary}`.toLowerCase().includes(search.toLowerCase()));
  const refresh = () => {
    void client.invalidateQueries({ queryKey: getListAdminLibraryQueryKey(params) });
    void client.invalidateQueries({ queryKey: getGetPublicLibraryQueryKey(collection) });
  };
  const openEntry = (entry?: LibraryEntry) => { setDraft(toDraft(entry)); setEditing(entry ?? null); };
  const closeEntry = () => { setEditing(undefined); setBusyMessage(''); };
  const submitEntry = (event: FormEvent, publish = false) => {
    event.preventDefault();
    const data = {
      title: draft.title.trim(), summary: draft.summary.trim(), body: draft.body.trim(),
      resourceUrl: draft.resourceUrl.trim() || null, filterValues: draft.filterValues,
      ...(publish ? { status: 'published' as const } : {}),
    };
    setBusyMessage('');
    const onSuccess = () => { void refresh(); closeEntry(); };
    const onError = (error: unknown) => setBusyMessage(getErrorText(error));
    if (editing && editing.id) updateEntry.mutate({ id: editing.id, data }, { onSuccess, onError });
    else createEntry.mutate({ data: { ...data, collection, status: publish ? 'published' : 'draft' } }, { onSuccess, onError });
  };
  const publishExisting = () => {
    if (!editing?.id) return;
    if (!document.querySelector<HTMLFormElement>('.lib-entry-form')?.reportValidity()) return;
    updateEntry.mutate({ id: editing.id, data: {
      title: draft.title.trim(), summary: draft.summary.trim(), body: draft.body.trim(),
      resourceUrl: draft.resourceUrl.trim() || null, filterValues: draft.filterValues, status: 'published',
    } }, { onSuccess: () => { void refresh(); closeEntry(); }, onError: (error) => setBusyMessage(getErrorText(error)) });
  };
  const publishNew = () => {
    if (!document.querySelector<HTMLFormElement>('.lib-entry-form')?.reportValidity()) return;
    createEntry.mutate({ data: {
      collection, title: draft.title.trim(), summary: draft.summary.trim(), body: draft.body.trim(),
      resourceUrl: draft.resourceUrl.trim() || null, filterValues: draft.filterValues, status: 'published',
    } }, { onSuccess: () => { void refresh(); closeEntry(); }, onError: () => setBusyMessage(errText) });
  };
  const editFilter = (filter?: LibraryFilter) => {
    setBusyMessage(''); setFilterEditor(filter ?? null); setFilterName(filter?.label ?? ''); setFilterOptions(filter?.options.join('\n') ?? '');
  };
  const saveFilter = (event: FormEvent) => {
    event.preventDefault();
    const data = { label: filterName.trim(), options: filterOptions.split('\n').map((value) => value.trim()).filter(Boolean) };
    const done = () => { void refresh(); setFilterEditor(undefined); };
    const failed = (error: unknown) => setBusyMessage(getErrorText(error));
    if (filterEditor?.id) updateFilter.mutate({ id: filterEditor.id, data }, { onSuccess: done, onError: failed });
    else createFilter.mutate({ data: { ...data, collection } }, { onSuccess: done, onError: failed });
  };
  const removeEntry = (entry: LibraryEntry) => {
    if (!window.confirm(`Delete “${entry.title}”? This removes the entry.`)) return;
    deleteEntry.mutate({ id: entry.id }, { onSuccess: () => void refresh(), onError: (error) => window.alert(getErrorText(error)) });
  };
  const removeFilter = (filter: LibraryFilter) => {
    if (filter.isBuiltIn) return;
    if (!window.confirm(`Delete the “${filter.label}” filter?`)) return;
    deleteFilter.mutate({ id: filter.id }, { onSuccess: () => void refresh(), onError: (error) => window.alert(getErrorText(error)) });
  };

  if (query.isLoading) return <section className="lib-admin"><div className="lib-skeleton" /><div className="lib-skeleton short" /><div className="lib-skeleton" /></section>;
  if (query.isError) return <div className="owner-panel p-6 text-sm" role="alert">Library content could not be loaded. <button className="sw-button ml-2" onClick={() => void query.refetch()}>Try again</button></div>;

  return (
    <section className="lib-admin">
      <header className="lib-admin-head">
        <div><p className="lib-kicker">Website CMS / Library</p><h1>Library manager</h1><p>Maintain state-relevant references and keep public content current.</p></div>
        {!readOnly && <button type="button" className="lib-primary" onClick={() => openEntry()}><Plus size={16} /> New entry</button>}
      </header>
      <nav className="lib-collection-tabs" aria-label="Choose library collection">
        {COLLECTIONS.map((item) => <button type="button" key={item.id} aria-pressed={collection === item.id} onClick={() => { setCollection(item.id); setSearch(''); setStatus('all'); }}><BookOpen size={16} />{item.label}<span>{entries.length && collection === item.id ? entries.length : ''}</span></button>)}
      </nav>
      <div className="lib-admin-layout">
        <main className="lib-main">
          <div className="lib-toolbar">
            <div className="lib-search"><Search size={16} /><input aria-label="Search entries" placeholder="Find an entry" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
            <div className="lib-status-tabs" aria-label="Filter by publication status">
              {(['all', 'published', 'draft'] as const).map((value) => <button type="button" key={value} aria-pressed={status === value} onClick={() => setStatus(value)}>{value === 'all' ? `All · ${entries.length}` : `${value === 'draft' ? 'Drafts' : 'Published'} · ${entries.filter((e) => e.status === value).length}`}</button>)}
            </div>
          </div>
          <div className="lib-entry-list">
            {shown.map((entry) => <article key={entry.id} className="lib-entry-row">
              <div className="lib-entry-icon"><FilePlus2 size={18} /></div>
              <div className="lib-entry-copy"><div className="lib-entry-title"><h2>{entry.title}</h2><span className={`lib-status ${entry.status}`}>{entry.status === 'published' ? 'Published' : 'Draft'}</span></div>
                <p>{entry.summary || 'No summary added yet.'}</p>
                <div className="lib-entry-meta">{Object.entries(entry.filterValues).filter(([, value]) => value).map(([key, value]) => <span key={key}>{filters.find((f) => f.key === key)?.label ?? key}: {value}</span>)}<small>Updated {new Date(entry.updatedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</small></div>
              </div>
              <div className="lib-row-actions">{readOnly ? <span className="lib-locked">View only</span> : <><button type="button" aria-label={`Edit ${entry.title}`} onClick={() => openEntry(entry)}><Pencil size={15} /> Edit</button><button type="button" aria-label={`Delete ${entry.title}`} onClick={() => removeEntry(entry)}><Trash2 size={15} /></button></>}</div>
            </article>)}
            {!shown.length && <div className="lib-empty"><Layers3 size={25} /><h2>{search ? 'No matching entries' : 'No entries in this view'}</h2><p>{search ? 'Try a different title or summary.' : 'Create an entry when you are ready to add a verified resource.'}</p>{!search && !readOnly && <button className="lib-link-button" type="button" onClick={() => openEntry()}>Create an entry</button>}</div>}
          </div>
        </main>
        <aside className="lib-filter-panel">
          <div className="lib-filter-heading"><span className="lib-side-symbol"><Filter size={16} /></span><div><h2>Discovery filters</h2><p>Manage the choices visitors can use.</p></div></div>
          <div className="lib-filter-items">
            {filters.map((filter) => <div className="lib-filter-item" key={filter.id}>
              <div className="lib-filter-info"><strong>{filter.label}</strong><span>{filter.options.length} options{filter.isBuiltIn ? ' · Built-in' : ' · Custom'}</span><div className="lib-option-chips">{filter.options.slice(0, 4).map((option) => <i key={option}>{option}</i>)}{filter.options.length > 4 && <i>+{filter.options.length - 4}</i>}</div></div>
              {filter.isBuiltIn || readOnly ? <span className="lib-locked">{filter.isBuiltIn ? 'Core' : 'View only'}</span> : <div className="lib-filter-actions"><button type="button" aria-label={`Edit ${filter.label}`} onClick={() => editFilter(filter)}><Pencil size={14} /></button><button type="button" aria-label={`Delete ${filter.label}`} onClick={() => removeFilter(filter)}><Trash2 size={14} /></button></div>}
            </div>)}
            {!filters.length && <p className="lib-no-filters">No filters returned for this collection.</p>}
          </div>
          {!readOnly && <button type="button" className="lib-add-filter" onClick={() => editFilter()}><Plus size={15} /> Add custom filter</button>}
          <p className="lib-filter-note">The State filter is built in and cannot be edited or removed.</p>
        </aside>
      </div>

      {editing !== undefined && <Modal title={editing ? 'Edit library entry' : 'New library entry'} onClose={closeEntry}>
        <form className="lib-form lib-entry-form" onSubmit={(event) => submitEntry(event)}>
          <label className={label}>Entry title<input required maxLength={180} className="sw-field mt-1" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} /></label>
          <label className={label}>Short summary<textarea maxLength={500} className="sw-field mt-1 min-h-[76px]" value={draft.summary} onChange={(e) => setDraft({ ...draft, summary: e.target.value })} /></label>
          <label className={label}>Resource content<textarea required maxLength={20000} className="sw-field mt-1 min-h-[180px]" value={draft.body} onChange={(e) => setDraft({ ...draft, body: e.target.value })} /></label>
          <label className={label}>Reference URL <span className="font-normal text-[#788794]">optional</span><input type="url" className="sw-field mt-1" placeholder="https://" value={draft.resourceUrl} onChange={(e) => setDraft({ ...draft, resourceUrl: e.target.value })} /></label>
          {filters.length > 0 && <fieldset className="lib-filter-fields"><legend>Classify this entry</legend><div className="grid gap-3 sm:grid-cols-2">{filters.map((filter) => <label key={filter.key} className={label}>{filter.label}<select className="sw-field mt-1" value={draft.filterValues[filter.key] ?? ''} onChange={(e) => setDraft({ ...draft, filterValues: { ...draft.filterValues, [filter.key]: e.target.value } })}><option value="">Choose {filter.label.toLowerCase()}</option>{filter.options.map((option) => <option key={option}>{option}</option>)}</select></label>)}</div></fieldset>}
          {busyMessage && <p role="alert" className="lib-form-error">{busyMessage}</p>}
          <div className="lib-form-footer"><p>Saving edits updates the draft only. Public content changes when you publish.</p><div><button type="button" className="sw-button" onClick={closeEntry}>Cancel</button><button type="submit" className="sw-button" disabled={createEntry.isPending || updateEntry.isPending}>Save draft</button><button type="button" className="sw-button sw-button-primary" disabled={createEntry.isPending || updateEntry.isPending} onClick={editing ? publishExisting : publishNew}>{editing?.status === 'published' ? 'Publish updates' : 'Publish'}</button></div></div>
        </form>
      </Modal>}

      {filterEditor !== undefined && <Modal title={filterEditor ? `Edit ${filterEditor.label}` : 'Add a custom filter'} onClose={() => { setFilterEditor(undefined); setBusyMessage(''); }}>
        <form className="lib-form" onSubmit={saveFilter}>
          <label className={label}>Filter label<input required maxLength={60} className="sw-field mt-1" placeholder="For example, Document type" value={filterName} onChange={(e) => setFilterName(e.target.value)} /></label>
          <label className={label}>Options <span className="font-normal text-[#788794]">one option per line</span><textarea required className="sw-field mt-1 min-h-[160px]" placeholder={'Acts\nRules\nForms'} value={filterOptions} onChange={(e) => setFilterOptions(e.target.value)} /></label>
          {busyMessage && <p role="alert" className="lib-form-error">{busyMessage}</p>}
          <p className="text-[11px] leading-relaxed text-[#71808c]">Adding or changing filter choices does not publish or alter existing entries.</p>
          <div className="flex justify-end gap-2"><button type="button" className="sw-button" onClick={() => setFilterEditor(undefined)}>Cancel</button><button type="submit" className="sw-button sw-button-primary" disabled={createFilter.isPending || updateFilter.isPending || !filterOptions.split('\n').some((o) => o.trim())}>{filterEditor ? 'Save filter' : 'Add filter'}</button></div>
        </form>
      </Modal>}
    </section>
  );
}
