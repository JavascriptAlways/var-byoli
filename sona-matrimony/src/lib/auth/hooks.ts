"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, sessionApi } from "@/lib/api/client";
import type { User } from "@/lib/api/types";
import type { LoginInput, RegisterOutput } from "@/lib/validation/auth";
import { clearProfileDraft } from "@/lib/profile/draft-store";

export const authKeys = {
  me: ["auth", "me"] as const,
};

/** The signed-in account. A 401 here sends the member back to sign in (see providers.tsx). */
export function useMe() {
  return useQuery({
    queryKey: authKeys.me,
    queryFn: ({ signal }) => api<User>("/users/me", { signal }),
    staleTime: 60_000,
  });
}

export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: LoginInput) => sessionApi<{ user: User }>("login", input),
    onSuccess: ({ user }) => {
      queryClient.clear();
      queryClient.setQueryData(authKeys.me, user);
    },
  });
}

export function useRegister() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ email, password, phone }: RegisterOutput) =>
      sessionApi<{ user: User }>("register", { email, password, ...(phone ? { phone } : {}) }),
    onSuccess: ({ user }) => {
      queryClient.clear();
      queryClient.setQueryData(authKeys.me, user);
    },
  });
}

/** Signs out this device. Clears all cached member data even if the API call fails. */
export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => sessionApi<void>("logout"),
    onSettled: () => {
      queryClient.clear();
      clearProfileDraft();
    },
  });
}

/** Signs out every device, this one included. */
export function useLogoutEverywhere() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api<void>("/auth/logout-all", { method: "POST" }),
    onSuccess: () => queryClient.clear(),
  });
}
