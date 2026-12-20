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
  1: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  2: 'border-cyan-200 bg-cyan-50 text-cyan-700',
  3: 'border-amber-200 bg-amber-50 text-amber-800',
  4: 'border-pink-200 bg-pink-50 text-pink-700',
  5: 'border-purple-200 bg-purple-50 text-purple-800',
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
      <div className="hero-light-banner rounded-2xl border border-[#eaeaec] p-6 sm:p-10">
        <div className="flex items-center gap-2 text-xs font-bold tracking-widest text-forest uppercase">
          <BookOpen className="h-4 w-4" aria-hidden="true" />
          <span>Educational Mycology Reference</span>
        </div>
        <h1 className="mt-3 font-display text-3xl font-normal tracking-tight text-[#191919] sm:text-5xl">
          The Shroomdex Strain Encyclopedia
        </h1>
        <p className="mt-4 max-w-3xl text-sm leading-relaxed text-charcoal-muted sm:text-base">
          Explore our 323-strain botanical &amp; mycological reference archive on{' '}
          <span className="font-bold text-forest">shroombros.uk</span>.
        </p>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-charcoal-muted" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search strains (e.g. Golden Teacher, Enigma, Blue Meanie)..."
              className="w-full rounded-lg border border-[#d6d6dc] bg-white py-2.5 pr-4 pl-10 text-sm text-charcoal placeholder:text-charcoal-muted focus:border-forest focus:outline-none"
            />
          </div>
          <select
            aria-label="Filter by potency level"
            value={potencyFilter}
            onChange={(e) => setPotencyFilter(e.target.value)}
            className="rounded-lg border border-[#d6d6dc] bg-white px-4 py-2.5 text-sm text-charcoal focus:border-forest focus:outline-none"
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
          className="font-bold text-forest hover:underline"
        >
          Browse UK Storefront →
        </button>
      </div>

      {loading ? (
        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="h-64 animate-pulse rounded-xl border border-[#eaeaec] bg-[#f8f7fa]" />
          ))}
        </div>
      ) : entries.length === 0 ? (
        <div className="mt-10 rounded-xl border border-[#eaeaec] bg-[#f8f7fa] p-10 text-center">
          <p className="text-sm text-charcoal-muted">No Shroomdex entries matched your search.</p>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {entries.map((entry) => (
            <article
              key={entry.id}
              onClick={() => setSelected(entry)}
              className="light-card group cursor-pointer overflow-hidden rounded-xl p-5 transition-all hover:border-forest/50"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-[11px] font-medium text-forest uppercase">{entry.species}</p>
                  <h2 className="mt-1 font-display text-lg text-[#191919] group-hover:text-forest">
                    {entry.name}
                  </h2>
                </div>
                <span
                  className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                    POTENCY_COLORS[entry.potencyLevel] ?? POTENCY_COLORS[3]
                  }`}
                >
                  {entry.potencyLabel}
                </span>
              </div>

              {entry.imageUrl && (
                <div className="mt-4 aspect-[16/10] overflow-hidden rounded-lg border border-[#eaeaec] bg-[#f8f7fa]">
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

              <div className="mt-4 flex items-center justify-between border-t border-[#eaeaec] pt-3 text-[11px] text-charcoal-muted">
                <span>Potency: {entry.potencyLevel}/5</span>
                <span className="inline-flex items-center gap-1 font-bold text-forest">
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          onClick={() => setSelected(null)}
        >
          <div
            className="light-card max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-mono text-xs font-medium text-forest uppercase">{selected.species}</p>
                <h2 className="mt-1 font-display text-2xl text-[#191919]">{selected.name}</h2>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-md border border-[#eaeaec] px-3 py-1.5 text-xs font-bold text-charcoal hover:border-forest"
              >
                Close
              </button>
            </div>

            {selected.imageUrl && (
              <div className="mt-5 aspect-[16/9] overflow-hidden rounded-xl border border-[#eaeaec] bg-[#f8f7fa]">
                <img src={selected.imageUrl} alt={selected.name} className="h-full w-full object-cover" />
              </div>
            )}

            <div className="mt-5 space-y-4 text-sm leading-relaxed text-charcoal-muted">
              <div>
                <h3 className="text-xs font-bold tracking-wider text-forest uppercase">Summary &amp; Notes</h3>
                <p className="mt-1 text-charcoal">{selected.effectsSummary}</p>
              </div>
              <div>
                <h3 className="text-xs font-bold tracking-wider text-forest uppercase">Visual Characteristics</h3>
                <p className="mt-1">{selected.visualNotes}</p>
              </div>
              <div className="rounded-lg border border-forest/20 bg-[#fdf3f9] p-3 text-xs text-forest">
                {selected.dosageGuide}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
