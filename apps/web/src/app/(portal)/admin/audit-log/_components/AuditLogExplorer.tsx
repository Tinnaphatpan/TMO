"use client";

import { Fragment, useEffect, useId, useMemo, useState } from "react";
import type { AuditCategory, Role } from "@tmo/contracts";
import { ChevronDown, Download, ListFilter, Search } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/FormControls";
import { RoleBadge } from "@/components/ui/RoleBadge";
import { AlertBanner } from "@/components/patterns/AlertBanner";
import { PaginationBar } from "@/components/patterns/PaginationBar";
import { api, getApiErrorMessage } from "@/lib/api-client";
import {
  AUDIT_ACTION_OPTIONS,
  type AuditActorSummaryDto,
  type AuditLogPage,
  actionLabel,
  categoryLabel,
  describeChange,
  describeSubject,
  entityLabel,
  extractDiffPair,
  getEntryMeta,
} from "@/lib/audit-log";
import { useT } from "@/lib/i18n";

const PAGE_SIZE = 50;
const CATEGORIES: AuditCategory[] = ["SCORING", "QUEUE", "APPROVAL", "IDENTITY"];
const ROLE_OPTIONS: Record<Role, string> = {
  ADMIN: "administrator",
  COMMITTEE: "committee",
  STAFF: "staff",
  TEAM_LEADER: "team_leader",
};

const DEFAULT_FILTERS = {
  category: "" as AuditCategory | "",
  action: "",
  actor: "",
  role: "" as Role | "",
  sensitive: false,
};

