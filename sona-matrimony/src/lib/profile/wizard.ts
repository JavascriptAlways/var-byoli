import { z } from "zod";
import {
  DIETS,
  GENDERS,
  MARITAL_STATUSES,
  type Diet,
  type MaritalStatus,
  type PartnerPreferences,
  type Profile,
  type ProfileInput,
} from "@/lib/api/types";
import { CASTES, COUNTRY, RELIGION } from "./format";

/**
 * Form values for the profile wizard. Inputs hold strings; toProfileInput()
 * converts them to the API shape. Rules mirror backend/src/profiles/profiles.schemas.ts.
 */

export const MIN_AGE = 18;
export const MAX_AGE = 80;
const LAKH = 1_00_000;

export function ageFrom(dateOfBirth: string, now = new Date()): number {
  const [y, m, d] = dateOfBirth.split("-").map(Number) as [number, number, number];
  let age = now.getFullYear() - y;
  if (now.getMonth() + 1 < m || (now.getMonth() + 1 === m && now.getDate() < d)) age--;
  return age;
}

const required = (what: string, max: number) =>
  z.string().trim().min(1, `Enter ${what}`).max(max, `Use ${max} characters or fewer`);
const optionalText = (max: number) => z.string().trim().max(max, `Use ${max} characters or fewer`);
const oneOf = (values: readonly string[], message: string) =>
  z.string().refine((v) => values.includes(v), message);

const isInt = (v: string, min: number, max: number) => /^\d+$/.test(v) && +v >= min && +v <= max;
const intIn = (min: number, max: number, message: string) => z.string().trim().refine((v) => isInt(v, min, max), message);
const optionalIntIn = (min: number, max: number, message: string) =>
  z.string().trim().refine((v) => v === "" || isInt(v, min, max), message);
const optionalLakh = z
  .string()
  .trim()
  .refine((v) => v === "" || (/^\d+(\.\d{1,2})?$/.test(v) && +v <= 20_000), "Enter an amount in lakh, e.g. 8.5");

const httpsUrl = z
  .string()
  .trim()
  .refine((v) => {
    try {
      return new URL(v).protocol === "https:" && v.length <= 500;
    } catch {
      return false;
    }
  }, "Enter an image link that starts with https://");

export const wizardSchema = z
  .object({
    fullName: required("your full name", 100),
    gender: oneOf(GENDERS, "Choose one"),
    dateOfBirth: z
      .string()
      .refine((v) => /^\d{4}-\d{2}-\d{2}$/.test(v), "Enter your date of birth")
      .refine((v) => !/^\d{4}-\d{2}-\d{2}$/.test(v) || ageFrom(v) >= MIN_AGE, `You must be at least ${MIN_AGE}`)
      .refine((v) => !/^\d{4}-\d{2}-\d{2}$/.test(v) || ageFrom(v) <= MAX_AGE, "Check the year"),
    maritalStatus: oneOf(MARITAL_STATUSES, "Choose one"),
    heightCm: intIn(100, 250, "Enter your height in centimetres (100–250)"),

    // Fixed to Hindu for now; shown read-only in the wizard.
    religion: z.literal(RELIGION),
    caste: oneOf(CASTES, "Choose your caste"),
    diet: z.string().refine((v) => v === "" || (DIETS as readonly string[]).includes(v)),

    education: required("your highest education", 100),
    occupation: required("your occupation", 100),
    annualIncomeLakh: optionalLakh,
    // State and city must be picked from the locations API; country is fixed to India.
    state: z.string().trim().min(1, "Choose your state").max(80),
    city: z.string().trim().min(1, "Choose your city").max(80),
    country: z.literal(COUNTRY),

    about: optionalText(2000),
    photos: z.array(z.object({ url: httpsUrl })).max(6),

    pref: z.object({
      ageMin: optionalIntIn(MIN_AGE, MAX_AGE, `Between ${MIN_AGE} and ${MAX_AGE}`),
      ageMax: optionalIntIn(MIN_AGE, MAX_AGE, `Between ${MIN_AGE} and ${MAX_AGE}`),
      heightMinCm: optionalIntIn(100, 250, "Between 100 and 250 cm"),
      heightMaxCm: optionalIntIn(100, 250, "Between 100 and 250 cm"),
      castes: z.array(z.string()),
      maritalStatuses: z.array(z.string()),
      diets: z.array(z.string()),
      minIncomeLakh: optionalLakh,
    }),
  })
  .superRefine((v, ctx) => {
    const { ageMin, ageMax, heightMinCm, heightMaxCm } = v.pref;
    if (ageMin && ageMax && +ageMin > +ageMax) {
      ctx.addIssue({ code: "custom", path: ["pref", "ageMax"], message: "Must be at least the minimum age" });
    }
    if (heightMinCm && heightMaxCm && +heightMinCm > +heightMaxCm) {
      ctx.addIssue({ code: "custom", path: ["pref", "heightMaxCm"], message: "Must be at least the minimum height" });
    }
  });

export type WizardValues = z.infer<typeof wizardSchema>;

