"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { StatusPill } from "@/components/ui/StatusPill";
import { formatDate, formatRupiah, formatShortDate } from "@/features/dashboard/format";
import { deadlineLabel, retriesLabel } from "../filters";
import { stageLabel, stageTone } from "../status";
import type { RecoveryCase } from "../types";
import { CheckPaymentModal } from "./CheckPaymentModal";
import { RetriesModal } from "./RetriesModal";

const th = "px-4 py-2.5 text-left text-xs font-semibold text-slate whitespace-nowrap";
const td = "px-4 py-3 align-middle";

type Props = {
  rows: RecoveryCase[];
  today: string;
  onRetry: (row: RecoveryCase) => void;
  onRemind: (row: RecoveryCase) => void;
  onReview: (row: RecoveryCase) => void;
  /** Ids of the ticked rows (used for the bulk actions). */
  selectedIds: ReadonlySet<string>;
  onToggleRow: (id: string) => void;
  /** Tick every selectable row, or untick them all when they are all ticked already. */
  onToggleAll: () => void;
  /** A retry's payment was confirmed, so the page should reload. */
  onPaymentChecked: () => void;
};

/** A case can be ticked when at least one bulk action (Retry or Remind) is available for it. */
export function isSelectable(row: RecoveryCase): boolean {
  return row.actions.retry || row.actions.remind;
}

const checkbox = "h-4 w-4 cursor-pointer accent-blue-600 disabled:cursor-default disabled:opacity-40";
const menuItem =
  "block w-full border-0 bg-transparent px-3 py-2 text-left text-[13px] font-semibold whitespace-nowrap text-heading no-underline hover:bg-field-bg";
/** Wide enough for "Check payment", so the menu stays inside the Actions column. */
const MENU_WIDTH = 176;

/** One menu instead of a row of buttons, so the Actions column stays narrow. */
function RowMenu({
  row,
  onRetry,
  onRemind,
  onCheck,
}: {
  row: RecoveryCase;
  onRetry: () => void;
  onRemind: () => void;
  onCheck: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [place, setPlace] = useState({ top: 0, left: 0 });
  const menuRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const canCheck = Boolean(row.cycle_id) && row.retriesUsed > 0;

  function position() {
    const button = buttonRef.current;
    if (!button) return;
    const rect = button.getBoundingClientRect();
    const cell = button.closest("td")?.getBoundingClientRect() ?? rect;
    const menuHeight = 170;
    const top = rect.bottom + menuHeight > window.innerHeight ? rect.top - menuHeight : rect.bottom + 4;
    // Line the menu up with the Actions column so it does not cover Status.
    const left = Math.max(8, cell.right - MENU_WIDTH);
    setPlace({ top, left });
  }

  function toggle() {
    if (open) {
      setOpen(false);
      return;
    }
    position();
    setOpen(true);
  }

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: MouseEvent) => {
      const target = event.target as Node;
      if (menuRef.current?.contains(target) || panelRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    const close = () => setOpen(false);
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [open]);

  return (
    <div ref={menuRef} className="relative flex justify-end">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={toggle}
        className="h-8 rounded-lg border border-field-border bg-white px-2.5 text-[13px] font-semibold text-heading hover:bg-field-bg"
      >
        Actions
      </button>
      {open &&
        createPortal(
        <div
          ref={panelRef}
          role="menu"
          style={{ top: place.top, left: place.left, width: MENU_WIDTH }}
          className="fixed z-30 overflow-hidden rounded-lg border border-line bg-white py-1 shadow-[0_8px_24px_rgba(16,24,40,0.12)]"
        >
          {row.actions.view && (
            <Link
              role="menuitem"
              href={`/subscriptions/${row.subscriptionId}`}
              prefetch={false}
              onClick={() => setOpen(false)}
              className={menuItem}
            >
              View
            </Link>
          )}
          {row.actions.retry && (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onRetry();
              }}
              className={menuItem}
            >
              Retry
            </button>
          )}
          {canCheck && (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onCheck();
              }}
              className={menuItem}
            >
              Check payment
            </button>
          )}
          {row.actions.remind && (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onRemind();
              }}
              className={menuItem}
            >
              Remind
            </button>
          )}
        </div>,
          document.body,
        )}
    </div>
  );
}

