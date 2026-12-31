"use client";

import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { api, isApiError } from "./client";
import { authKeys } from "@/lib/auth/hooks";
import type {
  AdminStats,
  BlockEntry,
  Conversation,
  Interest,
  InterestStatus,
  LocationCity,
  LocationState,
  Message,
  Page,
  Profile,
  ProfileCard,
  ProfileInput,
  ShortlistEntry,
  User,
} from "./types";

/** Search filters as the API's query string takes them (lists are comma separated by the client). */
export type SearchFilters = Partial<{
  gender: string;
  ageMin: number;
  ageMax: number;
  heightMinCm: number;
  heightMaxCm: number;
  religion: string[];
  caste: string[];
  motherTongue: string[];
  maritalStatus: string[];
  diet: string[];
  country: string[];
  city: string;
  state: string;
  education: string;
  occupation: string;
  minAnnualIncome: number;
}>;

export const keys = {
  myProfile: ["profiles", "me"] as const,
  profile: (userId: string) => ["profiles", "detail", userId] as const,
  search: (filters: SearchFilters) => ["profiles", "search", filters] as const,
  matches: ["profiles", "matches"] as const,
  interests: (direction: "sent" | "received", status?: InterestStatus) =>
    ["interests", direction, status ?? "all"] as const,
  shortlist: ["shortlist"] as const,
  blocks: ["blocks"] as const,
  conversations: ["messages", "conversations"] as const,
  thread: (userId: string) => ["messages", "thread", userId] as const,
  states: ["locations", "states"] as const,
  cities: (stateId: string | number) => ["locations", "cities", String(stateId)] as const,
  adminStats: ["admin", "stats"] as const,
  adminUsers: (status?: string, q?: string) => ["admin", "users", status ?? "all", q ?? ""] as const,
  adminProfiles: (status: string) => ["admin", "profiles", status] as const,
};

const PAGE_SIZE = 20;

function usePaged<T>(key: readonly unknown[], path: string, query: Record<string, unknown> = {}, enabled = true) {
  return useInfiniteQuery({
    queryKey: key,
    enabled,
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam, signal }) =>
      api<Page<T>>(path, {
        signal,
        query: { limit: PAGE_SIZE, ...(query as Record<string, string>), cursor: pageParam },
      }),
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });
}

/** Flattens an infinite query's pages. */
export function allItems<T>(data: { pages: Page<T>[] } | undefined): T[] {
  return data?.pages.flatMap((p) => p.items) ?? [];
}

/* ---------------- Profiles ---------------- */

/** The API may send photos as null or leave it out; the UI always gets a list. */
function normalizeProfile(p: Profile): Profile {
  return { ...p, photos: Array.isArray(p.photos) ? p.photos : [] };
}

/** Own profile, or null before one exists (the API answers 404). */
export function useMyProfile() {
  return useQuery({
    queryKey: keys.myProfile,
    queryFn: async ({ signal }) => {
      try {
        return normalizeProfile(await api<Profile>("/profiles/me", { signal }));
      } catch (error) {
        if (isApiError(error, 404)) return null;
        throw error;
      }
    },
  });
}

export function useSaveProfile(mode: "create" | "update") {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: Partial<ProfileInput> & { isHidden?: boolean }) =>
      normalizeProfile(await api<Profile>("/profiles/me", { method: mode === "create" ? "POST" : "PATCH", body })),
    onSuccess: (profile) => {
      queryClient.setQueryData(keys.myProfile, profile);
      void queryClient.invalidateQueries({ queryKey: ["profiles", "search"] });
      void queryClient.invalidateQueries({ queryKey: keys.matches });
    },
  });
}

export function useDeleteProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api<void>("/profiles/me", { method: "DELETE" }),
    onSuccess: () => queryClient.setQueryData(keys.myProfile, null),
  });
}

export function useProfile(userId: string) {
  return useQuery({
    queryKey: keys.profile(userId),
    queryFn: async ({ signal }) => normalizeProfile(await api<Profile>(`/profiles/${userId}`, { signal })),
  });
}

export function useSearch(filters: SearchFilters, enabled = true) {
  return usePaged<ProfileCard>(keys.search(filters), "/profiles/search", filters, enabled);
}

export function useMatches() {
  return usePaged<ProfileCard>(keys.matches, "/profiles/matches");
}

/* ---------------- Interests ---------------- */

export function useInterests(direction: "sent" | "received", status?: InterestStatus) {
  return usePaged<Interest>(keys.interests(direction, status), `/interests/${direction}`, status ? { status } : {});
}

function refreshAfterInterestChange(queryClient: QueryClient, otherUserId?: string) {
  void queryClient.invalidateQueries({ queryKey: ["interests"] });
  void queryClient.invalidateQueries({ queryKey: keys.conversations });
  if (otherUserId) void queryClient.invalidateQueries({ queryKey: keys.profile(otherUserId) });
}

export function useSendInterest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { receiverId: string; message?: string }) =>
      api<Interest>("/interests", { method: "POST", body: input }),
    onSuccess: (_data, input) => refreshAfterInterestChange(queryClient, input.receiverId),
  });
}

