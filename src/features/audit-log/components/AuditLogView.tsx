"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { FilterSelect } from "@/components/ui/FilterSelect";
import { Pagination } from "@/components/ui/Pagination";
import { loadAllAuditsAction } from "../actions";
import {
  actionOptions,
  defaultAuditLogFilters,
  filterAuditLog,
  moduleOptions,
  type AuditLogFilters,
} from "../filters";
import { AUDIT_LOG_PAGE_SIZE, type AuditLogEntry } from "../types";
import { AuditLogDetail } from "./AuditLogDetail";
import { AuditLogTable } from "./AuditLogTable";

/**
 * Audit Log workspace — GET /membership/v1/recurring/audits.
 * Load all rows once, filter + paginate on the client.
 */
export function AuditLogView() {
  const [entries, setEntries] = useState<AuditLogEntry[]>([]);
  const [filters, setFilters] = useState<AuditLogFilters>(defaultAuditLogFilters);
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [error, setError] = useState<{ message: string; hint?: string } | null>(null);
  const [loading, startLoad] = useTransition();
  const detailRef = useRef<HTMLDivElement>(null);

  function reload() {
    startLoad(async () => {
      const result = await loadAllAuditsAction();
      if (!result.ok) {
        setError({ message: result.message, hint: result.hint });
        setEntries([]);
        setSelectedId(null);
        return;
      }
      setError(null);
      setEntries(result.entries);
      setSelectedId(null);
    });
  }

  useEffect(() => {
    reload();
  }, []);

  const modules = useMemo(() => moduleOptions(entries), [entries]);
  const actions = useMemo(() => actionOptions(entries), [entries]);
  const filtered = useMemo(() => filterAuditLog(entries, filters), [entries, filters]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / AUDIT_LOG_PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageRows = filtered.slice(
    (currentPage - 1) * AUDIT_LOG_PAGE_SIZE,
    currentPage * AUDIT_LOG_PAGE_SIZE,
  );

  const selected = selectedId
    ? (filtered.find((r) => r.id === selectedId) ?? null)
    : null;

  function changeFilters(next: AuditLogFilters) {
    setFilters(next);
    setPage(1);
    setSelectedId(null);
  }

  function select(id: string) {
    setSelectedId(id);
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    requestAnimationFrame(() => {
      detailRef.current?.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
    });
  }

  const defaults = defaultAuditLogFilters();
  const isDefault =
    filters.search === defaults.search &&
    filters.module === defaults.module &&
    filters.action === defaults.action;

  return (
    <div className="relative flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="search"
          aria-label="Search audit log"
          placeholder="Search event, module, actor or key"
          value={filters.search}
          onChange={(e) => changeFilters({ ...filters, search: e.target.value })}
          className="h-10 max-w-[320px] flex-[1_1_240px] rounded-lg border border-field-border bg-white px-3 text-sm text-ink placeholder:text-slate"
        />
        <FilterSelect
          label="Module"
          value={filters.module}
          options={modules}
          onChange={(module) => changeFilters({ ...filters, module })}
        />
        <FilterSelect
          label="Action"
          value={filters.action}
          options={actions}
          onChange={(action) => changeFilters({ ...filters, action })}
        />
        <button
          type="button"
          onClick={() => changeFilters(defaultAuditLogFilters())}
          disabled={isDefault}
          className="h-10 rounded-lg border border-field-border bg-white px-3.5 text-sm font-semibold text-heading hover:bg-field-bg disabled:cursor-default disabled:opacity-45"
        >
          Reset
        </button>
        <span role="status" className="ml-auto text-[13px] text-slate">
          {filtered.length} of {entries.length}
        </span>
      </div>

      {error && (
        <div className="rounded-[10px] border border-danger/30 bg-danger-bg px-4 py-3 text-[13px] leading-5 text-danger">
          <p className="m-0 font-semibold">{error.message}</p>
          {error.hint && <p className="mt-1 mb-0 text-danger/90">{error.hint}</p>}
        </div>
      )}

      {!error && loading && entries.length === 0 && (
        <p
          role="status"
          className="rounded-xl border border-line bg-white px-5 py-10 text-center text-sm text-slate"
        >
          Loading audit log…
        </p>
      )}

      {!error && !(loading && entries.length === 0) && (
        <section
          aria-label="Audit log list"
          className="overflow-hidden rounded-xl border border-line bg-white"
        >
          <AuditLogTable
            rows={pageRows}
            selectedId={selectedId}
            emptyMessage="No audit events match these filters."
            onSelect={select}
          />
          <Pagination
            page={currentPage}
            pageSize={AUDIT_LOG_PAGE_SIZE}
            totalItems={filtered.length}
            onPageChange={setPage}
          />
        </section>
      )}

      <div ref={detailRef}>{selected && <AuditLogDetail entry={selected} />}</div>
    </div>
  );
}
