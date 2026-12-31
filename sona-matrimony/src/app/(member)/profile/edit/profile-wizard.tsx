"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Controller, useFieldArray, useForm, type FieldErrors } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Check, ImagePlus, Star, Trash2 } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { CheckboxGroupField, InputField, SelectField, TextareaField, digitsOnly, toOptions } from "@/components/member/fields";
import { StateCityFields } from "@/components/member/location-fields";
import { Avatar, ErrorNotice, PageHeader } from "@/components/member/ui";
import { FormError } from "@/app/components/form-fields";
import { isApiError } from "@/lib/api/client";
import { useMyProfile, useSaveProfile } from "@/lib/api/queries";
import type { Profile } from "@/lib/api/types";
import { useMe } from "@/lib/auth/hooks";
import { clearProfileDraft, useProfileDraft } from "@/lib/profile/draft-store";
import {
  COUNTRY,
  DIET_LABELS,
  EDUCATION_LEVELS,
  GENDER_LABELS,
  MARITAL_LABELS,
  CASTE_OPTIONS,
  RELIGION,
  formatHeight,
  formatIncome,
} from "@/lib/profile/format";
import {
  REVIEWED_FIELDS,
  STEPS,
  changedFields,
  emptyWizard,
  fromProfile,
  toProfileInput,
  wizardSchema,
  type WizardValues,
} from "@/lib/profile/wizard";

