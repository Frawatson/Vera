// For demo purposes, we'll use a hardcoded current user ID
// In a real app, this would come from authentication/session
export const CURRENT_USER_ID = "demo-user-1";

export function getCurrentUserId(): string {
  return CURRENT_USER_ID;
}
