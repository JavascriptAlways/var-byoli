import type { Diet, Gender, InterestStatus, MaritalStatus, ProfileCard } from "@/lib/api/types";

export const GENDER_LABELS: Record<Gender, string> = { male: "Man", female: "Woman", other: "Other" };

export const MARITAL_LABELS: Record<MaritalStatus, string> = {
  never_married: "Never married",
  divorced: "Divorced",
  widowed: "Widowed",
  separated: "Separated",
  annulled: "Annulled",
};

export const DIET_LABELS: Record<Diet, string> = {
  vegetarian: "Vegetarian",
  non_vegetarian: "Non-vegetarian",
  eggetarian: "Eggetarian",
  vegan: "Vegan",
};

export const INTEREST_LABELS: Record<InterestStatus, string> = {
  pending: "Awaiting reply",
  accepted: "Accepted",
  declined: "Declined",
  withdrawn: "Withdrawn",
};

/** The platform currently serves Hindu members only; every profile is saved with this religion. */
export const RELIGION = "Hindu";

export const CASTES = ["Brahmin", "Kshatriya", "Vaishya", "Sudra"] as const;
export type Caste = (typeof CASTES)[number];
export const CASTE_OPTIONS = CASTES.map((c) => ({ value: c, label: c }));

/** The platform currently serves members in India only. */
export const COUNTRY = "India";

/** Suggestions only: the education field also accepts free text. */
export const EDUCATION_LEVELS = ["High school", "Diploma", "Bachelor's degree", "Master's degree", "Doctorate", "Professional (CA, CS, MBBS, LLB…)"];

export function formatHeight(cm: number): string {
  const totalInches = Math.round(cm / 2.54);
  return `${Math.floor(totalInches / 12)}′${totalInches % 12}″ (${cm} cm)`;
}

/** Indian style: ₹8.5 lakh, ₹1.2 crore. */
export function formatIncome(rupees: number | null | undefined): string {
  if (rupees === null || rupees === undefined) return "Not shared";
  if (rupees >= 1_00_00_000) return `₹${trim(rupees / 1_00_00_000)} crore a year`;
  if (rupees >= 1_00_000) return `₹${trim(rupees / 1_00_000)} lakh a year`;
  return `₹${rupees.toLocaleString("en-IN")} a year`;
}

const trim = (n: number) => (Math.round(n * 10) / 10).toString();

export function formatLocation(p: Pick<ProfileCard, "city" | "state" | "country">): string {
  return [p.city, p.state, p.country].filter(Boolean).join(", ");
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

/** "10:42" today, "Mon" this week, otherwise "12 Mar". */
export function formatShortTime(iso: string): string {
  const date = new Date(iso);
  const now = new Date();
  const days = (now.getTime() - date.getTime()) / 86_400_000;
  if (date.toDateString() === now.toDateString()) {
    return date.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
  }
  if (days < 6) return date.toLocaleDateString("en-IN", { weekday: "short" });
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}
