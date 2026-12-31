import { useMemo, useState } from 'react';
import { BookOpen, ExternalLink, FileText, MapPinned } from 'lucide-react';
import { getGetPublicLibraryQueryKey, useGetPublicLibrary, type LibraryCollection as LibraryCollectionId, type PublicLibraryEntry } from '@workspace/api-client-react';

const SECTIONS: { id: LibraryCollectionId; title: string; overline: string; intro: string; icon: typeof MapPinned }[] = [
  { id: 'minimum-wage', title: 'Minimum wage library', overline: 'State by state', intro: 'Published minimum-wage references, organized around the details that matter on the ground.', icon: MapPinned },
  { id: 'e-library', title: 'E-library', overline: 'Acts, rules & references', intro: 'A practical shelf of labour-law material for HR and compliance teams.', icon: BookOpen },
];

function Collection({ config }: { config: (typeof SECTIONS)[number] }) {
  const response = useGetPublicLibrary(config.id, { query: { queryKey: getGetPublicLibraryQueryKey(config.id) } });
  const [selected, setSelected] = useState<Record<string, string>>({});
  const filters = [...(response.data?.filters ?? [])].sort((a, b) => a.position - b.position);
  const entries = useMemo(() => (response.data?.entries ?? []).filter((entry) => filters.every((filter) => !selected[filter.key] || entry.filterValues[filter.key] === selected[filter.key])), [response.data?.entries, filters, selected]);
  const Icon = config.icon;
  return <section className="pub-library-section" id={`library-${config.id}`}>
    <div className="pub-library-intro"><span className="pub-library-icon"><Icon size={21} /></span><div><p className="pub-eyebrow">{config.overline}</p><h2>{config.title}</h2><p>{config.intro}</p></div><span className="pub-count">{response.isLoading ? '…' : `${entries.length} ${entries.length === 1 ? 'resource' : 'resources'}`}</span></div>
    {filters.length > 0 && <div className="pub-library-filters" aria-label={`${config.title} filters`}>{filters.map((filter) => <label key={filter.key}>{filter.label}<select value={selected[filter.key] ?? ''} onChange={(e) => setSelected((current) => ({ ...current, [filter.key]: e.target.value }))}><option value="">{filter.key === 'state' ? 'All states' : `Any ${filter.label.toLowerCase()}`}</option>{filter.options.map((option) => <option key={option}>{option}</option>)}</select></label>)}{Object.values(selected).some(Boolean) && <button type="button" onClick={() => setSelected({})}>Clear filters</button>}</div>}
    {response.isLoading ? <div className="pub-library-grid" aria-label="Loading resources">{[1, 2, 3].map((n) => <div className="pub-resource-skeleton" key={n}><i /><i /><i /></div>)}</div>
      : response.isError ? <div className="pub-library-message" role="alert"><p>Resources could not be loaded right now.</p><button type="button" onClick={() => void response.refetch()}>Try again</button></div>
      : entries.length ? <div className="pub-library-grid">{entries.map((entry) => <ResourceCard key={entry.id} entry={entry} filters={filters} />)}</div>
      : <div className="pub-library-message"><FileText size={21} /><p>{(response.data?.entries?.length ?? 0) > 0 ? 'No published resources match these filters.' : 'Published resources will appear here as they are added.'}</p></div>}
  </section>;
}

function ResourceCard({ entry, filters }: { entry: PublicLibraryEntry; filters: { key: string; label: string }[] }) {
  return <article className="pub-resource-card"><div className="pub-resource-top"><span><FileText size={16} /></span>{entry.publishedAt && <time>{new Date(entry.publishedAt).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}</time>}</div><h3>{entry.title}</h3>{entry.summary && <p>{entry.summary}</p>}
    <p className="pub-resource-body">{entry.body}</p>
    <div className="pub-resource-tags">{filters.map((filter) => entry.filterValues[filter.key] && <span key={filter.key}>{entry.filterValues[filter.key]}</span>)}</div>
    {entry.resourceUrl && <a href={entry.resourceUrl} target="_blank" rel="noreferrer">Open reference <ExternalLink size={14} /></a>}
  </article>;
}

export function LibraryCollection({ collection }: { collection: LibraryCollectionId }) {
  const config = SECTIONS.find((section) => section.id === collection);
  return config ? <Collection config={config} /> : null;
}