export function AuditLogExplorer() {
  const t = useT();
  const filterPanelId = useId();
  const [viewMode, setViewMode] = useState<"stream" | "actors">("stream");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [knownActors, setKnownActors] = useState<AuditActorSummaryDto[]>([]);
  const [result, setResult] = useState<{
    requestKey: string;
    data?: AuditLogPage;
    error?: string;
  } | null>(null);

  const query = useMemo(() => {
    const params = new URLSearchParams();
    if (filters.category) params.set("category", filters.category);
    if (filters.action) params.set("action", filters.action);
    if (filters.actor) params.set("actor", filters.actor);
    if (filters.role) params.set("role", filters.role);
    if (filters.sensitive) params.set("sensitive", "true");
    if (search) params.set("q", search);
    return params.toString();
  }, [filters, search]);
  const requestKey = `${page}:${query}`;
  const data = result?.requestKey === requestKey ? result.data : undefined;
  const error = result?.requestKey === requestKey ? result.error : undefined;
  const actors = data?.actors ?? [];
  const loading = !data && !error;

  useEffect(() => {
    const nextSearch = searchInput.trim();
    if (nextSearch === search) return;
    const timer = setTimeout(() => {
      setSearch(nextSearch);
      setPage(0);
      setExpandedIds(new Set());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput, search]);

  useEffect(() => {
    const controller = new AbortController();
    api
      .get<AuditLogPage>("/admin/audit-log", {
        params: {
          limit: PAGE_SIZE,
          offset: page * PAGE_SIZE,
          ...Object.fromEntries(new URLSearchParams(query)),
        },
        signal: controller.signal,
      })
      .then(({ data: response }) => {
        if (controller.signal.aborted) return;
        setResult({ requestKey, data: response });
        if (!query && response.actors) setKnownActors(response.actors);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setResult({ requestKey, error: getApiErrorMessage(err, t("failed_to_load_data")) });
      });
    return () => controller.abort();
  }, [page, query, requestKey, t]);

  function updateFilters(next: Partial<typeof DEFAULT_FILTERS>) {
    setFilters((current) => ({ ...current, ...next }));
    setPage(0);
    setExpandedIds(new Set());
  }

  function resetFilters() {
    updateFilters(DEFAULT_FILTERS);
    setSearchInput("");
    setSearch("");
  }

  function selectActor(username: string) {
    updateFilters({ actor: username });
    setViewMode("stream");
  }

  function toggleExpand(id: string) {
    setExpandedIds((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const actorOptions = new Map([...knownActors, ...actors].map((actor) => [actor.username, actor]));
  const selectedActor = actorOptions.get(filters.actor);
  const activeFilters = [
    { key: "category", label: filters.category && categoryLabel(filters.category, t), clear: { category: "" as const } },
    { key: "actor", label: selectedActor?.displayName ?? filters.actor, clear: { actor: "" } },
    { key: "role", label: filters.role && t(ROLE_OPTIONS[filters.role]), clear: { role: "" as const } },
    { key: "action", label: filters.action && actionLabel(filters.action, t), clear: { action: "" } },
    { key: "sensitive", label: filters.sensitive && t("audit_only_sensitive"), clear: { sensitive: false } },
  ].filter(({ label }) => label);

  const dateFormat = new Intl.DateTimeFormat(t("en_gb"), { dateStyle: "medium" });
  const timeFormat = new Intl.DateTimeFormat(t("en_gb"), { timeStyle: "medium", hourCycle: "h23" });
  const exportHref = `/api/bff/admin/audit-log/export${query ? `?${query}` : ""}`;
  const tableHead = "px-4 py-3 text-start text-xs font-semibold text-ink-700";

  return (
    <div className="flex min-w-0 flex-col gap-5">
      <header>
        <h1 className="text-2xl font-bold text-ink-900">{t("audit_title")}</h1>
        <p className="mt-1 text-sm text-ink-700">{t("audit_subtitle")}</p>
      </header>

      <section aria-label={t("audit_title")} className="min-w-0 rounded-xl border border-line bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-x-4 border-b border-line px-4">
          <div role="group" aria-label={t("audit_view_label")} className="flex flex-wrap gap-x-5">
            {(["stream", "actors"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                aria-pressed={viewMode === mode}
                onClick={() => setViewMode(mode)}
                className={`-mb-px border-b-2 py-3 text-sm font-semibold ${
                  viewMode === mode
                    ? "border-saed-500 text-ink-900"
                    : "border-transparent text-ink-700 hover:text-ink-900"
                }`}
              >
                {t(mode === "stream" ? "audit_view_stream" : "audit_view_actors")}
              </button>
            ))}
          </div>
          {data && (
            <p role="status" className="py-2 text-xs tabular-nums text-ink-500">
              {viewMode === "stream"
                ? t("audit_event_count", { count: data.total.toLocaleString(t("en_gb")) })
                : t("audit_actor_count", { count: actors.length.toLocaleString(t("en_gb")) })}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-3 px-4 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full min-w-0 sm:max-w-md sm:flex-1">
              <Search aria-hidden="true" size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-500" />
              <Input
                type="search"
                aria-label={t("search_by_actor_student_school")}
                placeholder={t("search_by_actor_student_school")}
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                className="pl-9 placeholder:text-ink-500"
              />
            </div>
            <Button
              type="button"
              variant="secondary"
              aria-expanded={filtersOpen}
              aria-controls={filterPanelId}
              onClick={() => setFiltersOpen(!filtersOpen)}
            >
              <ListFilter aria-hidden="true" size={17} />
              {t("audit_filters")}
              {activeFilters.length > 0 && (
                <span className="rounded bg-background px-1.5 text-xs tabular-nums">{activeFilters.length}</span>
              )}
            </Button>
            <a
              href={exportHref}
              className="touch-target ml-auto inline-flex items-center gap-2 rounded-xl border border-line px-3.5 py-2 text-sm font-semibold text-ink-900 hover:bg-background"
            >
              <Download aria-hidden="true" size={16} />
              {t("export_csv")}
            </a>
          </div>

          <div id={filterPanelId} hidden={!filtersOpen}>
            <div className="grid gap-3 rounded-lg border border-line bg-background/50 p-3 sm:grid-cols-2 xl:grid-cols-4">
              <Select label={t("audit_category")} value={filters.category} onChange={(e) => updateFilters({ category: e.target.value as AuditCategory | "" })}>
                <option value="">{t("audit_cat_all")}</option>
                {CATEGORIES.map((category) => (
                  <option key={category} value={category}>{categoryLabel(category, t)}</option>
                ))}
              </Select>
              <Select label={t("audit_actor")} value={filters.actor} onChange={(e) => updateFilters({ actor: e.target.value })}>
                <option value="">{t("audit_all_actors")}</option>
                {filters.actor && !selectedActor && <option value={filters.actor}>@{filters.actor}</option>}
                {Array.from(actorOptions.values(), (actor) => (
                  <option key={actor.userId} value={actor.username}>{actor.displayName} (@{actor.username})</option>
                ))}
              </Select>
              <Select label={t("audit_role")} value={filters.role} onChange={(e) => updateFilters({ role: e.target.value as Role | "" })}>
                <option value="">{t("audit_all_roles")}</option>
                {Object.entries(ROLE_OPTIONS).map(([value, label]) => (
                  <option key={value} value={value}>{t(label)}</option>
                ))}
              </Select>
              <Select label={t("action")} value={filters.action} onChange={(e) => updateFilters({ action: e.target.value })}>
                <option value="">{t("all_actions")}</option>
                {AUDIT_ACTION_OPTIONS.map((action) => (
                  <option key={action} value={action}>{actionLabel(action, t)}</option>
                ))}
              </Select>
              <label className="flex min-h-9 items-center gap-2 text-sm text-ink-700 sm:col-span-2">
                <input
                  type="checkbox"
                  checked={filters.sensitive}
                  onChange={(e) => updateFilters({ sensitive: e.target.checked })}
                  className="size-4 accent-saed-500"
                />
                {t("audit_only_sensitive")}
              </label>
            </div>
          </div>

          {(activeFilters.length > 0 || searchInput.trim()) && (
            <div className="flex flex-wrap items-center gap-2">
              {activeFilters.map(({ key, label, clear }) => (
                <button
                  key={key}
                  type="button"
                  aria-label={t("audit_remove_filter", { label: String(label) })}
                  onClick={() => updateFilters(clear)}
                  className="inline-flex min-h-8 items-center gap-2 rounded-md border border-line bg-background px-2.5 text-xs text-ink-900 hover:border-ink-500"
                >
                  {label}<span aria-hidden="true">×</span>
                </button>
              ))}
              <button type="button" onClick={resetFilters} className="min-h-8 px-1 text-sm font-medium text-ink-700 underline underline-offset-4">
                {t("audit_reset_filters")}
              </button>
            </div>
          )}
        </div>

        <div aria-busy={loading} className="border-t border-line">
          {loading && <p role="status" className="px-4 py-10 text-center text-sm text-ink-700">{t("loading")}</p>}
          {error && <div className="p-4"><AlertBanner tone="error">{error}</AlertBanner></div>}
          {data && (viewMode === "actors" ? (
            actors.length ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[50rem] text-sm">
                  <thead className="border-b border-line bg-background/60">
                    <tr>
                      <th scope="col" className={tableHead}>{t("audit_actor")}</th>
                      <th scope="col" className={tableHead}>{t("audit_role")}</th>
                      <th scope="col" className={tableHead}>{t("audit_stat_scoring")}</th>
                      <th scope="col" className={tableHead}>{t("audit_stat_queue")}</th>
                      <th scope="col" className={tableHead}>{t("audit_stat_approval")}</th>
                      <th scope="col" className={tableHead}>{t("audit_stat_sensitive")}</th>
                      <th scope="col" className={tableHead}>{t("audit_latest_event")}</th>
                      <th scope="col" className={tableHead}>{t("audit_view_stream")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {actors.map((person) => (
                      <tr key={person.userId} className="hover:bg-background/50">
                        <td className="px-4 py-3">
                          <div className="font-semibold text-ink-900">{person.displayName}</div>
                          <div className="break-all text-xs text-ink-500">@{person.username}</div>
                        </td>
                        <td className="px-4 py-3"><RoleBadge role={person.role} /></td>
                        <td className="px-4 py-3 tabular-nums text-ink-900">{person.scoringCount}</td>
                        <td className="px-4 py-3 tabular-nums text-ink-900">{person.queueCount}</td>
                        <td className="px-4 py-3 tabular-nums text-ink-900">{person.approvalCount}</td>
                        <td className="px-4 py-3 tabular-nums text-ink-900">{person.sensitiveCount}</td>
                        <td className="px-4 py-3">
                          <div className="text-ink-900">{actionLabel(person.latestAction, t)}</div>
                          <time dateTime={person.latestAt} className="text-xs tabular-nums text-ink-500">
                            {dateFormat.format(new Date(person.latestAt))} · {timeFormat.format(new Date(person.latestAt))}
                          </time>
                        </td>
                        <td className="px-4 py-3">
                          <button type="button" onClick={() => selectActor(person.username)} className="py-1 font-medium text-saed-600 underline underline-offset-4">
                            {t("audit_view_person_logs", { count: person.totalCount })}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <p role="status" className="px-4 py-10 text-center text-sm text-ink-700">{t("no_entries_found")}</p>
          ) : (
            <>
              {data.items.length ? (
                <div className="@container">
                  <table role="table" className="w-full table-fixed text-sm @max-[44rem]:block">
                    <thead className="border-b border-line bg-background/60 @max-[44rem]:sr-only">
                      <tr>
                        <th scope="col" className={`${tableHead} w-32`}>{t("time")}</th>
                        <th scope="col" className={`${tableHead} w-[23%]`}>{t("audit_actor")}</th>
                        <th scope="col" className={tableHead}>{t("audit_event")}</th>
                        <th scope="col" className={`${tableHead} w-[22%]`}>{t("audit_change")}</th>
                      </tr>
                    </thead>
                    <tbody role="rowgroup" className="divide-y divide-line @max-[44rem]:block">
                      {data.items.map((entry) => {
                        const meta = getEntryMeta(entry);
                        const subject = describeSubject(entry, t);
                        const diff = extractDiffPair(entry, t);
                        const changeText = diff ? null : describeChange(entry, t);
                        const isExpanded = expandedIds.has(entry.id);
                        const detailId = `audit-entry-${entry.id}`;
                        const createdAt = new Date(entry.createdAt);
                        const username = entry.performedByUsername;

                        return (
                          <Fragment key={entry.id}>
                            <tr role="row" className="align-top hover:bg-background/50 @max-[44rem]:grid @max-[44rem]:grid-cols-[auto_minmax(0,1fr)] @max-[44rem]:gap-x-3 @max-[44rem]:px-4 @max-[44rem]:py-3">
                              <td role="cell" className="px-4 py-3 @max-[44rem]:p-0">
                                <time dateTime={entry.createdAt} className="block whitespace-nowrap tabular-nums">
                                  <span className="block font-medium text-ink-900">{timeFormat.format(createdAt)}</span>
                                  <span className="block text-xs text-ink-500">{dateFormat.format(createdAt)}</span>
                                </time>
                              </td>
                              <td role="cell" className="px-4 py-3 [overflow-wrap:anywhere] @max-[44rem]:p-0">
                                {username ? (
                                  <button
                                    type="button"
                                    onClick={() => selectActor(username)}
                                    className="text-start font-semibold text-ink-900 hover:text-saed-600 hover:underline"
                                  >
                                    {entry.performedByDisplayName}
                                  </button>
                                ) : <p className="font-semibold text-ink-900">{entry.performedByDisplayName}</p>}
                                <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-500">
                                  {username && <span>@{username}</span>}
                                  {entry.performedByRole && <RoleBadge role={entry.performedByRole} />}
                                </div>
                              </td>
                              <td role="cell" className="px-4 py-3 [overflow-wrap:anywhere] @max-[44rem]:col-span-2 @max-[44rem]:mt-2 @max-[44rem]:p-0">
                                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-semibold text-ink-900">
                                  <span>{actionLabel(entry.action, t)}</span>
                                  {meta.severity !== "INFO" && (
                                    <span className="rounded bg-saed-50 px-1.5 py-0.5 text-xs font-medium text-saed-600">{t("audit_sensitive_badge")}</span>
                                  )}
                                </div>
                                <p className="text-xs text-ink-500">{categoryLabel(meta.category, t)} · {entityLabel(entry.entityType, t)}</p>
                                {subject && <p className="mt-1 text-sm text-ink-700">{subject}</p>}
                                {entry.reason && <p className="mt-1 text-xs text-ink-500">{t("reason")} · {entry.reason}</p>}
                              </td>
                              <td role="cell" className="px-4 py-3 [overflow-wrap:anywhere] @max-[44rem]:col-span-2 @max-[44rem]:flex @max-[44rem]:flex-wrap @max-[44rem]:items-baseline @max-[44rem]:gap-x-3 @max-[44rem]:p-0">
                                {diff ? (
                                  <div className="flex flex-wrap items-baseline gap-x-1.5 font-medium tabular-nums text-ink-900">
                                    {diff.from !== null && <><span className="text-ink-500">{diff.from}</span><span>→</span></>}
                                    <span>{diff.to}</span>
                                  </div>
                                ) : changeText && <p className="line-clamp-2 text-ink-700">{changeText}</p>}
                                {entry.changes.length > 0 ? (
                                  <button
                                    type="button"
                                    aria-expanded={isExpanded}
                                    aria-controls={isExpanded ? detailId : undefined}
                                    onClick={() => toggleExpand(entry.id)}
                                    className="inline-flex min-h-8 items-center gap-1 text-xs font-medium text-saed-600 hover:underline"
                                  >
                                    {isExpanded ? t("audit_hide_fields") : t("audit_show_fields", { count: entry.changes.length })}
                                    <ChevronDown aria-hidden="true" size={14} className={isExpanded ? "rotate-180" : ""} />
                                  </button>
                                ) : <span className="text-ink-500">–</span>}
                              </td>
                            </tr>
                            {isExpanded && entry.changes.length > 0 && (
                              <tr role="row" id={detailId} className="bg-background/60 @max-[44rem]:block">
                                <td role="cell" colSpan={4} className="px-4 py-3 @max-[44rem]:block">
                                  <table className="w-full table-fixed text-xs [overflow-wrap:anywhere]">
                                    <thead>
                                      <tr className="text-ink-700">
                                        <th scope="col" className="px-2 pb-2 text-start">{t("audit_field")}</th>
                                        <th scope="col" className="px-2 pb-2 text-start">{t("audit_before")}</th>
                                        <th scope="col" className="px-2 pb-2 text-start">{t("audit_after")}</th>
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-line border-t border-line font-mono">
                                      {entry.changes.map((change, index) => (
                                        <tr key={`${change.fieldName}-${index}`}>
                                          <th scope="row" className="px-2 py-2 text-start font-normal text-ink-700">{change.fieldName}</th>
                                          <td className="whitespace-pre-wrap px-2 py-2 text-ink-700">{change.oldValue ?? "–"}</td>
                                          <td className="whitespace-pre-wrap px-2 py-2 font-semibold text-ink-900">{change.newValue ?? "–"}</td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </td>
                              </tr>
                            )}
                          </Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : <p role="status" className="px-4 py-10 text-center text-sm text-ink-700">{t("no_entries_found")}</p>}
              {data.total > PAGE_SIZE && (
                <div className="border-t border-line px-4 py-2">
                  <PaginationBar
                    total={data.total}
                    page={page}
                    pageSize={PAGE_SIZE}
                    onPageChange={(nextPage) => {
                      setPage(nextPage);
                      setExpandedIds(new Set());
                    }}
                  />
                </div>
              )}
            </>
          ))}
        </div>
      </section>
    </div>
  );
}
