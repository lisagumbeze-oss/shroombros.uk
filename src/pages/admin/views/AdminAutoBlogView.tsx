import React, { useMemo, useState } from 'react';
import { Calendar, CheckCircle2, Clock, FileText, ShieldAlert, Sparkles } from 'lucide-react';
import blogConfig from '../../../../seo/blog.config.json';
import contentCalendar from '../../../../seo/content-calendar.json';

interface CalendarEntry {
  id: string;
  week: number;
  publishDate: string;
  publishDay: string;
  keyword: string;
  intent: string;
  contentType: string;
  workingTitle: string;
  slug: string;
  targetPage: string;
  status: string;
  url: string;
  wordCount?: number;
  quarantineReason?: string;
}

const STATUS_BADGE: Record<string, string> = {
  published: 'bg-emerald-50 text-emerald-800',
  scheduled: 'bg-fuchsia-50 text-fuchsia-800',
  queued: 'bg-charcoal/8 text-charcoal-muted',
  quarantined: 'bg-red-50 text-red-800',
  drafting: 'bg-amber-50 text-amber-800',
  unpublished: 'bg-slate-100 text-slate-600',
};

export function AdminAutoBlogView() {
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const entries = (contentCalendar.entries ?? []) as CalendarEntry[];

  const stats = useMemo(() => {
    const published = entries.filter((e) => e.status === 'published').length;
    const scheduled = entries.filter((e) => e.status === 'scheduled').length;
    const queued = entries.filter((e) => e.status === 'queued').length;
    const quarantined = entries.filter((e) => e.status === 'quarantined').length;
    return { published, scheduled, queued, quarantined };
  }, [entries]);

  const filtered = useMemo(() => {
    if (statusFilter === 'ALL') return entries;
    return entries.filter((e) => e.status === statusFilter);
  }, [entries, statusFilter]);

  const thisWeek = useMemo(() => entries.filter((e) => e.week === 1), [entries]);

  return (
    <div className="space-y-6">
      {/* Automation Status & Kill Switch Banner */}
      <section className="rounded-lg border border-charcoal/12 bg-paper p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-forest" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold text-charcoal">
              Auto-Blog Engine Status &amp; Cadence
            </h2>
          </div>
          <span
            className={`rounded-full px-3 py-1 font-mono text-xs font-bold uppercase ${
              blogConfig.enabled
                ? 'bg-emerald-50 text-emerald-800'
                : 'bg-red-50 text-red-800'
            }`}
          >
            {blogConfig.enabled ? 'Automation Enabled' : 'Kill Switch Active (Paused)'}
          </span>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-md border border-charcoal/12 bg-cream/60 p-3.5">
            <p className="text-[11px] font-semibold tracking-wide text-charcoal-muted uppercase">
              Cadence
            </p>
            <p className="mt-1 font-mono text-base font-bold text-charcoal">
              {blogConfig.postsPerWeek}x / week
            </p>
            <p className="mt-0.5 text-[11px] text-charcoal-muted">
              {blogConfig.publishDays.join(', ')} · {blogConfig.publishTime}
            </p>
          </div>

          <div className="rounded-md border border-charcoal/12 bg-cream/60 p-3.5">
            <p className="text-[11px] font-semibold tracking-wide text-charcoal-muted uppercase">
              Planned (12 Weeks)
            </p>
            <p className="mt-1 font-mono text-base font-bold text-charcoal">
              {entries.length} topics
            </p>
            <p className="mt-0.5 text-[11px] text-charcoal-muted">
              {stats.scheduled} scheduled · {stats.queued} queued
            </p>
          </div>

          <div className="rounded-md border border-charcoal/12 bg-cream/60 p-3.5">
            <p className="text-[11px] font-semibold tracking-wide text-charcoal-muted uppercase">
              Published
            </p>
            <p className="mt-1 font-mono text-base font-bold text-emerald-700">
              {stats.published}
            </p>
            <p className="mt-0.5 text-[11px] text-charcoal-muted">
              Feeds: /sitemap.xml &amp; /rss.xml
            </p>
          </div>

          <div className="rounded-md border border-charcoal/12 bg-cream/60 p-3.5">
            <p className="text-[11px] font-semibold tracking-wide text-charcoal-muted uppercase">
              Quarantined
            </p>
            <p className="mt-1 font-mono text-base font-bold text-red-700">
              {stats.quarantined}
            </p>
            <p className="mt-0.5 text-[11px] text-charcoal-muted">
              Kill switch env: {blogConfig.killSwitchEnv}
            </p>
          </div>
        </div>
      </section>

      {/* This Week's 3 Scheduled Posts */}
      <section className="rounded-lg border border-charcoal/12 bg-paper p-5">
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-forest" aria-hidden="true" />
          <h2 className="font-display text-lg font-semibold text-charcoal">
            Week 1 — Next 3 Publishing Slots
          </h2>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
          {thisWeek.map((item) => (
            <div
              key={item.id}
              className="rounded-lg border border-charcoal/12 bg-cream/50 p-4"
            >
              <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-charcoal-muted">
                <span>
                  {item.publishDay} · {item.publishDate}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 font-sans text-[10px] font-bold uppercase ${
                    STATUS_BADGE[item.status] ?? 'bg-charcoal/10 text-charcoal'
                  }`}
                >
                  {item.status}
                </span>
              </div>
              <h3 className="mt-2 text-sm font-semibold text-charcoal">{item.workingTitle}</h3>
              <p className="mt-1 text-xs text-charcoal-muted">
                Keyword: <strong className="text-charcoal">{item.keyword}</strong> · Target:{' '}
                <code className="font-mono text-[11px] text-forest">{item.targetPage}</code>
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Full 12-Week Content Calendar Table */}
      <section className="overflow-hidden rounded-lg border border-charcoal/12 bg-paper">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-charcoal/12 px-5 py-4">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-forest" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold text-charcoal">
              12-Week Content Calendar ({filtered.length} / {entries.length})
            </h2>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {['ALL', 'scheduled', 'queued', 'published', 'quarantined'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold capitalize transition-colors ${
                  statusFilter === st
                    ? 'bg-forest text-white'
                    : 'border border-charcoal/15 bg-cream text-charcoal hover:border-forest'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-charcoal/12 bg-cream-surface/60 text-xs font-semibold tracking-wide text-charcoal-muted uppercase">
                <th className="px-4 py-3">Week &amp; Date</th>
                <th className="px-4 py-3">Working Title &amp; Keyword</th>
                <th className="px-4 py-3">Intent / Type</th>
                <th className="px-4 py-3">Target Page</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-charcoal/10">
              {filtered.map((item) => (
                <tr key={item.id} className="hover:bg-cream/40">
                  <td className="px-4 py-3 align-top font-mono text-xs whitespace-nowrap text-charcoal">
                    <span className="font-bold">W{item.week}</span> · {item.publishDate}
                    <span className="block text-[11px] text-charcoal-muted">{item.publishDay}</span>
                  </td>
                  <td className="px-4 py-3 align-top">
                    <span className="block font-medium text-charcoal">{item.workingTitle}</span>
                    <span className="mt-0.5 inline-flex items-center gap-1 text-xs text-charcoal-muted">
                      <FileText className="h-3 w-3 text-forest" aria-hidden="true" />
                      {item.keyword}
                    </span>
                    {item.quarantineReason && (
                      <span className="mt-1 flex items-center gap-1 text-[11px] font-medium text-red-700">
                        <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        {item.quarantineReason}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 align-top text-xs whitespace-nowrap text-charcoal-muted">
                    <span className="block font-semibold capitalize text-charcoal">{item.intent}</span>
                    <span>{item.contentType}</span>
                  </td>
                  <td className="px-4 py-3 align-top font-mono text-xs whitespace-nowrap text-forest">
                    {item.targetPage}
                  </td>
                  <td className="px-4 py-3 align-top whitespace-nowrap">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                        STATUS_BADGE[item.status] ?? 'bg-charcoal/10 text-charcoal'
                      }`}
                    >
                      {item.status === 'published' && (
                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                      )}
                      {item.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
