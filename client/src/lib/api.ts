import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "./queryClient";
import type { User, Connection, Message, Review, InsertConnection, InsertMessage, InsertReview } from "@shared/schema";

// User API hooks
export function useUsers(filters?: {
  minAge?: number;
  maxAge?: number;
  location?: string;
  interests?: string[];
}) {
  const params = new URLSearchParams();
  if (filters?.minAge) params.append("minAge", filters.minAge.toString());
  if (filters?.maxAge) params.append("maxAge", filters.maxAge.toString());
  if (filters?.location) params.append("location", filters.location);
  if (filters?.interests) {
    filters.interests.forEach(interest => params.append("interests", interest));
  }

  const queryString = params.toString();
  const url = `/api/users${queryString ? `?${queryString}` : ""}`;

  return useQuery<User[]>({
    queryKey: [url],
  });
}

export function useUser(userId: string | undefined) {
  return useQuery<User>({
    queryKey: [`/api/users/${userId}`],
    enabled: !!userId,
  });
}

export interface UserWithScore extends User {
  discoveryScore: number;
  popularityCount: number;
  profileCompleteness: number;
  interestMatch: number;
  locationMatch: boolean;
}

export function useDiscoveryUsers(filters?: {
  minAge?: number;
  maxAge?: number;
}) {
  const params = new URLSearchParams();
  if (filters?.minAge) params.append("minAge", filters.minAge.toString());
  if (filters?.maxAge) params.append("maxAge", filters.maxAge.toString());

  const queryString = params.toString();
  const url = `/api/users/discover${queryString ? `?${queryString}` : ""}`;

  return useQuery<UserWithScore[]>({
    queryKey: [url],
  });
}

// Connection API hooks
export function useConnections(userId: string | undefined, status?: string) {
  return useQuery<Connection[]>({
    queryKey: ["/api/connections", userId, status],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (userId) params.append("userId", userId);
      if (status) params.append("status", status);
      const queryString = params.toString();
      const url = `/api/connections?${queryString}`;
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch connections");
      return res.json();
    },
    enabled: !!userId,
  });
}

export function useCreateConnection() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: InsertConnection) => {
      const res = await apiRequest("POST", "/api/connections", data);
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/connections"] });
    },
  });
}

export function useUpdateConnection() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const res = await apiRequest("PATCH", `/api/connections/${id}`, { status });
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/connections"] });
    },
  });
}

export function useConfirmDate() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (connectionId: string) => {
      const res = await apiRequest("POST", `/api/connections/${connectionId}/confirm-date`, {});
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/connections"] });
    },
  });
}

// Message API hooks
export function useConversation(userId: string | undefined, otherUserId: string | undefined) {
  const params = new URLSearchParams();
  if (userId) params.append("userId", userId);
  if (otherUserId) params.append("otherUserId", otherUserId);

  const queryString = params.toString();
  const url = `/api/messages?${queryString}`;

  return useQuery<Message[]>({
    queryKey: ["messages", userId, otherUserId],
    queryFn: async () => {
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch messages");
      return res.json();
    },
    enabled: !!userId && !!otherUserId,
  });
}

export function useSendMessage() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: InsertMessage) => {
      const res = await apiRequest("POST", "/api/messages", data);
      return await res.json();
    },
    onSuccess: (_, variables) => {
      // Invalidate conversations for both sender and receiver
      queryClient.invalidateQueries({ queryKey: ["messages", variables.senderId, variables.receiverId] });
      queryClient.invalidateQueries({ queryKey: ["messages", variables.receiverId, variables.senderId] });
    },
  });
}

export function useMarkAsRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (messageId: string) => {
      const res = await apiRequest("PATCH", `/api/messages/${messageId}/read`, {});
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/messages"] });
    },
  });
}

export function useUnreadCount(userId: string | undefined) {
  const url = `/api/messages/unread?userId=${userId}`;

  return useQuery<{ count: number }>({
    queryKey: [url],
    enabled: !!userId,
  });
}

// Review API hooks
export function useReviews(userId: string | undefined) {
  return useQuery<Review[]>({
    queryKey: [`/api/reviews/${userId}`],
    enabled: !!userId,
  });
}

// Client-side review input type (reviewerId is set by server from authenticated user)
export type CreateReviewInput = Omit<InsertReview, "reviewerId">;