export function RecoveryTable({
  rows,
  today,
  onRetry,
  onRemind,
  onReview,
  selectedIds,
  onToggleRow,
  onToggleAll,
  onPaymentChecked,
}: Props) {
  // The case whose retry attempts are open, and the case whose payment check is open.
  const [retriesFor, setRetriesFor] = useState<RecoveryCase | null>(null);
  const [checkFor, setCheckFor] = useState<RecoveryCase | null>(null);
  const closeRetries = useCallback(() => setRetriesFor(null), []);
  const closeCheck = useCallback(() => setCheckFor(null), []);

  // Header checkbox: ticked when every selectable row is ticked, "mixed" when only some are.
  const selectableCount = rows.filter(isSelectable).length;
  const tickedCount = rows.filter((row) => isSelectable(row) && selectedIds.has(row.id)).length;
  const allTicked = selectableCount > 0 && tickedCount === selectableCount;
  const headerRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (headerRef.current) headerRef.current.indeterminate = tickedCount > 0 && !allTicked;
  }, [tickedCount, allTicked]);

  return (
    <>
    <div className="relative overflow-x-auto">
      <table className="w-full border-collapse text-[13px]">
        <caption className="sr-only">Recovery queue</caption>
        <thead className="bg-field-bg">
          <tr>
            <th scope="col" className={`${th} w-10 pr-0`}>
              <input
                ref={headerRef}
                type="checkbox"
                checked={allTicked}
                disabled={selectableCount === 0}
                onChange={onToggleAll}
                aria-label="Select all cases that can be retried or reminded"
                className={checkbox}
              />
            </th>
            <th scope="col" className={th}>
              Member
            </th>
            <th scope="col" className={`${th} text-right`}>
              Amount due
            </th>
            <th scope="col" className={th}>
              Cycle date
            </th>
            <th scope="col" className={th}>
              Grace deadline
            </th>
            <th scope="col" className={th}>
              Retries
            </th>
            <th scope="col" className={th}>
              Status
            </th>
            <th scope="col" className={`${th} sticky right-0 w-44 bg-field-bg text-right`}>
              Actions
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const deadline = deadlineLabel(row, today);
            const subtitle =
              // row.memberSubtitle ||
              [row.reason, row.club].filter(Boolean).join(" · ");
            const selectable = isSelectable(row);
            return (
              <tr
                key={row.id}
                className={`border-t border-line-soft ${selectable && selectedIds.has(row.id) ? "bg-blue-50/60" : ""}`}
              >
                <td className={`${td} w-10 pr-0`}>
                  <input
                    type="checkbox"
                    checked={selectable && selectedIds.has(row.id)}
                    disabled={!selectable}
                    onChange={() => onToggleRow(row.id)}
                    aria-label={`Select ${row.memberName}`}
                    className={checkbox}
                  />
                </td>
                <td className={`${td} max-w-[220px]`}>
                  <Link
                    href={`/subscriptions/${row.subscriptionId}`}
                    prefetch={false}
                    className="block truncate text-sm font-bold text-ink no-underline hover:underline"
                  >
                    {row.memberName}
                  </Link>
                  {<div className="text-xs text-slate">{row.club}</div> }
                </td>
                <td className={`${td} text-right font-bold whitespace-nowrap tabular-nums`}>
                  {row.amountDueLabel ||
                    (row.amountDue > 0 ? formatRupiah(row.amountDue) : "—")}
                </td>
                <td className={`${td} whitespace-nowrap text-heading`}>
                  {formatDate(row.failedAt)}
                </td>
                <td
                  className={`${td} whitespace-nowrap ${
                    deadline.urgent ? "font-bold text-warning" : "text-heading"
                  }`}
                >
                  
                  {<div
                    className={`text-xs ${
                      row.grace_days_left <= 5 ? "text-orange-500" : "text-red-500"
                    }`}
                  >
                    <b>{row.graceEndsAt ? formatDate(row.graceEndsAt) : "—"}</b> <br/>
                    {row.graceDeadlineLabel}
                  </div>}
                </td>
                <td className={`${td} tabular-nums text-heading`}>
                  {row.cycle_id ? (
                    <button
                      type="button"
                      onClick={() => setRetriesFor(row)}
                      aria-haspopup="dialog"
                      aria-label={`Show retry attempts for ${row.memberName} (${retriesLabel(row)})`}
                      className="cursor-pointer border-0 bg-transparent p-0 font-semibold text-blue-600 tabular-nums hover:underline"
                    >
                      {retriesLabel(row)}
                    </button>
                  ) : (
                    retriesLabel(row)
                  )}
                </td>
                <td className={td}>
                  <StatusPill
                    label={stageLabel(row.stage, row.statusLabel)}
                    tone={stageTone(row.stage, row.statusLabel)}
                  />
                </td>
                <td
                  className={`${td} sticky right-0 w-44 ${
                    selectable && selectedIds.has(row.id) ? "bg-blue-50" : "bg-white"
                  }`}
                >
                  <RowMenu
                    row={row}
                    onRetry={() => onRetry(row)}
                    onRemind={() => onRemind(row)}
                    onCheck={() => setCheckFor(row)}
                  />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {rows.length === 0 && (
        <p className="m-0 border-t border-line-soft px-4 py-8 text-center text-sm text-slate">
          No cases in this stage.
        </p>
      )}
    </div>
    {retriesFor ? <RetriesModal key={retriesFor.id} row={retriesFor} onClose={closeRetries} /> : null}
    {checkFor ? (
      <CheckPaymentModal key={checkFor.id} row={checkFor} onClose={closeCheck} onPaid={onPaymentChecked} />
    ) : null}
    </>
  );
}
