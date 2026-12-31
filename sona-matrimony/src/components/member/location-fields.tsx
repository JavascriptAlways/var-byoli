"use client";

import { useEffect, useId } from "react";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { useCities, useStates } from "@/lib/api/queries";

type Props = {
  /** State name, as saved on the profile ("" when none). */
  state: string;
  /** City name, as saved on the profile ("" when none). */
  city: string;
  onStateChange: (state: string) => void;
  onCityChange: (city: string) => void;
  stateError?: string;
  cityError?: string;
  /** Text of the empty option: "Select…" in forms, "Any state" / "Any city" in filters. */
  emptyState?: string;
  emptyCity?: string;
};

/**
 * State → city dropdowns backed by GET /locations/states and
 * GET /locations/states/:stateId/cities. Profiles and search store names, so
 * the selects use names as values and look up the state's id to load cities.
 */
export function StateCityFields({
  state,
  city,
  onStateChange,
  onCityChange,
  stateError,
  cityError,
  emptyState = "Select…",
  emptyCity = "Select…",
}: Props) {
  const stateId = useId();
  const cityId = useId();
  const states = useStates();
  const selected = states.data?.find((s) => s.name === state);
  const cities = useCities(selected?.id);

  const groups = [
    { label: "States", items: states.data?.filter((s) => s.type !== "union_territory") ?? [] },
    { label: "Union territories", items: states.data?.filter((s) => s.type === "union_territory") ?? [] },
  ].filter((g) => g.items.length);

  const cityValue = cities.data?.some((c) => c.name === city) ? city : "";

  // Values must come from the API: clear a saved state or city the lists don't
  // contain (older free-text entries), so it has to be chosen again.
  const unknownState = Boolean(states.data && state && !selected);
  const unknownCity = Boolean(cities.data && city && !cityValue);
  useEffect(() => {
    if (unknownState) onStateChange("");
  }, [unknownState, onStateChange]);
  useEffect(() => {
    if (unknownCity) onCityChange("");
  }, [unknownCity, onCityChange]);

  return (
    <>
      <Field data-invalid={stateError || states.isError ? true : undefined}>
        <FieldLabel htmlFor={stateId}>State</FieldLabel>
        <select
          id={stateId}
          className="member-input member-select"
          value={selected ? state : ""}
          disabled={states.isPending}
          aria-invalid={stateError ? true : undefined}
          onChange={(e) => {
            onStateChange(e.target.value);
            onCityChange("");
          }}
        >
          <option value="">{states.isPending ? "Loading states…" : emptyState}</option>
          {groups.map((g) => (
            <optgroup key={g.label} label={g.label}>
              {g.items.map((s) => (
                <option key={String(s.id)} value={s.name}>
                  {s.name}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
        <FieldError>{states.isError ? "Couldn't load states. Please refresh the page." : stateError}</FieldError>
      </Field>

      <Field data-invalid={cityError || cities.isError ? true : undefined}>
        <FieldLabel htmlFor={cityId}>City</FieldLabel>
        <select
          id={cityId}
          className="member-input member-select"
          value={cityValue}
          disabled={!selected || cities.isPending}
          aria-invalid={cityError ? true : undefined}
          onChange={(e) => onCityChange(e.target.value)}
        >
          <option value="">
            {!selected ? "Choose a state first" : cities.isPending ? "Loading cities…" : emptyCity}
          </option>
          {cities.data?.map((c) => (
            <option key={String(c.id)} value={c.name}>
              {c.name}
            </option>
          ))}
        </select>
        {selected && cities.data?.length === 0 && <FieldDescription>No cities listed for this state yet.</FieldDescription>}
        <FieldError>{cities.isError ? "Couldn't load cities. Please try again." : cityError}</FieldError>
      </Field>
    </>
  );
}
