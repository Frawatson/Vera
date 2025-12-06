import { db } from './db';
import { users, connections, messages, reviews, userPhotos, type User, type InsertUser, type UpsertUser, type Connection, type InsertConnection, type Message, type InsertMessage, type Review, type InsertReview, type UserPhoto, type InsertUserPhoto } from '@shared/schema';
import { eq, and, or, sql, desc, asc, ne } from 'drizzle-orm';

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  getUserByEmail(email: string): Promise<User | undefined>;
  getUsers(filters?: { minAge?: number; maxAge?: number; location?: string; interests?: string[]; excludeUserId?: string }): Promise<User[]>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, updates: Partial<User>): Promise<User | undefined>;
  deleteUser(id: string): Promise<boolean>;
  
  createConnection(connection: InsertConnection): Promise<Connection>;
  getConnections(userId: string, status?: string): Promise<Connection[]>;
  getConnectionById(id: string): Promise<Connection | undefined>;
  getExistingConnection(userId1: string, userId2: string): Promise<Connection | undefined>;
  updateConnectionStatus(id: string, status: string): Promise<Connection | undefined>;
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
  deleteUserPhoto(id: string): Promise<boolean>;
  setPrimaryPhoto(userId: string, photoId: string): Promise<UserPhoto | undefined>;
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
    return result[0];
  }

  async getUserPhotos(userId: string): Promise<UserPhoto[]> {
    return await db.select().from(userPhotos)
      .where(eq(userPhotos.userId, userId))
      .orderBy(desc(userPhotos.isPrimary), asc(userPhotos.createdAt));
  }

  async deleteUserPhoto(id: string): Promise<boolean> {
    const result = await db.delete(userPhotos).where(eq(userPhotos.id, id)).returning();
    return result.length > 0;
  }

  async setPrimaryPhoto(userId: string, photoId: string): Promise<UserPhoto | undefined> {
    await db.update(userPhotos)
      .set({ isPrimary: false })
      .where(eq(userPhotos.userId, userId));
    
    const result = await db.update(userPhotos)
      .set({ isPrimary: true })
      .where(and(eq(userPhotos.id, photoId), eq(userPhotos.userId, userId)))
      .returning();
    return result[0];
  }
}

export const storage = new DrizzleStorage();
