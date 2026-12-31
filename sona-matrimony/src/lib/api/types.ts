/** Shapes returned by the NestJS API (see backend/docs/API.md and backend/src/**). */

export type UserRole = "user" | "admin";
export type UserStatus = "active" | "suspended";

export type User = {
  id: string;
  email: string;
  phone: string | null;
  role: UserRole;
  status: UserStatus;
  lastLoginAt: string | null;
  createdAt: string;
};

export const GENDERS = ["male", "female", "other"] as const;
export const MARITAL_STATUSES = ["never_married", "divorced", "widowed", "separated", "annulled"] as const;
export const DIETS = ["vegetarian", "non_vegetarian", "eggetarian", "vegan"] as const;
export const INTEREST_STATUSES = ["pending", "accepted", "declined", "withdrawn"] as const;

export type Gender = (typeof GENDERS)[number];
export type MaritalStatus = (typeof MARITAL_STATUSES)[number];
export type Diet = (typeof DIETS)[number];
export type ApprovalStatus = "pending" | "approved" | "rejected";
export type InterestStatus = (typeof INTEREST_STATUSES)[number];

export type PartnerPreferences = Partial<{
  ageMin: number;
  ageMax: number;
  heightMinCm: number;
  heightMaxCm: number;
  religions: string[];
  castes: string[];
  motherTongues: string[];
  maritalStatuses: MaritalStatus[];
  diets: Diet[];
  countries: string[];
  minAnnualIncome: number;
}>;

/** What lists show. */
export type ProfileCard = {
  userId: string;
  fullName: string;
  gender: Gender;
  age: number;
  heightCm: number;
  religion: string;
  caste: string | null;
  /** No longer collected; older profiles may still have one. */
  motherTongue?: string | null;
  maritalStatus: MaritalStatus;
  education: string;
  occupation: string;
  city: string;
  state: string | null;
  country: string;
  photo: string | null;
};

export type Profile = ProfileCard & {
  dateOfBirth: string;
  annualIncome: number | null;
  diet: Diet | null;
  about: string | null;
  photos: string[];
  partnerPreferences: PartnerPreferences | null;
  /** Own profile (and admin views) only. */
  approvalStatus?: ApprovalStatus;
  rejectionReason?: string | null;
  isHidden?: boolean;
  /** Only once an interest between the two members was accepted. */
  contact?: { email: string; phone: string | null };
  createdAt: string;
  updatedAt: string;
};

/** Body of POST /profiles/me; PATCH takes any subset plus isHidden. */
export type ProfileInput = {
  fullName: string;
  gender: Gender;
  dateOfBirth: string;
  maritalStatus: MaritalStatus;
  heightCm: number;
  religion: string;
  caste?: string | null;
  motherTongue?: string | null;
  education: string;
  occupation: string;
  annualIncome?: number | null;
  diet?: Diet | null;
  city: string;
  state?: string | null;
  country: string;
  about?: string | null;
  photos?: string[];
  partnerPreferences?: PartnerPreferences | null;
};

export type Page<T> = { items: T[]; nextCursor: string | null };

export type Interest = {
  id: string;
  status: InterestStatus;
  message: string | null;
  direction: "sent" | "received";
  createdAt: string;
  updatedAt: string;
  profile: ProfileCard | null;
};

export type ShortlistEntry = { userId: string; shortlistedAt: string; profile: ProfileCard | null };
export type BlockEntry = { userId: string; blockedAt: string; profile: ProfileCard | null };

export type Message = {
  id: string;
  senderId: string;
  receiverId: string;
  body: string;
  readAt: string | null;
  createdAt: string;
};

export type Conversation = {
  userId: string;
  profile: ProfileCard | null;
  lastMessage: Message;
  unreadCount: number;
};

/** GET /locations/states. Ids are passed back as-is, so their type doesn't matter here. */
export type LocationState = {
  id: string | number;
  name: string;
  code: string;
  type: "state" | "union_territory";
};

/** GET /locations/states/:stateId/cities */
export type LocationCity = { id: string | number; name: string };

export type AdminStats = {
  usersByStatus: Record<string, number>;
  profilesByApprovalStatus: Record<string, number>;
  interestsByStatus: Record<string, number>;
};
