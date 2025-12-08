import { db } from './db';
import { users, connections, messages, reviews, userPhotos, blockedUsers, userReports, pushSubscriptions, verificationRequests, type User, type InsertUser, type UpsertUser, type Connection, type InsertConnection, type Message, type InsertMessage, type Review, type InsertReview, type UserPhoto, type InsertUserPhoto, type BlockedUser, type InsertBlockedUser, type UserReport, type InsertUserReport, type PushSubscription, type InsertPushSubscription, type VerificationRequest, type InsertVerificationRequest } from '@shared/schema';
import { eq, and, or, sql, desc, asc, ne, notInArray } from 'drizzle-orm';
import { ObjectStorageService } from './objectStorage';

const objectStorage = new ObjectStorageService();

export interface DiscoveryFilters {
  currentUserId: string;
  currentUserLocation?: string | null;
  currentUserInterests?: string[];
  currentUserGenderPreference?: string | null;
  minAge?: number;
  maxAge?: number;
}

export interface UserWithScore extends User {
  discoveryScore: number;
  popularityCount: number;
  profileCompleteness: number;
  interestMatch: number;
  locationMatch: boolean;
}

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  getUserByEmail(email: string): Promise<User | undefined>;
  getUsers(filters?: { minAge?: number; maxAge?: number; location?: string; interests?: string[]; excludeUserId?: string }): Promise<User[]>;
  getDiscoveryUsers(filters: DiscoveryFilters): Promise<UserWithScore[]>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, updates: Partial<User>): Promise<User | undefined>;
  deleteUser(id: string): Promise<boolean>;
  
  createConnection(connection: InsertConnection): Promise<Connection>;
  getConnections(userId: string, status?: string): Promise<Connection[]>;
  getConnectionById(id: string): Promise<Connection | undefined>;
  getExistingConnection(userId1: string, userId2: string): Promise<Connection | undefined>;
  updateConnectionStatus(id: string, status: string): Promise<Connection | undefined>;
  confirmDate(connectionId: string): Promise<Connection | undefined>;
  getPendingRequestsForUser(userId: string): Promise<Connection[]>;
  
  createMessage(message: InsertMessage): Promise<Message>;
  getConversation(userId: string, otherUserId: string): Promise<Message[]>;
  markAsRead(messageId: string): Promise<Message | undefined>;
  getUnreadCount(userId: string): Promise<number>;
  
  createReview(review: InsertReview): Promise<Review>;
  getUserReviews(userId: string): Promise<Review[]>;
  calculateAverageSafetyRating(userId: string): Promise<number>;
  
  addUserPhoto(photo: InsertUserPhoto): Promise<UserPhoto>;
  getUserPhotos(userId: string): Promise<UserPhoto[]>;
  getPhotoById(id: string): Promise<UserPhoto | undefined>;
  deleteUserPhoto(userId: string, photoId: string): Promise<boolean>;
  setPrimaryPhoto(userId: string, photoId: string): Promise<UserPhoto | undefined>;
  
  blockUser(blockerId: string, blockedId: string): Promise<BlockedUser>;
  unblockUser(blockerId: string, blockedId: string): Promise<boolean>;
  getBlockedUsers(userId: string): Promise<BlockedUser[]>;
  isUserBlocked(blockerId: string, blockedId: string): Promise<boolean>;
  getBlockedUserIds(userId: string): Promise<string[]>;
  
  createReport(report: InsertUserReport): Promise<UserReport>;
  getReportsByReporter(reporterId: string): Promise<UserReport[]>;
  
  savePushSubscription(subscription: InsertPushSubscription): Promise<PushSubscription>;
  getPushSubscriptions(userId: string): Promise<PushSubscription[]>;
  deletePushSubscription(endpoint: string): Promise<boolean>;
  
  createVerificationRequest(request: InsertVerificationRequest): Promise<VerificationRequest>;
  getVerificationRequest(id: string): Promise<VerificationRequest | undefined>;
  getUserVerificationRequests(userId: string): Promise<VerificationRequest[]>;
  updateVerificationRequest(id: string, updates: Partial<VerificationRequest>): Promise<VerificationRequest | undefined>;
}

