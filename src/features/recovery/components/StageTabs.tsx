"use client";

import type { StageFilter, StageTab } from "../types";

type Props = {
  tabs: StageTab[];
  selected: StageFilter;
  onSelect: (stage: StageFilter) => void;
};

/** Stage filter cards above the recovery table. */
export function StageTabs({ tabs, selected, onSelect }: Props) {
  return (
    <div
      role="group"
      aria-label="Recovery stages"
      className="grid grid-cols-[repeat(auto-fill,minmax(170px,1fr))] gap-3"
    >
      {tabs.map((tab) => {
        const pressed = tab.id === selected;
        return (
          <button
            key={tab.id}
            type="button"
            aria-pressed={pressed}
            onClick={() => onSelect(tab.id)}
            className={`flex cursor-pointer flex-col gap-1 rounded-xl bg-white px-4 py-3.5 text-left font-inherit ${
              pressed ? "border-2 border-blue-600" : "border border-line hover:border-field-border"
            }`}
          >
            <span className="text-[13px] text-slate">{tab.label}</span>
            <span className={`text-2xl font-extrabold tabular-nums ${tab.toneClass}`}>{tab.count}</span>
          </button>
        );
      })}
    </div>
  );
}
