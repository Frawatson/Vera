import type { Express } from "express";
import { type Server } from "http";
import { storage } from "./storage";
import { insertUserSchema, insertConnectionSchema, insertMessageSchema, insertReviewSchema, insertUserPhotoSchema, insertUserReportSchema, insertPushSubscriptionSchema, insertVerificationRequestSchema } from "@shared/schema";
import { fromError } from "zod-validation-error";
import { setupAuth, isAuthenticated } from "./customAuth";
import { z } from "zod";
import { ObjectStorageService, ObjectNotFoundError } from "./objectStorage";
import multer from "multer";
import { getVapidPublicKey, sendNewMessageNotification, sendConnectionRequestNotification, sendConnectionAcceptedNotification } from "./push";
import { extractIdInfo, compareFaces, compareNames } from "./geminiVerification";

const objectStorageService = new ObjectStorageService();

// Helper to detect mime type from file path
function getMimeTypeFromPath(filePath: string): string {
  const ext = filePath.toLowerCase().split('.').pop() || '';
  const mimeTypes: Record<string, string> = {
    'jpg': 'image/jpeg',
    'jpeg': 'image/jpeg',
    'png': 'image/png',
    'gif': 'image/gif',
    'webp': 'image/webp',
    'heic': 'image/heic',
    'heif': 'image/heif',
  };
  return mimeTypes[ext] || 'image/jpeg';
}
const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }
});

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  await setupAuth(app);

  // Serve uploaded photos from the uploads directory
  const path = await import("path");
  const express = await import("express");
  app.use("/uploads", express.default.static(path.join(process.cwd(), "uploads")));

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
      
      // Send push notification to receiver
      const requester = await storage.getUser(currentUserId);
      if (requester) {
        sendConnectionRequestNotification(
          receiverId,
          requester.name || requester.firstName || 'Someone'
        ).catch(err => console.error('Push notification error:', err));
      }
      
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
      
      // Send push notification to requester if connection was accepted
      if (status === 'accepted') {
        const accepter = await storage.getUser(currentUserId);
        if (accepter) {
          sendConnectionAcceptedNotification(
            existingConnection.requesterId,
            accepter.name || accepter.firstName || 'Someone'
          ).catch(err => console.error('Push notification error:', err));
        }
      }
      
      res.json(connection);
    } catch (error) {
      console.error("Error updating connection:", error);
      res.status(500).json({ error: "Failed to update connection" });
    }
  });

  // Confirm a date between connected users
  app.post("/api/connections/:id/confirm-date", isAuthenticated, async (req: any, res) => {
    try {
      const currentUserId = req.user?.id;
      const connectionId = req.params.id;
      
      const connection = await storage.getConnectionById(connectionId);
      if (!connection) {
        return res.status(404).json({ error: "Connection not found" });
      }
      
      // Check if user is part of this connection
      if (connection.requesterId !== currentUserId && connection.receiverId !== currentUserId) {
        return res.status(403).json({ error: "You are not part of this connection" });
      }
      
      // Check if connection is accepted
      if (connection.status !== "accepted") {
        return res.status(400).json({ error: "Connection must be accepted to confirm a date" });
      }
      
      // Check if date already confirmed
      if (connection.dateConfirmed) {
        return res.status(400).json({ error: "Date already confirmed" });
      }
      
      const updatedConnection = await storage.confirmDate(connectionId);
      res.json(updatedConnection);
    } catch (error) {
      console.error("Error confirming date:", error);
      res.status(500).json({ error: "Failed to confirm date" });
    }
  });

  app.post("/api/messages", isAuthenticated, async (req: any, res) => {
    try {
      const currentUserId = req.user?.id;
      if (!currentUserId) {
        return res.status(401).json({ error: "Not authenticated" });
      }
      
      const { receiverId, content } = req.body;
      if (!receiverId || !content) {
        return res.status(400).json({ error: "receiverId and content are required" });
      }
      
      const messageData = {
        senderId: currentUserId,
        receiverId,
        content,
      };
      
      const validatedData = insertMessageSchema.parse(messageData);
      const message = await storage.createMessage(validatedData);
      
      // Send push notification to receiver
      const sender = await storage.getUser(currentUserId);
      if (sender) {
        sendNewMessageNotification(
          receiverId,
          sender.name || sender.firstName || 'Someone',
          content
        ).catch(err => console.error('Push notification error:', err));
      }
      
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

  app.post("/api/reviews", isAuthenticated, async (req: any, res) => {
    try {
      const currentUserId = req.user?.id;
      if (!currentUserId) {
        return res.status(401).json({ error: "Not authenticated" });
      }
      
      const { reviewedId, safetyRating, profileAccuracy, behaviorComments } = req.body;
      
      if (!reviewedId) {
        return res.status(400).json({ error: "reviewedId is required" });
      }
      
      if (reviewedId === currentUserId) {
        return res.status(400).json({ error: "You cannot review yourself" });
      }
      
      // Check if there's a connection with confirmed date
      const connection = await storage.getExistingConnection(currentUserId, reviewedId);
      
      if (!connection) {
        return res.status(400).json({ error: "You must be connected with this user to leave a review" });
      }
      
      if (connection.status !== "accepted") {
        return res.status(400).json({ error: "Connection must be accepted to leave a review" });
      }
      
      if (!connection.dateConfirmed) {
        return res.status(400).json({ error: "You must confirm a date before leaving a review" });
      }
      
      // Build the review data with authenticated user as reviewer (ignore any client-provided reviewerId)
      const reviewData = {
        reviewerId: currentUserId,
        reviewedId,
        safetyRating,
        profileAccuracy,
        behaviorComments,
      };
      
      const validatedData = insertReviewSchema.parse(reviewData);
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
      
      const success = await storage.deleteUserPhoto(req.params.userId, req.params.photoId);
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

  // Push Notification Routes
  
  // Get VAPID public key
  app.get("/api/push/vapid-public-key", (req, res) => {
    const key = getVapidPublicKey();
    if (!key) {
      return res.status(500).json({ error: "VAPID keys not configured" });
    }
    res.json({ publicKey: key });
  });

  // Subscribe to push notifications
  app.post("/api/push/subscribe", isAuthenticated, async (req: any, res) => {
    try {
      const currentUserId = req.user?.id;
      if (!currentUserId) {
        return res.status(401).json({ error: "Not authenticated" });
      }
      
      const { endpoint, keys } = req.body;
      
      if (!endpoint || !keys?.p256dh || !keys?.auth) {
        return res.status(400).json({ error: "Invalid subscription data" });
      }
      
      // Create subscription data with server-provided userId
      const subscriptionData = {
        userId: currentUserId,
        endpoint,
        p256dh: keys.p256dh,
        auth: keys.auth,
      };
      
      const subscription = await storage.savePushSubscription(subscriptionData);
      
      res.status(201).json({ success: true, id: subscription.id });
    } catch (error) {
      console.error("Error saving push subscription:", error);
      res.status(500).json({ error: "Failed to save subscription" });
    }
  });

  // Unsubscribe from push notifications
  app.post("/api/push/unsubscribe", isAuthenticated, async (req: any, res) => {
    try {
      const { endpoint } = req.body;
      
      if (!endpoint) {
        return res.status(400).json({ error: "Endpoint is required" });
      }
      
      await storage.deletePushSubscription(endpoint);
      res.json({ success: true });
    } catch (error) {
      console.error("Error removing push subscription:", error);
      res.status(500).json({ error: "Failed to remove subscription" });
    }
  });

  // Photo Upload Routes (using local filesystem)
  
  // Upload photo to local uploads directory
  app.post("/api/photos/upload", isAuthenticated, upload.single("file"), async (req: any, res) => {
    try {
      const currentUserId = req.user?.id;
      
      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }
      
      const fs = await import("fs/promises");
      const path = await import("path");
      const crypto = await import("crypto");
      
      // Generate unique filename
      const ext = req.file.mimetype.split('/')[1] || 'jpg';
      const filename = `${crypto.randomUUID()}.${ext}`;
      const uploadDir = path.join(process.cwd(), 'uploads');
      
      // Ensure uploads directory exists
      await fs.mkdir(uploadDir, { recursive: true });
      
      // Save file
      const filePath = path.join(uploadDir, filename);
      await fs.writeFile(filePath, req.file.buffer);
      
      // Create URL path
      const url = `/uploads/${filename}`;
      
      const photo = await storage.addUserPhoto({
        userId: currentUserId,
        url: url,
        isPrimary: false,
      });
      
      res.status(201).json(photo);
    } catch (error) {
      console.error("Error uploading photo:", error);
      res.status(500).json({ error: "Failed to upload photo" });
    }
  });

  // Verification Routes

  // Upload photo for verification only (does NOT add to user profile photos)
  app.post("/api/verification/upload", isAuthenticated, upload.single("file"), async (req: any, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }
      
      // Upload to object storage but DON'T add to user photos
      const objectPath = await objectStorageService.uploadFromBuffer(
        req.file.buffer,
        req.file.mimetype
      );
      
      // Return just the URL, not a photo record
      res.status(201).json({ url: objectPath });
    } catch (error) {
      console.error("Error uploading verification photo:", error);
      res.status(500).json({ error: "Failed to upload photo" });
    }
  });

  // Submit verification request
  app.post("/api/verification/submit", isAuthenticated, async (req: any, res) => {
    try {
      const currentUserId = req.user?.id;
      if (!currentUserId) {
        return res.status(401).json({ error: "Not authenticated" });
      }

      const { firstName, lastName, dateOfBirth, ssnLast4, idFrontUrl, idBackUrl, selfieUrl } = req.body;

      if (!firstName || !lastName || !dateOfBirth || !idFrontUrl || !idBackUrl || !selfieUrl) {
        return res.status(400).json({ error: "All fields are required" });
      }

      const verificationRequest = await storage.createVerificationRequest({
        userId: currentUserId,
        firstName,
        lastName,
        dateOfBirth,
        ssnLast4: ssnLast4 || null,
        idFrontUrl,
        idBackUrl,
        selfieUrl,
      });

      // Update status to processing
      await storage.updateVerificationRequest(verificationRequest.id, { status: "processing" });

      // Process verification asynchronously
      processVerification(verificationRequest.id, currentUserId, firstName, lastName, idFrontUrl, selfieUrl);

      res.status(201).json({ 
        success: true, 
        requestId: verificationRequest.id,
        message: "Verification submitted and processing" 
      });
    } catch (error: any) {
      console.error("Error submitting verification:", error);
      res.status(500).json({ error: "Failed to submit verification" });
    }
  });

  // Get verification status
  app.get("/api/verification/status", isAuthenticated, async (req: any, res) => {
    try {
      const currentUserId = req.user?.id;
      if (!currentUserId) {
        return res.status(401).json({ error: "Not authenticated" });
      }

      const requests = await storage.getUserVerificationRequests(currentUserId);
      const latestRequest = requests[0];

      if (!latestRequest) {
        return res.json({ status: "none", verified: false });
      }

      res.json({
        status: latestRequest.status,
        verified: latestRequest.status === "approved",
        idVerificationPassed: latestRequest.idVerificationPassed,
        faceMatchPassed: latestRequest.faceMatchPassed,
        rejectionReason: latestRequest.rejectionReason,
        createdAt: latestRequest.createdAt,
      });
    } catch (error) {
      console.error("Error fetching verification status:", error);
      res.status(500).json({ error: "Failed to fetch verification status" });
    }
  });

  // Helper function to process verification
  async function processVerification(
    requestId: string,
    userId: string,
    formFirstName: string,
    formLastName: string,
    idFrontUrl: string,
    selfieUrl: string
  ) {
    console.log(`[Verification] Starting processing for request ${requestId}, user ${userId}`);
    try {
      // Fetch the ID image from object storage
      const idObjectName = objectStorageService.getObjectNameFromPath(idFrontUrl) || "";
      const selfieObjectName = objectStorageService.getObjectNameFromPath(selfieUrl) || "";
      console.log(`[Verification] Fetching images: ID=${idObjectName}, Selfie=${selfieObjectName}`);
      
      const idImageBuffer = await objectStorageService.getObjectAsBuffer(idObjectName);
      const selfieBuffer = await objectStorageService.getObjectAsBuffer(selfieObjectName);

      if (!idImageBuffer || !selfieBuffer) {
        console.log(`[Verification] Failed to retrieve images - ID: ${!!idImageBuffer}, Selfie: ${!!selfieBuffer}`);
        await storage.updateVerificationRequest(requestId, {
          status: "rejected",
          rejectionReason: "Could not retrieve uploaded images",
        });
        return;
      }

      console.log(`[Verification] Images retrieved successfully. ID size: ${idImageBuffer.length}, Selfie size: ${selfieBuffer.length}`);
      const idBase64 = idImageBuffer.toString("base64");
      const selfieBase64 = selfieBuffer.toString("base64");
      
      // Detect mime types from file paths
      const idMimeType = getMimeTypeFromPath(idFrontUrl);
      const selfieMimeType = getMimeTypeFromPath(selfieUrl);
      console.log(`[Verification] Detected mime types: ID=${idMimeType}, Selfie=${selfieMimeType}`);

      // Step 1: Extract info from ID and validate it's a real ID document
      console.log(`[Verification] Step 1: Calling Gemini to extract ID info...`);
      const idResult = await extractIdInfo(idBase64, idMimeType);
      console.log(`[Verification] ID extraction result:`, JSON.stringify(idResult, null, 2));
      
      // Check if the uploaded image is actually a valid ID
      if (!idResult.isValidId) {
        console.log(`[Verification] REJECTED: Not a valid ID document. Error: ${idResult.error}`);
        await storage.updateVerificationRequest(requestId, {
          status: "rejected",
          idVerificationPassed: false,
          faceMatchPassed: false,
          rejectionReason: idResult.error || "The uploaded image is not a valid government-issued ID document. Please upload a clear photo of your driver's license, passport, or state ID.",
        });
        return;
      }
      
      // Step 2: Compare names
      const formFullName = `${formFirstName} ${formLastName}`;
      const nameComparison = compareNames(formFullName, idResult.extractedName);
      console.log(`[Verification] Step 2: Name comparison - Form: "${formFullName}", Extracted: "${idResult.extractedName}", Match: ${nameComparison.match}, Similarity: ${nameComparison.similarity}`);

      // Step 3: Compare faces
      console.log(`[Verification] Step 3: Calling Gemini to compare faces...`);
      const faceResult = await compareFaces(idBase64, idMimeType, selfieBase64, selfieMimeType);
      console.log(`[Verification] Face comparison result:`, JSON.stringify(faceResult, null, 2));

      const idVerificationPassed = idResult.success && idResult.isValidId && nameComparison.match;
      const faceMatchPassed = faceResult.success && faceResult.match && faceResult.confidence >= 0.6;

      const overallPassed = idVerificationPassed && faceMatchPassed;
      console.log(`[Verification] Results: idVerificationPassed=${idVerificationPassed}, faceMatchPassed=${faceMatchPassed}, overallPassed=${overallPassed}`);

      // Update the verification request
      await storage.updateVerificationRequest(requestId, {
        status: overallPassed ? "approved" : "rejected",
        idVerificationPassed,
        faceMatchPassed,
        extractedName: idResult.extractedName,
        nameMatchScore: nameComparison.similarity,
        faceMatchScore: faceResult.confidence,
        rejectionReason: overallPassed ? null : 
          !idVerificationPassed ? "Name on ID does not match provided name" :
          !faceMatchPassed ? "Selfie does not match ID photo" : null,
      });

      // If approved, update user as verified
      if (overallPassed) {
        console.log(`[Verification] APPROVED: Updating user ${userId} as verified`);
        await storage.updateUser(userId, { 
          verified: true,
          badges: ["Identity Verified"],
        });
      } else {
        console.log(`[Verification] REJECTED: Verification failed`);
      }
    } catch (error) {
      console.error("[Verification] Error processing verification:", error);
      await storage.updateVerificationRequest(requestId, {
        status: "rejected",
        rejectionReason: "Verification processing failed. Please try again.",
      });
    }
  }

  return httpServer;
}
