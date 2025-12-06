import { useQuery } from "@tanstack/react-query";
import type { User } from "@shared/schema";

async function fetchAuthUser(): Promise<User | null> {
  try {
    const response = await fetch("/api/auth/user", {
      credentials: "include",
      cache: "no-store",
    });
    
    if (response.status === 401) {
      return null;
    }
    
    if (!response.ok && response.status !== 304) {
      throw new Error("Failed to fetch user");
    }
    
    return response.json();
  } catch {
    return null;
  }
}

export function useAuth() {
  const { data: user, isLoading } = useQuery<User | null>({
    queryKey: ["/api/auth/user"],
    queryFn: fetchAuthUser,
    retry: false,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });

  return {
    user,
    isLoading,
    isAuthenticated: !!user,
  };
}
