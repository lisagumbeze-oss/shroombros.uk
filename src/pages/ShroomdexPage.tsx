import React, { useEffect, useState } from 'react';
import { BookOpen, Search, Sparkles } from 'lucide-react';
import { useRouter } from '../context/RouterContext';

interface ShroomdexEntry {
  id: string;
  slug: string;
  name: string;
  species: string;
  potencyLabel: string;
  potencyLevel: number;
  origin: string;
  visualNotes: string;
  effectsSummary: string;
  dosageGuide: string;
  imageUrl: string;
  featured: boolean;
}

const POTENCY_COLORS: Record<number, string> = {
  1: 'border-emerald-400/40 bg-emerald-500/10 text-emerald-300',
  2: 'border-cyan-400/40 bg-cyan-500/10 text-cyan-300',
  3: 'border-ochre/40 bg-ochre/10 text-ochre',
  4: 'border-pink-400/40 bg-pink-500/10 text-pink-300',
  5: 'border-fuchsia-400/50 bg-fuchsia-500/15 text-fuchsia-300',
};

export function ShroomdexPage() {
  const { navigate } = useRouter();
  const [entries, setEntries] = useState<ShroomdexEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [potencyFilter, setPotencyFilter] = useState<string>('all');
  const [selected, setSelected] = useState<ShroomdexEntry | null>(null);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    if (potencyFilter !== 'all') params.set('potency', potencyFilter);

    setLoading(true);
    fetch(`/api/shroomdex?${params.toString()}`)
      .then((r) => r.json())
      .then((data) => {
        if (active) {
          setEntries(Array.isArray(data.entries) ? data.entries : []);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [search, potencyFilter]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <div className="cosmic-hero-bg rounded-2xl border border-ochre/25 p-6 sm:p-10">
        <div className="flex items-center gap-2 text-xs font-semibold tracking-widest text-forest uppercase">
          <BookOpen className="h-4 w-4" aria-hidden="true" />
          <span>Educational Mycology Reference</span>
        </div>
        <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-charcoal sm:text-5xl">
          The Shroomdex Strain Encyclopedia
        </h1>
        <p className="mt-4 max-w-3xl text-sm leading-relaxed text-charcoal-muted sm:text-base">
          Explore our comprehensive botanical &amp; mycological strain reference imported from the Shroom Bros archive.
          Entries are provided strictly for educational and historical reference on{' '}
          <span className="text-ochre">shroombros.uk</span>.
        </p>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-charcoal-muted" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search strains (e.g. Golden Teacher, Enigma, Blue Meanie)..."
              className="w-full rounded-lg border border-ochre/25 bg-cream/90 py-2.5 pr-4 pl-10 text-sm text-charcoal placeholder:text-charcoal-muted focus:border-forest focus:outline-none"
            />
          </div>
          <select
            aria-label="Filter by potency level"
            value={potencyFilter}
            onChange={(e) => setPotencyFilter(e.target.value)}
            className="rounded-lg border border-ochre/25 bg-cream/90 px-4 py-2.5 text-sm text-charcoal focus:border-forest focus:outline-none"
          >
            <option value="all">All Potency Tiers</option>
            <option value="2">Mild to Moderate (2/5)</option>
            <option value="3">Moderate (3/5)</option>
            <option value="4">High (4/5)</option>
            <option value="5">Very High (5/5)</option>
          </select>
        </div>
      </div>

      <div className="mt-6 flex items-center justify-between text-xs text-charcoal-muted">
        <span>{loading ? 'Loading Shroomdex...' : `Showing ${entries.length} encyclopedia entries`}</span>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="font-medium text-forest hover:underline"
        >
          Browse UK Merch Storefront →
        </button>
      </div>

      {loading ? (
        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="h-64 animate-pulse rounded-xl border border-ochre/15 bg-paper" />
          ))}
        </div>
      ) : entries.length === 0 ? (
        <div className="mt-10 rounded-xl border border-ochre/20 bg-paper p-10 text-center">
          <p className="text-sm text-charcoal-muted">No Shroomdex entries matched your search.</p>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {entries.map((entry) => (
            <article
              key={entry.id}
              onClick={() => setSelected(entry)}
              className="gold-card group cursor-pointer overflow-hidden rounded-xl p-5 transition-all hover:border-forest/60 hover:shadow-[0_0_24px_rgba(3,240,232,0.12)]"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-[11px] text-ochre uppercase">{entry.species}</p>
                  <h2 className="mt-1 font-display text-lg font-semibold text-charcoal group-hover:text-forest">
                    {entry.name}
                  </h2>
                </div>
                <span
                  className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                    POTENCY_COLORS[entry.potencyLevel] ?? POTENCY_COLORS[3]
                  }`}
                >
                  {entry.potencyLabel}
                </span>
              </div>

              {entry.imageUrl && (
                <div className="mt-4 aspect-[16/10] overflow-hidden rounded-lg border border-ochre/15 bg-cream">
                  <img
                    src={entry.imageUrl}
                    alt={entry.name}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
              )}

              <p className="mt-4 line-clamp-3 text-xs leading-relaxed text-charcoal-muted">
                {entry.effectsSummary}
              </p>

              <div className="mt-4 flex items-center justify-between border-t border-ochre/15 pt-3 text-[11px] text-charcoal-muted">
                <span>Potency: {entry.potencyLevel}/5</span>
                <span className="inline-flex items-center gap-1 font-medium text-forest">
                  <Sparkles className="h-3 w-3" aria-hidden="true" />
                  Inspect Profile
                </span>
              </div>
            </article>
          ))}
        </div>
      )}

      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setSelected(null)}
        >
          <div
            className="gold-card max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl p-6 sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-mono text-xs text-ochre uppercase">{selected.species}</p>
                <h2 className="mt-1 font-display text-2xl font-bold text-charcoal">{selected.name}</h2>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-md border border-ochre/25 px-3 py-1.5 text-xs text-charcoal-muted hover:text-charcoal"
              >
                Close
              </button>
            </div>

            {selected.imageUrl && (
              <div className="mt-5 aspect-[16/9] overflow-hidden rounded-xl border border-ochre/20 bg-cream">
                <img src={selected.imageUrl} alt={selected.name} className="h-full w-full object-cover" />
              </div>
            )}

            <div className="mt-5 space-y-4 text-sm leading-relaxed text-charcoal-muted">
              <div>
                <h3 className="text-xs font-semibold tracking-wider text-ochre uppercase">Summary &amp; Notes</h3>
                <p className="mt-1 text-charcoal">{selected.effectsSummary}</p>
              </div>
              <div>
                <h3 className="text-xs font-semibold tracking-wider text-ochre uppercase">Visual Characteristics</h3>
                <p className="mt-1">{selected.visualNotes}</p>
              </div>
              <div className="rounded-lg border border-ochre/25 bg-cream/60 p-3 text-xs text-ochre">
                {selected.dosageGuide}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
