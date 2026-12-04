import type { PillTone } from "@/components/ui/StatusPill";
import type { RecoveryStage } from "./types";

/** Prefer the API status string when present. */
export function stageLabel(stage: RecoveryStage, statusLabel?: string): string {
  if (statusLabel?.trim()) return statusLabel.trim();
  switch (stage) {
    case "grace":
      return "Grace Period";
    case "suspended":
      return "Suspended";
  }
}

export function stageTone(stage: RecoveryStage, statusLabel?: string): PillTone {
  const s = (statusLabel ?? "").toLowerCase();
  if (s.includes("exhaust")) return "danger";
  switch (stage) {
    case "grace":
      return "warning";
    case "suspended":
      return "danger";
  }
}
