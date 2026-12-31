"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useState, type FormEvent } from "react";
import { SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CheckboxGroupField, InputField, SelectField, onlyDigits, toOptions } from "@/components/member/fields";
import { StateCityFields } from "@/components/member/location-fields";
import {
  EmptyState,
  ListSkeleton,
  LoadMore,
  NeedsProfileNotice,
  PageHeader,
  ProfileCard,
} from "@/components/member/ui";
import { allItems, useSearch, type SearchFilters } from "@/lib/api/queries";
import {
  DIET_LABELS,
  GENDER_LABELS,
  MARITAL_LABELS,
  CASTE_OPTIONS,
} from "@/lib/profile/format";

/** Filter form state: everything as strings / string lists, mirrored in the URL. */
type Draft = {
  gender: string;
  ageMin: string;
  ageMax: string;
  heightMinCm: string;
  heightMaxCm: string;
  religion: string[];
  caste: string[];
  maritalStatus: string[];
  diet: string[];
  city: string;
  state: string;
  education: string;
  occupation: string;
  minIncomeLakh: string;
};

const LIST_KEYS = ["religion", "caste", "maritalStatus", "diet"] as const;
const TEXT_KEYS = ["gender", "ageMin", "ageMax", "heightMinCm", "heightMaxCm", "city", "state", "education", "occupation"] as const;

function draftFromUrl(params: URLSearchParams): Draft {
  const draft = {} as Draft;
  for (const key of TEXT_KEYS) draft[key] = params.get(key) ?? "";
  for (const key of LIST_KEYS) draft[key] = (params.get(key) ?? "").split(",").filter(Boolean);
  const income = params.get("minAnnualIncome");
  draft.minIncomeLakh = income ? String(+income / 1_00_000) : "";
  return draft;
}

function urlFromDraft(draft: Draft): string {
  const params = new URLSearchParams();
  for (const key of TEXT_KEYS) if (draft[key].trim()) params.set(key, draft[key].trim());
  for (const key of LIST_KEYS) if (draft[key].length) params.set(key, draft[key].join(","));
  if (draft.minIncomeLakh && !Number.isNaN(+draft.minIncomeLakh)) {
    params.set("minAnnualIncome", String(Math.round(+draft.minIncomeLakh * 1_00_000)));
  }
  return params.toString();
}

function filtersFromUrl(params: URLSearchParams): SearchFilters {
  const filters: Record<string, unknown> = {};
  for (const [key, value] of params) {
    if (!value) continue;
    if ((LIST_KEYS as readonly string[]).includes(key)) filters[key] = value.split(",").filter(Boolean);
    else if (["ageMin", "ageMax", "heightMinCm", "heightMaxCm", "minAnnualIncome"].includes(key)) {
      if (/^\d+$/.test(value)) filters[key] = +value;
    } else filters[key] = value;
  }
  return filters as SearchFilters;
}

export default function SearchView() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const filters = filtersFromUrl(params);
  const search = useSearch(filters);
  const items = allItems(search.data);
  const activeCount = Object.keys(filters).length;

  const [showFilters, setShowFilters] = useState(true);
  // Re-seed the form when the URL changes (back/forward).
  const urlKey = params.toString();
  const [seed, setSeed] = useState(urlKey);
  const [draft, setDraft] = useState<Draft>(() => draftFromUrl(params));
  if (seed !== urlKey) {
    setSeed(urlKey);
    setDraft(draftFromUrl(params));
  }

  const onStateChange = useCallback((state: string) => setDraft((d) => ({ ...d, state })), []);
  const onCityChange = useCallback((city: string) => setDraft((d) => ({ ...d, city })), []);
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value }));
  const text = (key: (typeof TEXT_KEYS)[number] | "minIncomeLakh") => ({
    value: draft[key],
    onChange: (e: { target: { value: string } }) => set(key, e.target.value),
  });

  /** Age and height boxes: digits only. */
  const num = (key: "ageMin" | "ageMax" | "heightMinCm" | "heightMaxCm", maxLength = 3) => ({
    value: draft[key],
    inputMode: "numeric" as const,
    pattern: "[0-9]*",
    maxLength,
    onChange: (e: { target: { value: string } }) => set(key, onlyDigits(e.target.value)),
  });

  const apply = (e: FormEvent) => {
    e.preventDefault();
    const qs = urlFromDraft(draft);
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };
  const clear = () => router.replace(pathname, { scroll: false });

  return (
    <div className="member-stack">
      <PageHeader
        eyebrow="Find your person"
        title={
          <>
            Search <em>members.</em>
          </>
        }
        description="By default you'll see members of the opposite gender. Only approved, visible profiles appear."
        action={
          <Button variant="outline" onClick={() => setShowFilters((s) => !s)} aria-expanded={showFilters}>
            <SlidersHorizontal aria-hidden="true" />
            Filters{activeCount ? ` (${activeCount})` : ""}
          </Button>
        }
      />

      {showFilters && (
        <form className="filter-panel" onSubmit={apply}>
          <div className="form-grid form-grid-3">
            <SelectField label="Looking for" placeholder="Default" options={toOptions(GENDER_LABELS)} {...text("gender")} />
            <InputField label="Age from" placeholder="e.g. 25" {...num("ageMin", 2)} />
            <InputField label="Age to" placeholder="e.g. 32" {...num("ageMax", 2)} />
            <StateCityFields
              state={draft.state}
              city={draft.city}
              onStateChange={onStateChange}
              onCityChange={onCityChange}
              emptyState="Any state"
              emptyCity="Any city"
            />
            <InputField label="Occupation contains" {...text("occupation")} />
          </div>
          <SelectField
            label="Caste"
            placeholder="Any caste"
            options={CASTE_OPTIONS}
            className="max-w-xs"
            value={draft.caste[0] ?? ""}
            onChange={(e) => set("caste", e.target.value ? [e.target.value] : [])}
          />
          <details className="more-filters">
            <summary>More filters</summary>
            <div className="member-stack pt-4">
              <div className="form-grid form-grid-3">
                <InputField label="Height from (cm)" {...num("heightMinCm")} />
                <InputField label="Height to (cm)" {...num("heightMaxCm")} />
                <InputField label="Min. income (lakh)" inputMode="decimal" {...text("minIncomeLakh")} />
                <InputField label="Education contains" {...text("education")} />
              </div>
              <CheckboxGroupField label="Marital status" options={toOptions(MARITAL_LABELS)} value={draft.maritalStatus} onChange={(v) => set("maritalStatus", v)} />
              <CheckboxGroupField label="Diet" options={toOptions(DIET_LABELS)} value={draft.diet} onChange={(v) => set("diet", v)} />
            </div>
          </details>
          <div className="wizard-actions">
            <Button type="button" variant="ghost" onClick={clear} disabled={!activeCount}>
              Clear all
            </Button>
            <Button type="submit">Show results</Button>
          </div>
        </form>
      )}

      {search.isPending ? (
        <ListSkeleton />
      ) : search.isError ? (
        <NeedsProfileNotice error={search.error} />
      ) : items.length === 0 ? (
        <EmptyState title="No one matches these filters">Try removing a filter or widening the age range.</EmptyState>
      ) : (
        <>
          <div className="member-list">
            {items.map((p) => (
              <ProfileCard key={p.userId} profile={p} />
            ))}
          </div>
          <LoadMore query={search} />
        </>
      )}
    </div>
  );
}
