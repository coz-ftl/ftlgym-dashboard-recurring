"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { SearchIcon } from "@/components/icons";

type Result = { id: string; memberName: string; clubName: string; packageTitle: string; status: string };
/** The answer for one typed query. */
type Answer = { query: string; results: Result[]; error?: string };

const MIN_CHARS = 2;
const DEBOUNCE_MS = 250;

/**
 * Top-bar search: type a member name, subscription ID, member ID or phone, pick a result
 * (mouse, or arrow keys + Enter) and the subscription detail page opens.
 */
export function MemberSearch() {
  const router = useRouter();
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [text, setText] = useState("");
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  const query = text.trim();
  const ready = query.length >= MIN_CHARS;
  // An answer only counts while it still belongs to what is typed (so Enter never opens a stale result).
  const current = answer && answer.query === query ? answer : null;
  const results = current?.results ?? [];
  const activeIndex = active < results.length ? active : -1;
  const showPanel = open && ready;
  const showList = showPanel && current !== null && !current.error && results.length > 0;

  useEffect(() => {
    if (query.length < MIN_CHARS) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(`/api/member-search?q=${encodeURIComponent(query)}`, {
          signal: controller.signal,
        });
        const body = (await response.json()) as { results?: Result[]; error?: string };
        if (!response.ok) throw new Error(body.error ?? "Search failed. Try again.");
        setAnswer({ query, results: body.results ?? [] });
      } catch (error) {
        if (controller.signal.aborted) return;
        setAnswer({
          query,
          results: [],
          error: error instanceof Error ? error.message : "Search failed. Try again.",
        });
      }
    }, DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onMouseDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onMouseDown);
    return () => document.removeEventListener("mousedown", onMouseDown);
  }, [open]);

  function go(result: Result) {
    router.push(`/subscriptions/${encodeURIComponent(result.id)}`);
    setOpen(false);
    setText("");
    setAnswer(null);
    setActive(-1);
    inputRef.current?.blur();
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      setOpen(false);
      return;
    }
    if (!showList) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((activeIndex + 1) % results.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive(activeIndex <= 0 ? results.length - 1 : activeIndex - 1);
    } else if (event.key === "Enter") {
      event.preventDefault();
      go(results[activeIndex >= 0 ? activeIndex : 0]);
    }
  }

  return (
    <div ref={rootRef} className="relative flex items-center">
      <span className="pointer-events-none absolute left-2.5 text-slate">
        <SearchIcon />
      </span>
      <input
        ref={inputRef}
        type="search"
        role="combobox"
        autoComplete="off"
        aria-label="Search members or subscriptions"
        aria-expanded={showPanel}
        aria-autocomplete="list"
        aria-controls={showList ? listId : undefined}
        aria-activedescendant={showList && activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined}
        placeholder="Search member, ID or subscription"
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          setActive(-1);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKeyDown}
        className="h-9 w-[260px] max-w-full rounded-lg border border-field-border bg-field-bg pr-3 pl-[34px] text-[13px] text-ink placeholder:text-slate"
      />

      {showPanel && (
        <div className="absolute top-full left-0 z-30 mt-1.5 w-[380px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-line bg-white shadow-[0_12px_32px_rgba(16,24,40,0.16)]">
          {current === null ? (
            <p role="status" className="m-0 px-4 py-3 text-[13px] text-slate">
              Searching…
            </p>
          ) : current.error ? (
            <p role="alert" className="m-0 px-4 py-3 text-[13px] text-danger">
              {current.error}
            </p>
          ) : results.length === 0 ? (
            <p role="status" className="m-0 px-4 py-3 text-[13px] text-slate">
              No member found for “{query}”.
            </p>
          ) : (
            <ul id={listId} role="listbox" aria-label="Members" className="m-0 list-none p-1">
              {results.map((result, index) => (
                <li
                  key={result.id}
                  id={`${listId}-${index}`}
                  role="option"
                  aria-selected={index === activeIndex}
                  onMouseEnter={() => setActive(index)}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => go(result)}
                  className={`flex cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2 ${
                    index === activeIndex ? "bg-field-bg" : ""
                  }`}
                >
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate text-[13px] font-bold text-ink">{result.memberName || "—"}</span>
                    <span className="truncate text-[11px] leading-4 text-slate">
                      Subscription {result.id} · {result.clubName || "—"} · {result.packageTitle || "—"}
                    </span>
                  </span>
                  <span className="shrink-0 text-[11px] font-semibold text-slate">{result.status}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