export default function ProfileWizard() {
  const me = useMe();
  const mine = useMyProfile();

  if (me.isPending || mine.isPending) {
    return (
      <div className="member-stack">
        <Skeleton className="h-10 w-72" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }
  if (me.isError) return <ErrorNotice error={me.error} retry={() => me.refetch()} />;
  if (mine.isError) return <ErrorNotice error={mine.error} retry={() => mine.refetch()} />;

  return <WizardForm key={mine.data ? "update" : "create"} userId={me.data.id} original={mine.data} />;
}

function stepOfError(errors: FieldErrors<WizardValues>): number {
  const index = STEPS.findIndex((s) => s.fields.some((f) => f in errors));
  return index === -1 ? 0 : index;
}

function WizardForm({ userId, original }: { userId: string; original: Profile | null }) {
  const router = useRouter();
  const mode = original ? "update" : "create";
  const save = useSaveProfile(mode);
  const [step, setStep] = useState(0);
  const headingRef = useRef<HTMLHeadingElement>(null);

  const form = useForm<WizardValues>({
    resolver: zodResolver(wizardSchema),
    defaultValues: original ? fromProfile(original) : emptyWizard,
    mode: "onTouched",
  });
  const { register, control, handleSubmit, trigger, reset, watch, getValues, setValue, getFieldState, formState } = form;
  const { errors } = formState;
  const photos = useFieldArray({ control, name: "photos" });

  // Re-validate a location field only if it is already showing an error.
  const setLocation = useCallback(
    (name: "state" | "city", value: string) =>
      setValue(name, value, { shouldDirty: true, shouldValidate: Boolean(getFieldState(name).error) }),
    [setValue, getFieldState],
  );
  const onStateChange = useCallback((v: string) => setLocation("state", v), [setLocation]);
  const onCityChange = useCallback((v: string) => setLocation("city", v), [setLocation]);

  // Restore an unsaved draft for a new profile (sessionStorage, same account only).
  useEffect(() => {
    if (mode !== "create") return;
    void Promise.resolve(useProfileDraft.persist.rehydrate()).then(() => {
      const draft = useProfileDraft.getState();
      if (draft.ownerId === userId && draft.values) {
        reset({ ...emptyWizard, ...draft.values, religion: RELIGION, country: COUNTRY, pref: { ...emptyWizard.pref, ...draft.values.pref } });
        setStep(Math.min(draft.step, STEPS.length - 1));
      }
    });
  }, [mode, userId, reset]);

  // Keep the draft in step with the form while creating.
  useEffect(() => {
    if (mode !== "create") return;
    // React Hook Form's watch() can't be memoised, so the React Compiler leaves this
    // component unoptimised. That's expected and harmless for a form this size.
    // eslint-disable-next-line react-hooks/incompatible-library
    const sub = watch((values) => useProfileDraft.getState().save(userId, values as WizardValues, step));
    return () => sub.unsubscribe();
  }, [mode, userId, step, watch]);

  const goTo = (next: number) => {
    setStep(next);
    if (mode === "create") useProfileDraft.getState().save(userId, getValues(), next);
    requestAnimationFrame(() => {
      headingRef.current?.focus();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  };

  const next = async () => {
    if (await trigger([...STEPS[step].fields])) goTo(step + 1);
  };

  const current = STEPS[step];
  const isReview = current.id === "review";

  // In edit mode, warn before changes that send an approved profile back to review.
  const pendingReviewFields = (() => {
    if (!original || original.approvalStatus !== "approved") return [];
    const diff = changedFields(toProfileInput(fromProfile(original)), toProfileInput(watch()));
    return REVIEWED_FIELDS.filter((f) => f in diff);
  })();

  const onSubmit = handleSubmit(
    (values) => {
      const payload = toProfileInput(values);
      const body = original ? changedFields(toProfileInput(fromProfile(original)), payload) : payload;
      if (original && Object.keys(body).length === 0) {
        toast.info("Nothing has changed.");
        router.push("/profile");
        return;
      }
      save.mutate(body, {
        onSuccess: (profile) => {
          clearProfileDraft();
          toast.success(
            mode === "create" || profile.approvalStatus === "pending"
              ? "Saved. Our team will review your profile shortly."
              : "Your profile has been updated.",
          );
          router.push("/profile");
        },
      });
    },
    (invalid) => {
      goTo(stepOfError(invalid));
      toast.error("Please check the highlighted fields.");
    },
  );

  const serverError = (() => {
    const error = save.error;
    if (!error) return null;
    if (isApiError(error, 409)) return "You already have a profile. Refresh the page to edit it.";
    if (isApiError(error, 400) && error.details.length) return `Please check: ${error.details.join("; ")}`;
    return error.message;
  })();

  return (
    <div className="member-stack">
      <PageHeader
        eyebrow={mode === "create" ? "Create your profile" : "Edit your profile"}
        title={
          mode === "create" ? (
            <>
              Let&apos;s tell <em>your story.</em>
            </>
          ) : (
            <>
              Keep it <em>current.</em>
            </>
          )
        }
        description={
          mode === "create"
            ? "Six short steps. Your progress is kept in this tab until you submit."
            : "Jump to any section, change what you need, then save."
        }
      />

      <ol className="wizard-steps" aria-label="Profile steps">
        {STEPS.map((s, i) => {
          const done = i < step;
          const canJump = mode === "update" || i < step;
          return (
            <li key={s.id} className={i === step ? "current" : done ? "done" : undefined}>
              <button
                type="button"
                onClick={() => canJump && goTo(i)}
                disabled={!canJump}
                aria-current={i === step ? "step" : undefined}
              >
                <span className="wizard-step-number">{done ? <Check aria-hidden="true" /> : i + 1}</span>
                <span className="wizard-step-title">{s.title}</span>
              </button>
            </li>
          );
        })}
      </ol>

      <form
        className="wizard-card"
        noValidate
        onSubmit={(e) => {
          // Enter or "Continue" moves on a step; only the review step submits.
          if (isReview) return void onSubmit(e);
          e.preventDefault();
          void next();
        }}
      >
        <h2 className="wizard-title" ref={headingRef} tabIndex={-1}>
          {current.title}
        </h2>

        {current.id === "basics" && (
          <div className="form-grid">
            <InputField label="Full name" autoComplete="name" error={errors.fullName?.message} className="span-2" {...register("fullName")} />
            <SelectField label="Gender" options={toOptions(GENDER_LABELS)} error={errors.gender?.message} {...register("gender")} />
            <InputField label="Date of birth" type="date" error={errors.dateOfBirth?.message} {...register("dateOfBirth")} />
            <SelectField label="Marital status" options={toOptions(MARITAL_LABELS)} error={errors.maritalStatus?.message} {...register("maritalStatus")} />
            <InputField
              label="Height (cm)"
              placeholder="e.g. 165"
              error={errors.heightCm?.message}
              description={/^\d+$/.test(watch("heightCm")) && +watch("heightCm") >= 100 ? formatHeight(+watch("heightCm")) : "5′5″ is about 165 cm"}
              {...digitsOnly(register("heightCm"))}
            />
          </div>
        )}

        {current.id === "background" && (
          <div className="form-grid">
            {/* Hindu-only for now: shown for clarity, not editable, and always saved as Hindu. */}
            <InputField label="Religion" value={RELIGION} disabled readOnly description="Sona Matrimony currently serves the Hindu community." />
            <SelectField label="Caste" options={CASTE_OPTIONS} error={errors.caste?.message} {...register("caste")} />
            <SelectField label="Diet (optional)" placeholder="Prefer not to say" options={toOptions(DIET_LABELS)} {...register("diet")} />
          </div>
        )}

        {current.id === "career" && (
          <div className="form-grid">
            <InputField label="Highest education" list="education-levels" error={errors.education?.message} {...register("education")} />
            <InputField label="Occupation" placeholder="e.g. Software engineer" error={errors.occupation?.message} {...register("occupation")} />
            <InputField
              label="Annual income in lakh (optional)"
              inputMode="decimal"
              placeholder="e.g. 12"
              error={errors.annualIncomeLakh?.message}
              description="Members who open your full profile can see it. Leave empty to keep it private."
              {...register("annualIncomeLakh")}
            />
            <InputField label="Country" value={COUNTRY} disabled readOnly description="Sona Matrimony currently serves members in India." />
            <StateCityFields
              state={watch("state")}
              city={watch("city")}
              onStateChange={onStateChange}
              onCityChange={onCityChange}
              stateError={errors.state?.message}
              cityError={errors.city?.message}
            />
          </div>
        )}

        {current.id === "story" && (
          <div className="member-stack">
            <div>
              <h3 className="wizard-subtitle">Photos</h3>
              <p className="field-hint">
                Add up to 6 photo links (https://…). The first one is your main photo. Direct photo upload is on its way.
              </p>
              <div className="photo-list">
                {photos.fields.map((field, index) => {
                  const url = watch(`photos.${index}.url`);
                  return (
                    <div key={field.id} className="photo-row">
                      <Avatar name={getValues("fullName") || "?"} photo={/^https:\/\//.test(url) ? url : null} size={56} />
                      <InputField
                        label={index === 0 ? "Main photo link" : `Photo ${index + 1} link`}
                        placeholder="https://"
                        error={errors.photos?.[index]?.url?.message}
                        className="flex-1"
                        {...register(`photos.${index}.url`)}
                      />
                      <div className="photo-row-actions">
                        {index > 0 && (
                          <Button type="button" variant="ghost" size="icon" onClick={() => photos.move(index, 0)} aria-label="Make main photo" title="Make main photo">
                            <Star aria-hidden="true" />
                          </Button>
                        )}
                        <Button type="button" variant="ghost" size="icon" onClick={() => photos.remove(index)} aria-label="Remove photo" title="Remove photo">
                          <Trash2 aria-hidden="true" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
              {photos.fields.length < 6 && (
                <Button type="button" variant="outline" onClick={() => photos.append({ url: "" })}>
                  <ImagePlus aria-hidden="true" /> Add a photo
                </Button>
              )}
            </div>
            <TextareaField
              label="About you (optional)"
              rows={7}
              maxLength={2000}
              placeholder="Your values, family, interests, and the life you hope to build…"
              error={errors.about?.message}
              description={`${watch("about").length}/2000 characters. Please don't include phone numbers or links.`}
              {...register("about")}
            />
          </div>
        )}

        {current.id === "partner" && (
          <div className="member-stack">
            <p className="field-hint">
              Everything here is optional. These preferences power your Matches page; leave a field empty to stay open.
            </p>
            <div className="form-grid">
              <InputField label="Age from" placeholder="e.g. 25" error={errors.pref?.ageMin?.message} {...digitsOnly(register("pref.ageMin"), 2)} />
              <InputField label="Age to" placeholder="e.g. 32" error={errors.pref?.ageMax?.message} {...digitsOnly(register("pref.ageMax"), 2)} />
              <InputField label="Height from (cm)" error={errors.pref?.heightMinCm?.message} {...digitsOnly(register("pref.heightMinCm"))} />
              <InputField label="Height to (cm)" error={errors.pref?.heightMaxCm?.message} {...digitsOnly(register("pref.heightMaxCm"))} />
            </div>
            <Controller control={control} name="pref.castes" render={({ field }) => (
              // One caste only; the API stores preferences as a list, so it holds 0 or 1 value.
              <SelectField
                label="Caste"
                placeholder="Any caste"
                options={CASTE_OPTIONS}
                className="max-w-xs"
                value={field.value[0] ?? ""}
                onChange={(e) => field.onChange(e.target.value ? [e.target.value] : [])}
              />
            )} />
            <Controller control={control} name="pref.maritalStatuses" render={({ field }) => (
              <CheckboxGroupField label="Marital status" options={toOptions(MARITAL_LABELS)} value={field.value} onChange={field.onChange} />
            )} />
            <Controller control={control} name="pref.diets" render={({ field }) => (
              <CheckboxGroupField label="Diet" options={toOptions(DIET_LABELS)} value={field.value} onChange={field.onChange} />
            )} />
            <InputField
              label="Minimum annual income in lakh"
              inputMode="decimal"
              className="max-w-xs"
              error={errors.pref?.minIncomeLakh?.message}
              {...register("pref.minIncomeLakh")}
            />
          </div>
        )}

        {isReview && <ReviewStep values={watch()} onEdit={goTo} />}

        {isReview && pendingReviewFields.length > 0 && (
          <Alert className="form-alert form-alert-info">
            <AlertDescription>
              Changing your {pendingReviewFields.map((f) => FIELD_NAMES[f]).join(", ")} sends your profile back for a
              quick review. It stays hidden from search until it&apos;s approved again.
            </AlertDescription>
          </Alert>
        )}
        <FormError message={serverError} />

        <div className="wizard-actions">
          {step > 0 ? (
            <Button type="button" variant="outline" onClick={() => goTo(step - 1)}>
              Back
            </Button>
          ) : (
            <Button type="button" variant="ghost" asChild>
              <Link href={original ? "/profile" : "/dashboard"}>Cancel</Link>
            </Button>
          )}
          <Button type="submit" disabled={save.isPending}>
            {isReview
              ? save.isPending
                ? "Saving…"
                : mode === "create"
                  ? "Submit for review"
                  : "Save changes"
              : "Continue"}
          </Button>
        </div>
      </form>

      <datalist id="education-levels">{EDUCATION_LEVELS.map((r) => <option key={r} value={r} />)}</datalist>
    </div>
  );
}

const FIELD_NAMES: Record<string, string> = {
  fullName: "name",
  gender: "gender",
  dateOfBirth: "date of birth",
  photos: "photos",
  about: "about section",
};

function ReviewStep({ values, onEdit }: { values: WizardValues; onEdit: (step: number) => void }) {
  const input = toProfileInput(values);
  const prefs = input.partnerPreferences;
  const list = (v?: string[]) => (v?.length ? v.join(", ") : "Open to all");
  const range = (a?: number, b?: number, unit = "") =>
    a || b ? `${a ?? "any"}–${b ?? "any"}${unit}` : "Open to all";

  const sections: { title: string; step: number; rows: [string, string][] }[] = [
    {
      title: "About you",
      step: 0,
      rows: [
        ["Name", input.fullName],
        ["Gender", GENDER_LABELS[input.gender] ?? "—"],
        ["Date of birth", input.dateOfBirth || "—"],
        ["Marital status", MARITAL_LABELS[input.maritalStatus] ?? "—"],
        ["Height", input.heightCm ? formatHeight(input.heightCm) : "—"],
      ],
    },
    {
      title: "Background",
      step: 1,
      rows: [
        ["Religion", input.religion],
        ["Caste", input.caste || "—"],
        ["Diet", input.diet ? DIET_LABELS[input.diet] : "Not shared"],
      ],
    },
    {
      title: "Career & location",
      step: 2,
      rows: [
        ["Education", input.education],
        ["Occupation", input.occupation],
        ["Income", formatIncome(input.annualIncome)],
        ["Lives in", [input.city, input.state, input.country].filter(Boolean).join(", ") || "—"],
      ],
    },
    {
      title: "Photos & story",
      step: 3,
      rows: [
        ["Photos", input.photos?.length ? `${input.photos.length} added` : "None yet"],
        ["About", input.about ? `${input.about.slice(0, 140)}${input.about.length > 140 ? "…" : ""}` : "Not written"],
      ],
    },
    {
      title: "Partner preferences",
      step: 4,
      rows: [
        ["Age", range(prefs?.ageMin, prefs?.ageMax, " yrs")],
        ["Height", range(prefs?.heightMinCm, prefs?.heightMaxCm, " cm")],
        ["Caste", list(prefs?.castes)],
        ["Marital status", list(prefs?.maritalStatuses?.map((m) => MARITAL_LABELS[m]))],
        ["Diet", list(prefs?.diets?.map((d) => DIET_LABELS[d]))],
        ["Minimum income", prefs?.minAnnualIncome ? formatIncome(prefs.minAnnualIncome) : "Open to all"],
      ],
    },
  ];

  return (
    <div className="review-sections">
      {sections.map((s) => (
        <section key={s.title} className="review-section">
          <div className="review-section-head">
            <h3>{s.title}</h3>
            <button type="button" className="link-button" onClick={() => onEdit(s.step)}>
              Edit
            </button>
          </div>
          <dl className="member-details">
            {s.rows.map(([k, v]) => (
              <div key={k} className="contents">
                <dt>{k}</dt>
                <dd>{v || "—"}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  );
}
