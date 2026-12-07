"use client";

import { useEffect, useMemo, useState } from "react";
import { RecoveryToast } from "@/features/recovery/components/RecoveryToast";
import {
  CHANNELS,
  NOTIFICATION_TEMPLATES,
  TEMPLATE_VARIABLES,
  defaultDraft,
  fillVariables,
  loadTemplateOverrides,
  sameDraft,
  saveTemplateOverrides,
  type Channel,
  type NotificationTemplate,
  type TemplateDraft,
  type TemplateStatus,
} from "../templates";

const DEFAULT_SELECTED = 3; // Payment Failure

/** Status pill colours, following the design's tones. */
const STATUS_STYLE: Record<TemplateStatus, string> = {
  Active: "bg-success-bg text-success",
  Draft: "bg-neutral-bg text-neutral",
};

function StatusPill({ status }: { status: TemplateStatus }) {
  return (
    <span
      className={`inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold whitespace-nowrap ${STATUS_STYLE[status]}`}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
}

const inputClass =
  "w-full rounded-lg border border-field-border bg-white px-3 text-sm text-ink box-border";

/**
 * Notification templates editor.
 * Pick an event on the left, edit its message on the right. Edits stay in the browser until Save.
 */
export function NotificationsView() {
  const [overrides, setOverrides] = useState<Record<string, TemplateDraft>>({});
  const [drafts, setDrafts] = useState<Record<string, TemplateDraft>>({});
  const [ready, setReady] = useState(false);
  const [selected, setSelected] = useState(DEFAULT_SELECTED);
  const [toast, setToast] = useState("");

  // localStorage only exists in the browser, so the saved templates load after the first render.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOverrides(loadTemplateOverrides());
    setReady(true);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 3000);
    return () => clearTimeout(timer);
  }, [toast]);

  const template = NOTIFICATION_TEMPLATES[selected];

  /** The saved version of a template: an edit from storage if there is one, otherwise the design default. */
  function savedFor(item: NotificationTemplate): TemplateDraft {
    return overrides[item.key] ?? defaultDraft(item);
  }

  const saved = savedFor(template);
  const current = drafts[template.key] ?? saved;
  const dirtyKeys = NOTIFICATION_TEMPLATES.filter(
    (item) => drafts[item.key] !== undefined && !sameDraft(drafts[item.key], savedFor(item)),
  ).map((item) => item.key);
  const dirty = ready && !sameDraft(current, saved);

  const previewTitle = useMemo(() => fillVariables(current.title), [current.title]);
  const previewBody = useMemo(() => fillVariables(current.body), [current.body]);

  function edit(partial: Partial<TemplateDraft>) {
    setDrafts((prev) => ({ ...prev, [template.key]: { ...current, ...partial } }));
  }

  function insertVariable(name: string) {
    edit({ body: `${current.body} {${name}}` });
  }

  function toggleChannel(channel: Channel) {
    const next = current.channels.includes(channel)
      ? current.channels.filter((c) => c !== channel)
      : [...current.channels, channel];
    edit({ channels: next });
  }

  function discard() {
    setDrafts((prev) => {
      const next = { ...prev };
      delete next[template.key];
      return next;
    });
  }

  function save() {
    const nextOverrides = { ...overrides, [template.key]: current };
    saveTemplateOverrides(nextOverrides);
    setOverrides(nextOverrides);
    discard();
    setToast("Template saved.");
  }

  return (
    <div className="relative flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-end gap-2">
        {dirtyKeys.length > 0 && (
          <span className="inline-flex h-[26px] items-center rounded-full bg-info-bg px-2.5 text-xs font-bold text-info">
            {dirtyKeys.length} unsaved template{dirtyKeys.length === 1 ? "" : "s"}
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_420px]">
        <section
          aria-label="Templates"
          className="min-w-0 overflow-hidden rounded-xl border border-line bg-white"
        >
          <div className="overflow-x-auto">
            <div className="min-w-[640px]">
              <div className="grid min-h-10 grid-cols-[minmax(0,1.4fr)_minmax(0,1.1fr)_minmax(0,1.2fr)_minmax(0,1.3fr)_minmax(0,0.9fr)] items-center gap-3 bg-field-bg px-4 text-xs font-semibold text-slate">
                <span>Event</span>
                <span>Channel</span>
                <span>Trigger</span>
                <span>Template</span>
                <span>Status</span>
              </div>
              {NOTIFICATION_TEMPLATES.map((item, index) => {
                const active = index === selected;
                const value = drafts[item.key] ?? savedFor(item);
                return (
                  <div
                    key={item.key}
                    className={`grid grid-cols-[minmax(0,1.4fr)_minmax(0,1.1fr)_minmax(0,1.2fr)_minmax(0,1.3fr)_minmax(0,0.9fr)] items-center gap-3 border-t border-line-soft px-4 py-3 text-[13px] ${
                      active ? "bg-blue-50" : "bg-white"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelected(index)}
                      aria-current={active ? "true" : undefined}
                      className="cursor-pointer border-0 bg-transparent p-0 text-left text-sm font-bold text-ink"
                    >
                      {item.event}
                    </button>
                    <span className="text-heading">{value.channels.join(" · ") || "None"}</span>
                    <span className="text-heading">{item.trigger}</span>
                    <span className="truncate text-slate">{value.title}</span>
                    <StatusPill status={item.status} />
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <aside
          aria-label="Template editor"
          className="flex min-w-0 flex-col gap-4 rounded-xl border border-line bg-white p-5 xl:sticky xl:top-20"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex flex-col gap-0.5">
              <span className="text-xs font-bold tracking-[0.06em] text-slate uppercase">Edit template</span>
              <h2 className="m-0 text-lg font-bold">{template.event}</h2>
            </div>
            <StatusPill status={template.status} />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="notification-title" className="text-[13px] font-semibold text-heading">
              Notification title
            </label>
            <input
              id="notification-title"
              type="text"
              value={current.title}
              onChange={(e) => edit({ title: e.target.value })}
              className={`h-10 ${inputClass}`}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="notification-body" className="text-[13px] font-semibold text-heading">
              Message body
            </label>
            <textarea
              id="notification-body"
              rows={4}
              value={current.body}
              onChange={(e) => edit({ body: e.target.value })}
              className={`resize-y py-2.5 leading-5 ${inputClass}`}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-[13px] font-semibold text-heading">Dynamic variables · click to insert</span>
            <div className="flex flex-wrap gap-1.5">
              {Object.keys(TEMPLATE_VARIABLES).map((name) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => insertVariable(name)}
                  className="h-7 cursor-pointer rounded-md border border-[#c5d3f0] bg-blue-50 px-2 font-mono text-xs text-[#12357e]"
                >
                  {`{${name}}`}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-[13px] font-semibold text-heading">Channels</span>
            <div role="group" aria-label="Channels" className="flex flex-wrap gap-1.5">
              {CHANNELS.map((channel) => {
                const on = current.channels.includes(channel);
                return (
                  <button
                    key={channel}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggleChannel(channel)}
                    className={`h-9 cursor-pointer rounded-full border px-3.5 text-[13px] font-semibold ${
                      on ? "border-navy-900 bg-navy-900 text-white" : "border-field-border bg-white text-heading"
                    }`}
                  >
                    {channel}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-[13px] font-semibold text-heading">Trigger timing</span>
            <select
              aria-label="Trigger timing"
              disabled
              value={template.trigger}
              onChange={() => {}}
              className="h-10 rounded-lg border border-field-border bg-neutral-bg px-2.5 text-[13px] text-neutral"
            >
              <option>{template.trigger}</option>
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-[13px] font-semibold text-heading">Preview · sample member</span>
            <div className="rounded-2xl border border-[#dce6f7] bg-blue-50 p-3.5">
              <div className="flex gap-2.5 rounded-[14px] bg-white p-3 shadow-[0_2px_8px_rgba(16,24,40,0.08)]">
                <span
                  aria-hidden="true"
                  className="flex size-9 flex-none items-center justify-center rounded-[9px] bg-navy-900 text-[11px] font-extrabold text-gold-400"
                >
                  FTL
                </span>
                <div className="flex min-w-0 flex-col gap-0.5">
                  <span className="text-[11px] text-slate">FTL Stride · now</span>
                  <span className="text-sm font-bold">{previewTitle}</span>
                  <span className="text-[13px] leading-[19px] text-heading">{previewBody}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line-soft pt-4">
            <span
              className="mr-auto text-xs text-slate"
              title="Test sends need the notification API"
            >
              Test send needs the notification API
            </span>
            <button
              type="button"
              disabled={!dirty}
              onClick={discard}
              className="h-10 rounded-lg border border-field-border bg-white px-3.5 text-sm font-semibold text-heading hover:bg-field-bg disabled:cursor-default disabled:opacity-45 disabled:hover:bg-white"
            >
              Discard
            </button>
            <button
              type="button"
              disabled={!dirty}
              onClick={save}
              className="h-10 rounded-lg border-0 bg-blue-600 px-4 text-sm font-semibold text-white hover:opacity-95 disabled:cursor-default disabled:opacity-45"
            >
              Save template
            </button>
          </div>
        </aside>
      </div>

      <RecoveryToast message={toast} />
    </div>
  );
}
