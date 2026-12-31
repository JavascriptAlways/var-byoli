"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { WizardValues } from "./wizard";

/**
 * Unsaved profile-wizard progress, so a refresh doesn't lose it. Kept in
 * sessionStorage (gone when the tab closes) rather than localStorage, because a
 * draft holds personal details such as religion, caste and income, and shared
 * computers are common. Tied to the account that wrote it.
 */
export const PROFILE_DRAFT_KEY = "sona-profile-draft";

type DraftState = {
  ownerId: string | null;
  values: WizardValues | null;
  step: number;
  save: (ownerId: string, values: WizardValues, step: number) => void;
  clear: () => void;
};

export const useProfileDraft = create<DraftState>()(
  persist(
    (set) => ({
      ownerId: null,
      values: null,
      step: 0,
      save: (ownerId, values, step) => set({ ownerId, values, step }),
      clear: () => set({ ownerId: null, values: null, step: 0 }),
    }),
    {
      name: PROFILE_DRAFT_KEY,
      storage: createJSONStorage(() => sessionStorage),
      partialize: ({ ownerId, values, step }) => ({ ownerId, values, step }),
      // Rehydrated by the wizard after mount, so server and first client render match.
      skipHydration: true,
    },
  ),
);

export function clearProfileDraft() {
  try {
    sessionStorage.removeItem(PROFILE_DRAFT_KEY);
  } catch {
    // Storage unavailable (private mode); nothing to clear.
  }
  useProfileDraft.getState().clear();
}
