import type { PillTone } from "@/components/ui/StatusPill";
import type { RecoveryStage } from "./types";

export function stageLabel(stage: RecoveryStage): string {
  switch (stage) {
    case "grace":
      return "Grace Period";
    case "suspended":
      return "Suspended";
    case "disputed":
      return "Disputed";
    case "recovered":
      return "Recovered";
  }
}

export function stageTone(stage: RecoveryStage): PillTone {
  switch (stage) {
    case "grace":
      return "warning";
    case "suspended":
      return "danger";
    case "disputed":
      return "danger";
    case "recovered":
      return "success";
  }
}
