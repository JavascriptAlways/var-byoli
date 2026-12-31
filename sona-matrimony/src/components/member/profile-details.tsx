"use client";

import { useState, type ReactNode } from "react";
import type { Profile } from "@/lib/api/types";
import {
  DIET_LABELS,
  GENDER_LABELS,
  MARITAL_LABELS,
  formatHeight,
  formatIncome,
  formatLocation,
} from "@/lib/profile/format";
import { Avatar } from "./ui";

/** A member's full profile. Actions (interest, edit…) are passed in by the page. */
export function ProfileDetails({ profile, actions, banner }: { profile: Profile; actions?: ReactNode; banner?: ReactNode }) {
  const [active, setActive] = useState(0);
  const photos = profile.photos ?? [];
  const photo = photos[active] ?? null;
  const prefs = profile.partnerPreferences;

  return (
    <article className="member-stack">
      {banner}
      <div className="profile-hero">
        <div className="profile-gallery">
          {photo ? (
            // Member photos are HTTPS links on any host; see Avatar for why this isn't next/image.
            // eslint-disable-next-line @next/next/no-img-element
            <img className="profile-photo" src={photo} alt={`Photo of ${profile.fullName}`} referrerPolicy="no-referrer" />
          ) : (
            <div className="profile-photo profile-photo-empty">
              <Avatar name={profile.fullName} size={120} />
            </div>
          )}
          {photos.length > 1 && (
            <div className="profile-thumbs" role="tablist" aria-label="Photos">
              {photos.map((url, i) => (
                <button
                  key={url + i}
                  type="button"
                  role="tab"
                  aria-selected={i === active}
                  aria-label={`Photo ${i + 1}`}
                  className={i === active ? "active" : undefined}
                  onClick={() => setActive(i)}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={url} alt="" loading="lazy" referrerPolicy="no-referrer" />
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="profile-hero-text">
          <h1 className="member-title">{profile.fullName}</h1>
          <p className="member-lead">
            {profile.age} years · {formatLocation(profile)}
          </p>
          <p className="profile-facts">
            {profile.occupation} · {profile.education}
          </p>
          {profile.contact && (
            <div className="contact-box">
              <h2>Contact details</h2>
              <p>
                <a href={`mailto:${profile.contact.email}`}>{profile.contact.email}</a>
                {profile.contact.phone && (
                  <>
                    <br />
                    <a href={`tel:${profile.contact.phone}`}>{profile.contact.phone}</a>
                  </>
                )}
              </p>
            </div>
          )}
          {actions && <div className="profile-actions">{actions}</div>}
        </div>
      </div>

      {profile.about && (
        <Section title="About">
          <p className="profile-about">{profile.about}</p>
        </Section>
      )}

      <Section title="Basic details">
        <Details
          rows={[
            ["Gender", GENDER_LABELS[profile.gender]],
            ["Age", `${profile.age} years`],
            ["Height", formatHeight(profile.heightCm)],
            ["Marital status", MARITAL_LABELS[profile.maritalStatus]],
            ["Diet", profile.diet ? DIET_LABELS[profile.diet] : "Not shared"],
          ]}
        />
      </Section>

      <Section title="Background">
        <Details
          rows={[
            ["Religion", profile.religion],
            ["Caste", profile.caste ?? "Not shared"],
          ]}
        />
      </Section>

      <Section title="Education & career">
        <Details
          rows={[
            ["Education", profile.education],
            ["Occupation", profile.occupation],
            ["Annual income", formatIncome(profile.annualIncome)],
            ["Lives in", formatLocation(profile)],
          ]}
        />
      </Section>

      {prefs && Object.keys(prefs).length > 0 && (
        <Section title="Looking for">
          <Details
            rows={[
              prefs.ageMin || prefs.ageMax ? ["Age", `${prefs.ageMin ?? "any"}–${prefs.ageMax ?? "any"} years`] : null,
              prefs.heightMinCm || prefs.heightMaxCm
                ? ["Height", `${prefs.heightMinCm ?? "any"}–${prefs.heightMaxCm ?? "any"} cm`]
                : null,
              prefs.religions?.length ? ["Religions", prefs.religions.join(", ")] : null,
              prefs.castes?.length ? ["Caste", prefs.castes.join(", ")] : null,
              prefs.maritalStatuses?.length
                ? ["Marital status", prefs.maritalStatuses.map((m) => MARITAL_LABELS[m]).join(", ")]
                : null,
              prefs.diets?.length ? ["Diet", prefs.diets.map((d) => DIET_LABELS[d]).join(", ")] : null,
              prefs.minAnnualIncome ? ["Minimum income", formatIncome(prefs.minAnnualIncome)] : null,
            ]}
          />
        </Section>
      )}
    </article>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="profile-section">
      <h2>{title}</h2>
      {children}
    </section>
  );
}

function Details({ rows }: { rows: ([string, string] | null)[] }) {
  return (
    <dl className="member-details">
      {rows.filter((r): r is [string, string] => r !== null).map(([k, v]) => (
        <div key={k} className="contents">
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}