export class DrizzleStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
    return result[0];
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          email: userData.email,
          firstName: userData.firstName ?? undefined,
          lastName: userData.lastName ?? undefined,
          profileImageUrl: userData.profileImageUrl ?? undefined,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.email, email)).limit(1);
    return result[0];
  }

  async getUsers(filters?: { minAge?: number; maxAge?: number; location?: string; interests?: string[]; excludeUserId?: string }): Promise<User[]> {
    let query = db.select().from(users);
    const conditions = [];
    
    if (filters) {
      if (filters.excludeUserId) {
        conditions.push(ne(users.id, filters.excludeUserId));
      }
      
      if (filters.minAge !== undefined) {
        conditions.push(sql`${users.age} >= ${filters.minAge}`);
      }
      
      if (filters.maxAge !== undefined) {
        conditions.push(sql`${users.age} <= ${filters.maxAge}`);
      }
      
      if (filters.location) {
        conditions.push(sql`${users.location} ILIKE ${`%${filters.location}%`}`);
      }
      
      if (filters.interests && filters.interests.length > 0) {
        conditions.push(sql`${users.interests} && ${filters.interests}`);
      }
    }
    
    if (conditions.length > 0) {
      query = query.where(and(...conditions)) as any;
    }
    
    return await query;
  }

  async getDiscoveryUsers(filters: DiscoveryFilters): Promise<UserWithScore[]> {
    // Get blocked user IDs to exclude
    const blockedUserIds = await this.getBlockedUserIds(filters.currentUserId);
    
    // Get all users except current user
    const allUsers = await db.select().from(users).where(ne(users.id, filters.currentUserId));
    
    // Get all accepted connections to calculate popularity
    const allAcceptedConnections = await db.select().from(connections).where(eq(connections.status, 'accepted'));
    
    // Get current user's connections to exclude connected users
    const userConnections = await this.getConnections(filters.currentUserId);
    const connectedUserIds = new Set(
      userConnections
        .filter(c => c.status === 'accepted' || c.status === 'pending')
        .map(c => c.requesterId === filters.currentUserId ? c.receiverId : c.requesterId)
    );
    
    // Add blocked users to exclusion set
    blockedUserIds.forEach(id => connectedUserIds.add(id));
    
    // Calculate popularity count for each user (number of accepted connections)
    const popularityMap = new Map<string, number>();
    allAcceptedConnections.forEach(conn => {
      popularityMap.set(conn.requesterId, (popularityMap.get(conn.requesterId) || 0) + 1);
      popularityMap.set(conn.receiverId, (popularityMap.get(conn.receiverId) || 0) + 1);
    });
    
    // Helper function to calculate profile completeness (0-100)
    const calculateProfileCompleteness = (user: User): number => {
      let score = 0;
      if (user.name) score += 15;
      if (user.age) score += 10;
      if (user.location) score += 15;
      if (user.bio && user.bio.length > 20) score += 20;
      if (user.image) score += 20;
      if (user.interests && user.interests.length >= 3) score += 15;
      if (user.verified) score += 5;
      return score;
    };
    
    // Helper function to calculate interest match percentage
    const calculateInterestMatch = (userInterests: string[]): number => {
      if (!filters.currentUserInterests || filters.currentUserInterests.length === 0) return 0;
      if (!userInterests || userInterests.length === 0) return 0;
      
      const currentInterestsLower = filters.currentUserInterests.map(i => i.toLowerCase());
      const matchCount = userInterests.filter(i => 
        currentInterestsLower.includes(i.toLowerCase())
      ).length;
      
      return (matchCount / Math.max(filters.currentUserInterests.length, userInterests.length)) * 100;
    };
    
    // Helper function to check location match
    const checkLocationMatch = (userLocation: string | null): boolean => {
      if (!filters.currentUserLocation || !userLocation) return false;
      const currentCity = filters.currentUserLocation.split(',')[0]?.toLowerCase().trim();
      const userCity = userLocation.split(',')[0]?.toLowerCase().trim();
      return currentCity === userCity;
    };
    
    // Score and filter users
    const scoredUsers: UserWithScore[] = allUsers
      .filter(user => !connectedUserIds.has(user.id)) // Exclude already connected
      .filter(user => {
        // Apply age filters
        if (filters.minAge && user.age && user.age < filters.minAge) return false;
        if (filters.maxAge && user.age && user.age > filters.maxAge) return false;
        
        // Apply gender preference filter
        if (filters.currentUserGenderPreference && filters.currentUserGenderPreference !== 'everyone') {
          if (!user.gender) return false;
          if (filters.currentUserGenderPreference === 'men' && user.gender !== 'male') return false;
          if (filters.currentUserGenderPreference === 'women' && user.gender !== 'female') return false;
        }
        return true;
      })
      .map(user => {
        const popularityCount = popularityMap.get(user.id) || 0;
        const profileCompleteness = calculateProfileCompleteness(user);
        const interestMatch = calculateInterestMatch(user.interests || []);
        const locationMatch = checkLocationMatch(user.location);
        
        // Calculate discovery score (weighted)
        // Premier: 30 points, Safety: 0-25 points, Popularity: 0-15 points, 
        // Profile: 0-15 points, Interests: 0-10 points, Location: 5 points
        let discoveryScore = 0;
        
        // Premier users get priority (30 points)
        if (user.isPremier) discoveryScore += 30;
        
        // Safety rating (0-25 points, based on 0-5 scale)
        discoveryScore += (user.safetyRating / 5) * 25;
        
        // Popularity (0-15 points, capped at 10 connections)
        discoveryScore += Math.min(popularityCount, 10) * 1.5;
        
        // Profile completeness (0-15 points)
        discoveryScore += (profileCompleteness / 100) * 15;
        
        // Interest match (0-10 points)
        discoveryScore += (interestMatch / 100) * 10;
        
        // Location match (5 points)
        if (locationMatch) discoveryScore += 5;
        
        return {
          ...user,
          discoveryScore,
          popularityCount,
          profileCompleteness,
          interestMatch,
          locationMatch,
        };
      });
    
    // Sort by discovery score (highest first)
    scoredUsers.sort((a, b) => b.discoveryScore - a.discoveryScore);
    
    return scoredUsers;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const result = await db.insert(users).values(insertUser).returning();
    return result[0];
  }

  async updateUser(id: string, updates: Partial<User>): Promise<User | undefined> {
    const result = await db.update(users).set(updates).where(eq(users.id, id)).returning();
    return result[0];
  }

  async deleteUser(id: string): Promise<boolean> {
    const result = await db.delete(users).where(eq(users.id, id)).returning();
    return result.length > 0;
  }

  async createConnection(connection: InsertConnection): Promise<Connection> {
    const result = await db.insert(connections).values(connection).returning();
    return result[0];
  }

  async getConnections(userId: string, status?: string): Promise<Connection[]> {
    const userCondition = or(
      eq(connections.requesterId, userId),
      eq(connections.receiverId, userId)
    );
    
    const whereCondition = status 
      ? and(userCondition, eq(connections.status, status))
      : userCondition;
    
    return await db.select().from(connections).where(whereCondition);
  }

  async getConnectionById(id: string): Promise<Connection | undefined> {
    const result = await db.select().from(connections).where(eq(connections.id, id)).limit(1);
    return result[0];
  }

  async updateConnectionStatus(id: string, status: string): Promise<Connection | undefined> {
    const result = await db.update(connections)
      .set({ status, updatedAt: new Date() })
      .where(eq(connections.id, id))
      .returning();
    return result[0];
  }

  async confirmDate(connectionId: string): Promise<Connection | undefined> {
    const result = await db.update(connections)
      .set({ 
        dateConfirmed: true, 
        dateConfirmedAt: new Date(),
        updatedAt: new Date() 
      })
      .where(eq(connections.id, connectionId))
      .returning();
    return result[0];
  }

  async getPendingRequestsForUser(userId: string): Promise<Connection[]> {
    return await db.select().from(connections).where(
      and(
        eq(connections.receiverId, userId),
        eq(connections.status, "pending")
      )
    );
  }

  async createMessage(message: InsertMessage): Promise<Message> {
    const result = await db.insert(messages).values(message).returning();
    return result[0];
  }

  async getConversation(userId: string, otherUserId: string): Promise<Message[]> {
    const result = await db.select().from(messages)
      .where(
        or(
          and(
            eq(messages.senderId, userId),
            eq(messages.receiverId, otherUserId)
          ),
          and(
            eq(messages.senderId, otherUserId),
            eq(messages.receiverId, userId)
          )
        )
      )
      .orderBy(asc(messages.createdAt));
    
    return result;
  }

  async markAsRead(messageId: string): Promise<Message | undefined> {
    const result = await db.update(messages)
      .set({ read: true })
      .where(eq(messages.id, messageId))
      .returning();
    return result[0];
  }

  async getUnreadCount(userId: string): Promise<number> {
    const result = await db.select({ count: sql<number>`count(*)` })
      .from(messages)
      .where(
        and(
          eq(messages.receiverId, userId),
          eq(messages.read, false)
        )
      );
    
    return Number(result[0]?.count || 0);
  }

  async createReview(review: InsertReview): Promise<Review> {
    const result = await db.insert(reviews).values(review).returning();
    
    const avgRating = await this.calculateAverageSafetyRating(review.reviewedId);
    await this.updateUser(review.reviewedId, { safetyRating: avgRating });
    
    return result[0];
  }

  async getUserReviews(userId: string): Promise<Review[]> {
    const result = await db.select().from(reviews)
      .where(eq(reviews.reviewedId, userId))
      .orderBy(desc(reviews.createdAt));
    
    return result;
  }

  async calculateAverageSafetyRating(userId: string): Promise<number> {
    const result = await db.select({ avg: sql<number>`AVG(${reviews.safetyRating})` })
      .from(reviews)
      .where(eq(reviews.reviewedId, userId));
    
    return Number(result[0]?.avg || 5.0);
  }

  async getExistingConnection(userId1: string, userId2: string): Promise<Connection | undefined> {
    const result = await db.select().from(connections).where(
      or(
        and(
          eq(connections.requesterId, userId1),
          eq(connections.receiverId, userId2)
        ),
        and(
          eq(connections.requesterId, userId2),
          eq(connections.receiverId, userId1)
        )
      )
    ).limit(1);
    return result[0];
  }

  async addUserPhoto(photo: InsertUserPhoto): Promise<UserPhoto> {
    const existingPhotos = await this.getUserPhotos(photo.userId);
    const isPrimary = existingPhotos.length === 0 ? true : photo.isPrimary;
    
    const result = await db.insert(userPhotos).values({
      ...photo,
      isPrimary,
    }).returning();
    
    const newPhoto = result[0];
    
    // If this is the primary photo, also update user.image
    if (newPhoto.isPrimary) {
      await db.update(users)
        .set({ image: newPhoto.url })
        .where(eq(users.id, photo.userId));
    }
    
    return newPhoto;
  }

  async getUserPhotos(userId: string): Promise<UserPhoto[]> {
    return await db.select().from(userPhotos)
      .where(eq(userPhotos.userId, userId))
      .orderBy(desc(userPhotos.isPrimary), asc(userPhotos.createdAt));
  }

  async getPhotoById(id: string): Promise<UserPhoto | undefined> {
    const result = await db.select().from(userPhotos).where(eq(userPhotos.id, id)).limit(1);
    return result[0];
  }

  async deleteUserPhoto(userId: string, photoId: string): Promise<boolean> {
    // Get the photo first to check if it's primary and get the URL
    const photo = await this.getPhotoById(photoId);
    if (!photo || photo.userId !== userId) {
      return false;
    }
    
    const wasPrimary = photo.isPrimary;
    const photoUrl = photo.url;
    
    // Delete from database
    const result = await db.delete(userPhotos).where(eq(userPhotos.id, photoId)).returning();
    if (result.length === 0) {
      return false;
    }
    
    // Try to delete from object storage
    if (photoUrl.startsWith('/objects/')) {
      try {
        const deleted = await objectStorage.deleteObjectByPath(photoUrl);
        if (!deleted) {
          console.warn('Object storage deletion returned false for:', photoUrl);
        }
      } catch (err) {
        console.error('Failed to delete photo from object storage:', err);
        // Continue - DB record is already deleted, storage cleanup can be retried later
      }
    }
    
    // If the deleted photo was primary, promote another photo or clear user.image
    if (wasPrimary) {
      const remainingPhotos = await this.getUserPhotos(userId);
      if (remainingPhotos.length > 0) {
        // Promote the first remaining photo to primary
        const photoToPromote = remainingPhotos[0];
        const [promotedPhoto] = await db.update(userPhotos)
          .set({ isPrimary: true })
          .where(eq(userPhotos.id, photoToPromote.id))
          .returning();
        
        if (promotedPhoto) {
          await db.update(users)
            .set({ image: promotedPhoto.url })
            .where(eq(users.id, userId));
        }
      } else {
        // No photos left, clear user.image
        await db.update(users)
          .set({ image: null })
          .where(eq(users.id, userId));
      }
    }
    
    return true;
  }

  async setPrimaryPhoto(userId: string, photoId: string): Promise<UserPhoto | undefined> {
    // Reset all photos to not primary
    await db.update(userPhotos)
      .set({ isPrimary: false })
      .where(eq(userPhotos.userId, userId));
    
    // Set the selected photo as primary
    const result = await db.update(userPhotos)
      .set({ isPrimary: true })
      .where(and(eq(userPhotos.id, photoId), eq(userPhotos.userId, userId)))
      .returning();
    
    const newPrimary = result[0];
    
    // Update user.image with the new primary photo URL
    if (newPrimary) {
      await db.update(users)
        .set({ image: newPrimary.url })
        .where(eq(users.id, userId));
    }
    
    return newPrimary;
  }

  async blockUser(blockerId: string, blockedId: string): Promise<BlockedUser> {
    const result = await db.insert(blockedUsers).values({
      blockerId,
      blockedId,
    }).returning();
    return result[0];
  }

  async unblockUser(blockerId: string, blockedId: string): Promise<boolean> {
    const result = await db.delete(blockedUsers).where(
      and(
        eq(blockedUsers.blockerId, blockerId),
        eq(blockedUsers.blockedId, blockedId)
      )
    ).returning();
    return result.length > 0;
  }

  async getBlockedUsers(userId: string): Promise<BlockedUser[]> {
    return await db.select().from(blockedUsers)
      .where(eq(blockedUsers.blockerId, userId))
      .orderBy(desc(blockedUsers.createdAt));
  }

  async isUserBlocked(blockerId: string, blockedId: string): Promise<boolean> {
    const result = await db.select().from(blockedUsers).where(
      and(
        eq(blockedUsers.blockerId, blockerId),
        eq(blockedUsers.blockedId, blockedId)
      )
    ).limit(1);
    return result.length > 0;
  }

  async getBlockedUserIds(userId: string): Promise<string[]> {
    const blocked = await db.select({ blockedId: blockedUsers.blockedId })
      .from(blockedUsers)
      .where(eq(blockedUsers.blockerId, userId));
    return blocked.map(b => b.blockedId);
  }

  async createReport(report: InsertUserReport): Promise<UserReport> {
    const result = await db.insert(userReports).values(report).returning();
    return result[0];
  }

  async getReportsByReporter(reporterId: string): Promise<UserReport[]> {
    return await db.select().from(userReports)
      .where(eq(userReports.reporterId, reporterId))
      .orderBy(desc(userReports.createdAt));
  }

  async savePushSubscription(subscription: InsertPushSubscription): Promise<PushSubscription> {
    // Delete any existing subscription with same endpoint
    await db.delete(pushSubscriptions).where(eq(pushSubscriptions.endpoint, subscription.endpoint));
    
    const result = await db.insert(pushSubscriptions).values(subscription).returning();
    return result[0];
  }

  async getPushSubscriptions(userId: string): Promise<PushSubscription[]> {
    return await db.select().from(pushSubscriptions)
      .where(eq(pushSubscriptions.userId, userId));
  }

  async deletePushSubscription(endpoint: string): Promise<boolean> {
    const result = await db.delete(pushSubscriptions)
      .where(eq(pushSubscriptions.endpoint, endpoint))
      .returning();
    return result.length > 0;
  }

  async createVerificationRequest(request: InsertVerificationRequest): Promise<VerificationRequest> {
    const result = await db.insert(verificationRequests).values(request).returning();
    return result[0];
  }

  async getVerificationRequest(id: string): Promise<VerificationRequest | undefined> {
    const result = await db.select().from(verificationRequests).where(eq(verificationRequests.id, id)).limit(1);
    return result[0];
  }

  async getUserVerificationRequests(userId: string): Promise<VerificationRequest[]> {
    return await db.select().from(verificationRequests)
      .where(eq(verificationRequests.userId, userId))
      .orderBy(desc(verificationRequests.createdAt));
  }

  async updateVerificationRequest(id: string, updates: Partial<VerificationRequest>): Promise<VerificationRequest | undefined> {
    const result = await db.update(verificationRequests)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(verificationRequests.id, id))
      .returning();
    return result[0];
  }
}

export const storage = new DrizzleStorage();