export function useRespondToInterest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, action }: { id: string; action: "accept" | "decline" | "withdraw"; otherUserId?: string }) =>
      api<Interest>(`/interests/${id}/${action}`, { method: "POST" }),
    onSuccess: (_data, input) => refreshAfterInterestChange(queryClient, input.otherUserId),
  });
}

/* ---------------- Shortlist & blocks ---------------- */

export function useShortlist() {
  return usePaged<ShortlistEntry>(keys.shortlist, "/shortlist");
}

export function useToggleShortlist() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, add }: { userId: string; add: boolean }) =>
      api<void>(`/shortlist/${userId}`, { method: add ? "PUT" : "DELETE" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: keys.shortlist }),
  });
}

export function useBlocks() {
  return usePaged<BlockEntry>(keys.blocks, "/blocks");
}

export function useToggleBlock() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, block }: { userId: string; block: boolean }) =>
      api<void>(`/blocks/${userId}`, { method: block ? "PUT" : "DELETE" }),
    // A block hides both members from each other everywhere.
    onSuccess: () => {
      for (const key of [["profiles"], ["interests"], keys.shortlist, keys.blocks, ["messages"]]) {
        void queryClient.invalidateQueries({ queryKey: key });
      }
    },
  });
}

/* ---------------- Messages ---------------- */

/** The API has no push yet, so lists poll while the page is open. */
const POLL_MS = 15_000;
const THREAD_POLL_MS = 5_000;

export function useConversations(poll = true) {
  return useQuery({
    queryKey: keys.conversations,
    queryFn: ({ signal }) => api<Conversation[]>("/messages/conversations", { signal }),
    refetchInterval: poll ? POLL_MS : false,
  });
}

export function useThread(userId: string) {
  return useInfiniteQuery({
    queryKey: keys.thread(userId),
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam, signal }) =>
      api<Page<Message>>(`/messages/conversations/${userId}`, {
        signal,
        query: { limit: 30, cursor: pageParam },
      }),
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    refetchInterval: THREAD_POLL_MS,
  });
}

export function useSendMessage(receiverId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: string) => api<Message>("/messages", { method: "POST", body: { receiverId, body } }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: keys.thread(receiverId) });
      void queryClient.invalidateQueries({ queryKey: keys.conversations });
    },
  });
}

export function useMarkRead(userId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api<void>(`/messages/conversations/${userId}/read`, { method: "POST" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: keys.conversations }),
  });
}

/* ---------------- Account ---------------- */

export function useUpdatePhone() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (phone: string | null) => api<User>("/users/me", { method: "PATCH", body: { phone } }),
    onSuccess: (user) => queryClient.setQueryData(authKeys.me, user),
  });
}

/** Signs out every device, this one included (the /api proxy clears the cookies). */
export function useChangePassword() {
  return useMutation({
    mutationFn: (body: { currentPassword: string; newPassword: string }) =>
      api<void>("/auth/change-password", { method: "POST", body }),
  });
}

export function useDeleteAccount() {
  return useMutation({
    mutationFn: (password: string) => api<void>("/auth/account", { method: "DELETE", body: { password } }),
  });
}

/* ---------------- Locations (India) ---------------- */

/** States and union territories. Reference data: fetched once per session. */
export function useStates() {
  return useQuery({
    queryKey: keys.states,
    queryFn: ({ signal }) => api<LocationState[]>("/locations/states", { signal }),
    staleTime: Infinity,
    gcTime: Infinity,
  });
}

/** Cities of one state, for its dropdown. Disabled until a state is chosen. */
export function useCities(stateId: string | number | undefined) {
  return useQuery({
    queryKey: keys.cities(stateId ?? ""),
    queryFn: ({ signal }) =>
      api<LocationCity[]>(`/locations/states/${encodeURIComponent(String(stateId))}/cities`, { signal }),
    enabled: stateId !== undefined && stateId !== "",
    staleTime: Infinity,
    gcTime: 30 * 60_000,
  });
}

/* ---------------- Admin ---------------- */

export function useAdminStats() {
  return useQuery({
    queryKey: keys.adminStats,
    queryFn: ({ signal }) => api<AdminStats>("/admin/stats", { signal }),
  });
}

export function useAdminUsers(status?: string, q?: string) {
  return usePaged<User>(keys.adminUsers(status, q), "/admin/users", { status, q });
}

export function useAdminProfiles(approvalStatus: string) {
  return usePaged<Profile & { userId: string }>(keys.adminProfiles(approvalStatus), "/admin/profiles", {
    approvalStatus,
  });
}

export function useReviewProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, ...body }: { userId: string; status: "approved" | "rejected"; reason?: string }) =>
      api<Profile>(`/admin/profiles/${userId}/review`, { method: "PATCH", body }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin"] }),
  });
}

export function useSetUserStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, status }: { userId: string; status: "active" | "suspended" }) =>
      api<User>(`/admin/users/${userId}/status`, { method: "PATCH", body: { status } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin"] }),
  });
}