export function useCreateReview(reviewedUserId?: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: CreateReviewInput) => {
      const res = await apiRequest("POST", "/api/reviews", data);
      return await res.json();
    },
    onSuccess: (_, variables) => {
      const userId = reviewedUserId || variables.reviewedId;
      queryClient.invalidateQueries({ queryKey: [`/api/reviews/${userId}`] });
      queryClient.invalidateQueries({ queryKey: [`/api/users/${userId}`] });
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
    },
  });
}

// User Photos API hooks
import type { UserPhoto } from "@shared/schema";

export function useUserPhotos(userId: string | undefined) {
  return useQuery<UserPhoto[]>({
    queryKey: [`/api/users/${userId}/photos`],
    enabled: !!userId,
  });
}

export function useAddPhoto() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ userId, url, isPrimary }: { userId: string; url: string; isPrimary?: boolean }) => {
      const res = await apiRequest("POST", `/api/users/${userId}/photos`, { url, isPrimary });
      return await res.json();
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: [`/api/users/${variables.userId}/photos`] });
    },
  });
}

export function useDeletePhoto() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ userId, photoId }: { userId: string; photoId: string }) => {
      await apiRequest("DELETE", `/api/users/${userId}/photos/${photoId}`, {});
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: [`/api/users/${variables.userId}/photos`] });
    },
  });
}

export function useSetPrimaryPhoto() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ userId, photoId }: { userId: string; photoId: string }) => {
      const res = await apiRequest("PATCH", `/api/users/${userId}/photos/${photoId}/primary`, {});
      return await res.json();
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: [`/api/users/${variables.userId}/photos`] });
    },
  });
}

// Pending connection requests hooks
export function usePendingRequests(userId: string | undefined) {
  return useQuery<Connection[]>({
    queryKey: [`/api/connections/pending/${userId}`],
    enabled: !!userId,
  });
}

// Block user hooks
export function useIsBlocked(userId: string | undefined) {
  return useQuery<{ isBlocked: boolean }>({
    queryKey: [`/api/users/${userId}/blocked`],
    enabled: !!userId,
  });
}

export function useBlockUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (userId: string) => {
      const res = await apiRequest("POST", `/api/users/${userId}/block`, {});
      return await res.json();
    },
    onSuccess: (_, userId) => {
      queryClient.invalidateQueries({ queryKey: [`/api/users/${userId}/blocked`] });
      queryClient.invalidateQueries({ queryKey: ["/api/users/discover"] });
    },
  });
}

export function useUnblockUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (userId: string) => {
      await apiRequest("DELETE", `/api/users/${userId}/block`, {});
    },
    onSuccess: (_, userId) => {
      queryClient.invalidateQueries({ queryKey: [`/api/users/${userId}/blocked`] });
      queryClient.invalidateQueries({ queryKey: ["/api/users/discover"] });
    },
  });
}

// Report user hooks
export function useReportUser() {
  return useMutation({
    mutationFn: async ({ userId, reason, details }: { userId: string; reason: string; details?: string }) => {
      const res = await apiRequest("POST", `/api/users/${userId}/report`, { reason, details });
      return await res.json();
    },
  });
}

// Verification status hook
export interface VerificationStatus {
  status: "none" | "pending" | "processing" | "submitted" | "approved" | "rejected";
  verified: boolean;
  idVerificationPassed?: boolean;
  faceMatchPassed?: boolean;
  rejectionReason?: string;
  createdAt?: string;
}

export function useVerificationStatus(userId: string | undefined, isOwnProfile: boolean) {
  const shouldFetch = isOwnProfile && !!userId;
  
  return useQuery<VerificationStatus>({
    queryKey: ["/api/verification/status", userId, isOwnProfile],
    queryFn: async () => {
      if (!shouldFetch) {
        return { status: "none" as const, verified: false };
      }
      const res = await fetch("/api/verification/status", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch verification status");
      return res.json();
    },
    enabled: shouldFetch,
    staleTime: shouldFetch ? 0 : Infinity,
    refetchInterval: (query) => {
      if (!shouldFetch) return false;
      const data = query.state.data;
      if (data?.status === "processing" || data?.status === "pending" || data?.status === "submitted") {
        return 3000;
      }
      return false;
    },
  });
}
