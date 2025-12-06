import type { Express } from "express";
import { type Server } from "http";
import { storage } from "./storage";
import { insertUserSchema, insertConnectionSchema, insertMessageSchema, insertReviewSchema, insertUserPhotoSchema, insertUserReportSchema } from "@shared/schema";
import { fromError } from "zod-validation-error";
import { setupAuth, isAuthenticated } from "./customAuth";
import { z } from "zod";
import { ObjectStorageService, ObjectNotFoundError } from "./objectStorage";
import { ObjectPermission } from "./objectAcl";

const objectStorageService = new ObjectStorageService();

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  await setupAuth(app);

  app.get("/api/users", isAuthenticated, async (req: any, res) => {
    try {
      const { minAge, maxAge, location, interests } = req.query;
      const currentUserId = req.user?.id;
      
      const filters = {
        minAge: minAge ? parseInt(minAge as string) : undefined,
        maxAge: maxAge ? parseInt(maxAge as string) : undefined,
        location: location as string | undefined,
        interests: interests ? (Array.isArray(interests) ? interests as string[] : [interests as string]) : undefined,
        excludeUserId: currentUserId,
      };
      
      const users = await storage.getUsers(filters);
      res.json(users);
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({ error: "Failed to fetch users" });
    }
  });

  app.get("/api/users/discover", isAuthenticated, async (req: any, res) => {
    try {
      const sessionUser = req.user;
      if (!sessionUser) {
        return res.status(401).json({ error: "Not authenticated" });
      }

      // Fetch fresh user data from database to get latest preferences
      const currentUser = await storage.getUser(sessionUser.id);
      if (!currentUser) {
        return res.status(401).json({ error: "User not found" });
      }

      const { minAge, maxAge } = req.query;
      
      const discoveryUsers = await storage.getDiscoveryUsers({
        currentUserId: currentUser.id,
        currentUserLocation: currentUser.location,
        currentUserInterests: currentUser.interests || [],
        currentUserGenderPreference: currentUser.genderPreference,
        minAge: minAge ? parseInt(minAge as string) : undefined,
        maxAge: maxAge ? parseInt(maxAge as string) : undefined,
      });
      
      res.json(discoveryUsers);
    } catch (error) {
      console.error("Error fetching discovery users:", error);
      res.status(500).json({ error: "Failed to fetch discovery users" });
    }
  });

  app.get("/api/users/:id", async (req, res) => {
    try {
      const user = await storage.getUser(req.params.id);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ error: "Failed to fetch user" });
    }
  });

  app.post("/api/users", async (req, res) => {
    try {
      const validatedData = insertUserSchema.parse(req.body);
      const user = await storage.createUser(validatedData);
      res.status(201).json(user);
    } catch (error: any) {
      if (error.name === 'ZodError') {
        const validationError = fromError(error);
        return res.status(400).json({ error: validationError.toString() });
      }
      console.error("Error creating user:", error);
      res.status(500).json({ error: "Failed to create user" });
    }
  });

  app.patch("/api/users/:id", isAuthenticated, async (req: any, res) => {
    try {
      const currentUserId = req.user?.id;
      
      if (currentUserId !== req.params.id) {
        return res.status(403).json({ error: "You can only update your own profile" });
      }
      
      const user = await storage.updateUser(req.params.id, req.body);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }
      res.json(user);
    } catch (error) {
      console.error("Error updating user:", error);
      res.status(500).json({ error: "Failed to update user" });
    }
  });

  app.delete("/api/users/:id", async (req, res) => {
    try {
      const success = await storage.deleteUser(req.params.id);
      if (!success) {
        return res.status(404).json({ error: "User not found" });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting user:", error);
      res.status(500).json({ error: "Failed to delete user" });
    }
  });

  app.post("/api/connections", isAuthenticated, async (req: any, res) => {
    try {
      const currentUserId = req.user?.id;
      const { receiverId } = req.body;
      
      if (!receiverId) {
        return res.status(400).json({ error: "receiverId is required" });
      }
      
      if (currentUserId === receiverId) {
        return res.status(400).json({ error: "Cannot send connection request to yourself" });
      }
      
      const existingConnection = await storage.getExistingConnection(currentUserId, receiverId);
      if (existingConnection) {
        return res.status(400).json({ error: "Connection already exists", connection: existingConnection });
      }
      
      const connection = await storage.createConnection({
        requesterId: currentUserId,
        receiverId,
        status: "pending",
      });
      res.status(201).json(connection);
    } catch (error: any) {
      console.error("Error creating connection:", error);
      res.status(500).json({ error: "Failed to create connection" });
    }
  });

  app.get("/api/connections", async (req, res) => {
    try {
      const { userId, status } = req.query;
      
      if (!userId) {
        return res.status(400).json({ error: "userId query parameter is required" });
      }
      
      const connections = await storage.getConnections(userId as string, status as string | undefined);
      res.json(connections);
    } catch (error) {
      console.error("Error fetching connections:", error);
      res.status(500).json({ error: "Failed to fetch connections" });
    }
  });

  // Get pending connection requests for a user (where they are the receiver)
  app.get("/api/connections/pending/:userId", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.params.userId;
      const currentUserId = req.user?.id;
      
      if (currentUserId !== userId) {
        return res.status(403).json({ error: "You can only view your own pending requests" });
      }
      
      const pendingRequests = await storage.getPendingRequestsForUser(userId);
      res.json(pendingRequests);
    } catch (error) {
      console.error("Error fetching pending requests:", error);
      res.status(500).json({ error: "Failed to fetch pending requests" });
    }
  });

  app.patch("/api/connections/:id", isAuthenticated, async (req: any, res) => {
    try {
      const { status } = req.body;
      const currentUserId = req.user?.id;
      
      if (!status) {
        return res.status(400).json({ error: "status is required" });
      }
      
      // Verify the current user is the receiver of the connection request
      const existingConnection = await storage.getConnectionById(req.params.id);
      if (!existingConnection) {
        return res.status(404).json({ error: "Connection not found" });
      }
      
      if (existingConnection.receiverId !== currentUserId) {
        return res.status(403).json({ error: "You can only update connection requests sent to you" });
      }
      
      const connection = await storage.updateConnectionStatus(req.params.id, status);
      res.json(connection);
    } catch (error) {
      console.error("Error updating connection:", error);
      res.status(500).json({ error: "Failed to update connection" });
    }
  });

  app.post("/api/messages", async (req, res) => {
    try {
      const validatedData = insertMessageSchema.parse(req.body);
      const message = await storage.createMessage(validatedData);
      res.status(201).json(message);
    } catch (error: any) {
      if (error.name === 'ZodError') {
        const validationError = fromError(error);
        return res.status(400).json({ error: validationError.toString() });
      }
      console.error("Error creating message:", error);
      res.status(500).json({ error: "Failed to create message" });
    }
  });

  app.get("/api/messages", async (req, res) => {
    try {
      const { userId, otherUserId } = req.query;
      
      if (!userId || !otherUserId) {
        return res.status(400).json({ error: "userId and otherUserId query parameters are required" });
      }
      
      const messages = await storage.getConversation(userId as string, otherUserId as string);
      res.json(messages);
    } catch (error) {
      console.error("Error fetching messages:", error);
      res.status(500).json({ error: "Failed to fetch messages" });
    }
  });

  app.patch("/api/messages/:id/read", async (req, res) => {
    try {
      const message = await storage.markAsRead(req.params.id);
      if (!message) {
        return res.status(404).json({ error: "Message not found" });
      }
      res.json(message);
    } catch (error) {
      console.error("Error marking message as read:", error);
      res.status(500).json({ error: "Failed to mark message as read" });
    }
  });

  app.get("/api/messages/unread", async (req, res) => {
    try {
      const { userId } = req.query;
      
      if (!userId) {
        return res.status(400).json({ error: "userId query parameter is required" });
      }
      
      const count = await storage.getUnreadCount(userId as string);
      res.json({ count });
    } catch (error) {
      console.error("Error fetching unread count:", error);
      res.status(500).json({ error: "Failed to fetch unread count" });
    }
  });

  app.post("/api/reviews", async (req, res) => {
    try {
      const validatedData = insertReviewSchema.parse(req.body);
      const review = await storage.createReview(validatedData);
      res.status(201).json(review);
    } catch (error: any) {
      if (error.name === 'ZodError') {
        const validationError = fromError(error);
        return res.status(400).json({ error: validationError.toString() });
      }
      console.error("Error creating review:", error);
      res.status(500).json({ error: "Failed to create review" });
    }
  });

  app.get("/api/reviews/:userId", async (req, res) => {
    try {
      const reviews = await storage.getUserReviews(req.params.userId);
      res.json(reviews);
    } catch (error) {
      console.error("Error fetching reviews:", error);
      res.status(500).json({ error: "Failed to fetch reviews" });
    }
  });

  app.get("/api/users/:id/photos", async (req, res) => {
    try {
      const photos = await storage.getUserPhotos(req.params.id);
      res.json(photos);
    } catch (error) {
      console.error("Error fetching photos:", error);
      res.status(500).json({ error: "Failed to fetch photos" });
    }
  });

  app.post("/api/users/:id/photos", isAuthenticated, async (req: any, res) => {
    try {
      const currentUserId = req.user?.id;
      
      if (currentUserId !== req.params.id) {
        return res.status(403).json({ error: "You can only add photos to your own profile" });
      }
      
      const { url, isPrimary } = req.body;
      
      if (!url) {
        return res.status(400).json({ error: "Photo URL is required" });
      }
      
      const photo = await storage.addUserPhoto({
        userId: currentUserId,
        url,
        isPrimary: isPrimary || false,
      });
      res.status(201).json(photo);
    } catch (error) {
      console.error("Error adding photo:", error);
      res.status(500).json({ error: "Failed to add photo" });
    }
  });

  app.delete("/api/users/:userId/photos/:photoId", isAuthenticated, async (req: any, res) => {
    try {
      const currentUserId = req.user?.id;
      
      if (currentUserId !== req.params.userId) {
        return res.status(403).json({ error: "You can only delete your own photos" });
      }
      
      const success = await storage.deleteUserPhoto(req.params.photoId);
      if (!success) {
        return res.status(404).json({ error: "Photo not found" });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting photo:", error);
      res.status(500).json({ error: "Failed to delete photo" });
    }
  });

  app.patch("/api/users/:userId/photos/:photoId/primary", isAuthenticated, async (req: any, res) => {
    try {
      const currentUserId = req.user?.id;
      
      if (currentUserId !== req.params.userId) {
        return res.status(403).json({ error: "You can only modify your own photos" });
      }
      
      const photo = await storage.setPrimaryPhoto(req.params.userId, req.params.photoId);
      if (!photo) {
        return res.status(404).json({ error: "Photo not found" });
      }
      res.json(photo);
    } catch (error) {
      console.error("Error setting primary photo:", error);
      res.status(500).json({ error: "Failed to set primary photo" });
    }
  });

  // Block a user
  app.post("/api/users/:id/block", isAuthenticated, async (req: any, res) => {
    try {
      const currentUserId = req.user?.id;
      const blockedId = req.params.id;
      
      if (currentUserId === blockedId) {
        return res.status(400).json({ error: "You cannot block yourself" });
      }
      
      const existingBlock = await storage.isUserBlocked(currentUserId, blockedId);
      if (existingBlock) {
        return res.status(400).json({ error: "User is already blocked" });
      }
      
      const block = await storage.blockUser(currentUserId, blockedId);
      res.status(201).json(block);
    } catch (error) {
      console.error("Error blocking user:", error);
      res.status(500).json({ error: "Failed to block user" });
    }
  });

  // Unblock a user
  app.delete("/api/users/:id/block", isAuthenticated, async (req: any, res) => {
    try {
      const currentUserId = req.user?.id;
      const blockedId = req.params.id;
      
      const success = await storage.unblockUser(currentUserId, blockedId);
      if (!success) {
        return res.status(404).json({ error: "Block not found" });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Error unblocking user:", error);
      res.status(500).json({ error: "Failed to unblock user" });
    }
  });

  // Get list of blocked users
  app.get("/api/users/blocked", isAuthenticated, async (req: any, res) => {
    try {
      const currentUserId = req.user?.id;
      const blockedUsers = await storage.getBlockedUsers(currentUserId);
      res.json(blockedUsers);
    } catch (error) {
      console.error("Error fetching blocked users:", error);
      res.status(500).json({ error: "Failed to fetch blocked users" });
    }
  });

  // Check if a user is blocked
  app.get("/api/users/:id/blocked", isAuthenticated, async (req: any, res) => {
    try {
      const currentUserId = req.user?.id;
      const blockedId = req.params.id;
      const isBlocked = await storage.isUserBlocked(currentUserId, blockedId);
      res.json({ isBlocked });
    } catch (error) {
      console.error("Error checking block status:", error);
      res.status(500).json({ error: "Failed to check block status" });
    }
  });

  // Report a user
  app.post("/api/users/:id/report", isAuthenticated, async (req: any, res) => {
    try {
      const currentUserId = req.user?.id;
      const reportedId = req.params.id;
      
      if (currentUserId === reportedId) {
        return res.status(400).json({ error: "You cannot report yourself" });
      }
      
      const validatedData = insertUserReportSchema.parse({
        reporterId: currentUserId,
        reportedId,
        reason: req.body.reason,
        details: req.body.details,
      });
      
      const report = await storage.createReport(validatedData);
      res.status(201).json(report);
    } catch (error: any) {
      if (error.name === 'ZodError') {
        const validationError = fromError(error);
        return res.status(400).json({ error: validationError.toString() });
      }
      console.error("Error reporting user:", error);
      res.status(500).json({ error: "Failed to report user" });
    }
  });

  // Object Storage Routes
  
  // Get presigned upload URL for photos
  app.post("/api/objects/upload", isAuthenticated, async (req: any, res) => {
    try {
      const url = await objectStorageService.getObjectEntityUploadURL();
      res.json({ method: "PUT", url });
    } catch (error) {
      console.error("Error getting upload URL:", error);
      res.status(500).json({ error: "Failed to get upload URL. Make sure object storage is configured." });
    }
  });

  // Serve uploaded objects
  app.get("/objects/*", async (req: any, res) => {
    try {
      const objectPath = req.path;
      const objectFile = await objectStorageService.getObjectEntityFile(objectPath);
      
      const userId = req.user?.id;
      const canAccess = await objectStorageService.canAccessObjectEntity({
        userId,
        objectFile,
        requestedPermission: ObjectPermission.READ,
      });
      
      if (!canAccess) {
        return res.status(403).json({ error: "Access denied" });
      }
      
      await objectStorageService.downloadObject(objectFile, res);
    } catch (error) {
      if (error instanceof ObjectNotFoundError) {
        return res.status(404).json({ error: "Object not found" });
      }
      console.error("Error serving object:", error);
      res.status(500).json({ error: "Failed to serve object" });
    }
  });

  // Set photo ACL policy after upload
  app.post("/api/photos/finalize", isAuthenticated, async (req: any, res) => {
    try {
      const currentUserId = req.user?.id;
      const { uploadUrl } = req.body;
      
      if (!uploadUrl) {
        return res.status(400).json({ error: "uploadUrl is required" });
      }
      
      const normalizedPath = await objectStorageService.trySetObjectEntityAclPolicy(
        uploadUrl,
        {
          owner: currentUserId,
          visibility: "public",
        }
      );
      
      // Add to user photos
      const photo = await storage.addUserPhoto({
        userId: currentUserId,
        url: normalizedPath,
        isPrimary: false,
      });
      
      res.status(201).json(photo);
    } catch (error) {
      console.error("Error finalizing photo:", error);
      res.status(500).json({ error: "Failed to finalize photo upload" });
    }
  });

  return httpServer;
}
