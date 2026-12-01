"use client";

import { useEffect, useState } from "react";
import {
  DEFAULT_RECOVERY_RULES,
  loadRecoveryRules,
  RECOVERY_RULES_STORAGE_KEY,
  type RecoveryRules,
} from "./rules";

/** Current recovery rules on the client (defaults on the server, then localStorage after mount). */
export function useRecoveryRules(): RecoveryRules {
  const [rules, setRules] = useState<RecoveryRules>(DEFAULT_RECOVERY_RULES);

  useEffect(() => {
    function refresh() {
      setRules(loadRecoveryRules());
    }
    refresh();

    function onStorage(event: StorageEvent) {
      if (event.key === RECOVERY_RULES_STORAGE_KEY) refresh();
    }
    window.addEventListener("storage", onStorage);
    window.addEventListener("ftl-recovery-rules-changed", refresh);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("ftl-recovery-rules-changed", refresh);
    };
  }, []);

  return rules;
}