export const emptyWizard: WizardValues = {
  fullName: "",
  gender: "",
  dateOfBirth: "",
  maritalStatus: "",
  heightCm: "",
  religion: RELIGION,
  caste: "",
  diet: "",
  education: "",
  occupation: "",
  annualIncomeLakh: "",
  city: "",
  state: "",
  country: COUNTRY,
  about: "",
  photos: [],
  pref: {
    ageMin: "",
    ageMax: "",
    heightMinCm: "",
    heightMaxCm: "",
    castes: [],
    maritalStatuses: [],
    diets: [],
    minIncomeLakh: "",
  },
};

const orNull = (v: string) => (v.trim() === "" ? null : v.trim());
const lakhToRupees = (v: string) => (v === "" ? null : Math.round(+v * LAKH));
const rupeesToLakh = (v: number | null | undefined) => (v === null || v === undefined ? "" : String(+(v / LAKH).toFixed(2)));
const str = (v: number | undefined) => (v === undefined ? "" : String(v));

export function toProfileInput(v: WizardValues): ProfileInput {
  const p = v.pref;
  const prefs: PartnerPreferences = {};
  if (p.ageMin) prefs.ageMin = +p.ageMin;
  if (p.ageMax) prefs.ageMax = +p.ageMax;
  if (p.heightMinCm) prefs.heightMinCm = +p.heightMinCm;
  if (p.heightMaxCm) prefs.heightMaxCm = +p.heightMaxCm;
  // Older drafts or profiles can lack these lists; treat missing as empty.
  if (p.castes?.length) prefs.castes = p.castes;
  if (p.maritalStatuses?.length) prefs.maritalStatuses = p.maritalStatuses as MaritalStatus[];
  if (p.diets?.length) prefs.diets = p.diets as Diet[];
  const minIncome = lakhToRupees(p.minIncomeLakh);
  if (minIncome !== null) prefs.minAnnualIncome = minIncome;

  return {
    fullName: v.fullName.trim(),
    gender: v.gender as ProfileInput["gender"],
    dateOfBirth: v.dateOfBirth,
    maritalStatus: v.maritalStatus as MaritalStatus,
    heightCm: +v.heightCm,
    religion: RELIGION,
    caste: v.caste,
    diet: v.diet === "" ? null : (v.diet as Diet),
    education: v.education.trim(),
    occupation: v.occupation.trim(),
    annualIncome: lakhToRupees(v.annualIncomeLakh),
    city: v.city.trim(),
    state: v.state.trim(),
    country: COUNTRY,
    about: orNull(v.about),
    photos: (v.photos ?? []).map((ph) => ph.url.trim()),
    partnerPreferences: Object.keys(prefs).length ? prefs : null,
  };
}

export function fromProfile(p: Profile): WizardValues {
  const pref = p.partnerPreferences ?? {};
  return {
    fullName: p.fullName,
    gender: p.gender,
    dateOfBirth: p.dateOfBirth,
    maritalStatus: p.maritalStatus,
    heightCm: String(p.heightCm),
    religion: RELIGION,
    // Values outside the four categories (older profiles) must be chosen again.
    caste: (CASTES as readonly string[]).includes(p.caste ?? "") ? (p.caste as string) : "",
    diet: p.diet ?? "",
    education: p.education,
    occupation: p.occupation,
    annualIncomeLakh: rupeesToLakh(p.annualIncome),
    city: p.city,
    state: p.state ?? "",
    country: COUNTRY,
    about: p.about ?? "",
    photos: (p.photos ?? []).map((url) => ({ url })),
    pref: {
      ageMin: str(pref.ageMin),
      ageMax: str(pref.ageMax),
      heightMinCm: str(pref.heightMinCm),
      heightMaxCm: str(pref.heightMaxCm),
      // Single choice: keep the first valid caste from older multi-value preferences.
      castes: (pref.castes ?? []).filter((c) => (CASTES as readonly string[]).includes(c)).slice(0, 1),
      maritalStatuses: pref.maritalStatuses ?? [],
      diets: pref.diets ?? [],
      minIncomeLakh: rupeesToLakh(pref.minAnnualIncome),
    },
  };
}

/** Only the fields that changed, so untouched fields don't send the profile back to review. */
export function changedFields(original: ProfileInput, next: ProfileInput): Partial<ProfileInput> {
  const diff: Partial<ProfileInput> = {};
  for (const key of Object.keys(next) as (keyof ProfileInput)[]) {
    if (JSON.stringify(original[key] ?? null) !== JSON.stringify(next[key] ?? null)) {
      (diff as Record<string, unknown>)[key] = next[key];
    }
  }
  return diff;
}

/** Fields whose change sends an approved profile back to moderation (per the API). */
export const REVIEWED_FIELDS: (keyof ProfileInput)[] = ["fullName", "gender", "dateOfBirth", "photos", "about"];

export const STEPS = [
  { id: "basics", title: "About you", fields: ["fullName", "gender", "dateOfBirth", "maritalStatus", "heightCm"] },
  { id: "background", title: "Background", fields: ["religion", "caste", "diet"] },
  { id: "career", title: "Career & location", fields: ["education", "occupation", "annualIncomeLakh", "state", "city", "country"] },
  { id: "story", title: "Photos & story", fields: ["photos", "about"] },
  { id: "partner", title: "Partner preferences", fields: ["pref"] },
  { id: "review", title: "Review", fields: [] },
] as const satisfies readonly { id: string; title: string; fields: readonly (keyof WizardValues)[] }[];
