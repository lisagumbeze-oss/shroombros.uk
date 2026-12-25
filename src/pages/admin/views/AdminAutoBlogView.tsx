import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  Play,
  RefreshCw,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import blogConfig from '../../../../seo/blog.config.json';
import fallbackCalendar from '../../../../seo/content-calendar.json';
import { useToast } from '../../../components/admin/ToastProvider';
import {
  fetchAdminAutoBlogCalendar,
  triggerPublishDueAutoBlogs,
  type LiveAutoBlogEntry,
  type LiveAutoBlogResponse,
} from '../../../services/adminClient';

const STATUS_BADGE: Record<string, string> = {
  published: 'bg-emerald-50 text-emerald-800',
  scheduled: 'bg-fuchsia-50 text-fuchsia-800',
  due: 'bg-amber-100 text-amber-900',
  queued: 'bg-charcoal/8 text-charcoal-muted',
  quarantined: 'bg-red-50 text-red-800',
  drafting: 'bg-amber-50 text-amber-800',
  unpublished: 'bg-slate-100 text-slate-600',
};

export function AdminAutoBlogView() {
  const { notify } = useToast();
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [liveData, setLiveData] = useState<LiveAutoBlogResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [publishingDue, setPublishingDue] = useState(false);

  const loadLive = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchAdminAutoBlogCalendar();
      setLiveData(res);
    } catch {
      // Fall back gracefully to bundled calendar if API is momentarily unavailable
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadLive();
  }, [loadLive]);

  const handlePublishDue = async () => {
    setPublishingDue(true);
    try {
      const res = await triggerPublishDueAutoBlogs();
      notify({
        tone: 'success',
        title:
          res.publishedSlugs.length > 0
            ? `Published ${res.publishedSlugs.length} due blog post(s)`
            : 'All due blog posts are already live',
        detail:
          res.publishedSlugs.length > 0
            ? res.publishedSlugs.join(', ')
            : `Checked up to ${res.todayUtc} UTC (${res.alreadyPublishedCount} already published).`,
      });
      await loadLive();
    } catch (err) {
      notify({
        tone: 'error',
        title: 'Auto-publish check failed',
        detail: err instanceof Error ? err.message : 'Unable to run due-post publisher.',
      });
    } finally {
      setPublishingDue(false);
    }
  };

  const entries: LiveAutoBlogEntry[] = useMemo(() => {
    if (liveData?.entries) return liveData.entries;
    return ((fallbackCalendar.entries ?? []) as Array<Record<string, unknown>>).map((e) => ({
      id: String(e.id),
      week: Number(e.week),
      publishDate: String(e.publishDate),
      publishDay: String(e.publishDay),
      keyword: String(e.keyword),
      intent: String(e.intent),
      contentType: String(e.contentType),
      workingTitle: String(e.workingTitle),
      slug: String(e.slug),
      targetPage: String(e.targetPage),
      status: String(e.status),
      url: String(e.url),
      livePublishedAt: null,
      quarantineReason: e.quarantineReason ? String(e.quarantineReason) : undefined,
    }));
  }, [liveData]);

  const stats = useMemo(() => {
    const published = entries.filter((e) => e.status === 'published').length;
    const due = entries.filter((e) => e.status === 'due').length;
    const scheduled = entries.filter((e) => e.status === 'scheduled').length;
    const queued = entries.filter((e) => e.status === 'queued').length;
    const quarantined = entries.filter((e) => e.status === 'quarantined').length;
    return { published, due, scheduled, queued, quarantined };
  }, [entries]);

  const filtered = useMemo(() => {
    if (statusFilter === 'ALL') return entries;
    return entries.filter((e) => e.status === statusFilter);
  }, [entries, statusFilter]);

  const thisWeek = useMemo(() => entries.filter((e) => e.week === 1), [entries]);
  const isEnabled = liveData ? liveData.enabled : blogConfig.enabled;

  return (
    <div className="space-y-6">
      {/* Automation Status & Kill Switch Banner */}
      <section className="rounded-lg border border-charcoal/12 bg-paper p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-forest" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold text-charcoal">
              Auto-Blog Engine Status &amp; Exact-Date Scheduler
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-full px-3 py-1 font-mono text-xs font-bold uppercase ${
                isEnabled ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-800'
              }`}
            >
              {isEnabled ? 'Daily Vercel Cron Active (09:00 UTC)' : 'Kill Switch Active (Paused)'}
            </span>
            <button
              type="button"
              disabled={publishingDue}
              onClick={() => void handlePublishDue()}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md bg-forest px-3 text-xs font-semibold text-white hover:bg-forest-deep disabled:opacity-60"
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{publishingDue ? 'Publishing...' : 'Publish Due Posts Now'}</span>
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => void loadLive()}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-charcoal/20 bg-cream px-2.5 text-xs font-medium text-charcoal hover:bg-cream-surface"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
              <span>Refresh</span>
            </button>
          </div>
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
              {blogConfig.publishDays.join(', ')} · {blogConfig.publishTime} UTC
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
              {stats.due > 0 ? `${stats.due} due now · ` : ''}
              {stats.scheduled} scheduled · {stats.queued} queued
            </p>
          </div>

          <div className="rounded-md border border-charcoal/12 bg-cream/60 p-3.5">
            <p className="text-[11px] font-semibold tracking-wide text-charcoal-muted uppercase">
              Published (Live in DB)
            </p>
            <p className="mt-1 font-mono text-base font-bold text-emerald-700">
              {stats.published}
            </p>
            <p className="mt-0.5 text-[11px] text-charcoal-muted">
              Total blog posts live: {liveData?.totalBlogPostsInDb ?? '—'}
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
            Week 1 — Publishing Slots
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
              {item.status === 'published' && (
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-forest hover:underline"
                >
                  <span>View Live Post</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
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
            {['ALL', 'published', 'due', 'scheduled', 'queued', 'quarantined'].map((st) => (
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
                    {item.status === 'published' ? (
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-forest hover:underline"
                      >
                        <span>{item.workingTitle}</span>
                        <ExternalLink className="h-3 w-3 shrink-0" />
                      </a>
                    ) : (
                      <span className="block font-medium text-charcoal">{item.workingTitle}</span>
                    )}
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
