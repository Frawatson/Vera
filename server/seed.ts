import { db } from "./db";
import { users, connections, messages } from "@shared/schema";
import { sql } from "drizzle-orm";

async function seed() {
  console.log("Seeding database...");

  // Clear existing data
  await db.delete(messages);
  await db.delete(connections);
  await db.delete(users);

  // Create demo users
  const demoUsers = [
    {
      id: "demo-user-1",
      email: "me@vera.com",
      passwordHash: "hashed_password_1",
      name: "Me (Demo User)",
      age: 30,
      location: "San Francisco, CA",
      bio: "This is you! Try connecting with other members and sending messages.",
      image: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=1000",
      interests: ["Technology", "Hiking", "Coffee"],
      verified: true,
      isPremier: true,
      safetyRating: 5.0,
      badges: ["Identity Verified", "Background Checked"],
    },
    {
      id: "user-sarah",
      email: "sarah@example.com",
      passwordHash: "hashed_password_2",
      name: "Sarah Chen",
      age: 28,
      location: "San Francisco, CA",
      bio: "Architect who loves jazz clubs and hiking. Looking for genuine connection and someone who enjoys good conversation.",
      image: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=1000",
      interests: ["Architecture", "Jazz", "Hiking", "Art History"],
      verified: true,
      isPremier: true,
      safetyRating: 4.9,
      badges: ["Identity Verified", "Background Checked", "Reference Checked"],
    },
    {
      id: "user-james",
      email: "james@example.com",
      passwordHash: "hashed_password_3",
      name: "James Wilson",
      age: 32,
      location: "San Francisco, CA",
      bio: "Tech entrepreneur focused on sustainable energy. Weekend surfer and amateur chef.",
      image: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=1000",
      interests: ["Sustainability", "Surfing", "Cooking", "Travel"],
      verified: true,
      isPremier: true,
      safetyRating: 5.0,
      badges: ["Identity Verified", "Background Checked", "In-Person Interviewed"],
    },
    {
      id: "user-elena",
      email: "elena@example.com",
      passwordHash: "hashed_password_4",
      name: "Elena Rodriguez",
      age: 29,
      location: "Oakland, CA",
      bio: "Pediatrician with a passion for salsa dancing. Looking for a partner to explore the city with.",
      image: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=1000",
      interests: ["Medicine", "Salsa", "Travel", "Reading"],
      verified: true,
      isPremier: false,
      safetyRating: 4.8,
      badges: ["Identity Verified", "Background Checked"],
    },
    {
      id: "user-michael",
      email: "michael@example.com",
      passwordHash: "hashed_password_5",
      name: "Michael Chang",
      age: 31,
      location: "San Jose, CA",
      bio: "Landscape photographer. I spend my weekends chasing light. Looking for a muse or a fellow adventurer.",
      image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=1000",
      interests: ["Photography", "Hiking", "Nature", "Coffee"],
      verified: true,
      isPremier: false,
      safetyRating: 4.9,
      badges: ["Identity Verified", "Background Checked", "Reference Checked"],
    },
    {
      id: "user-lisa",
      email: "lisa@example.com",
      passwordHash: "hashed_password_6",
      name: "Lisa Park",
      age: 27,
      location: "Berkeley, CA",
      bio: "Data scientist by day, pottery enthusiast by night. Looking for someone who appreciates both logic and creativity.",
      image: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&q=80&w=1000",
      interests: ["Data Science", "Pottery", "Yoga", "Wine Tasting"],
      verified: true,
      isPremier: true,
      safetyRating: 4.7,
      badges: ["Identity Verified", "Background Checked"],
    },
  ];

  await db.insert(users).values(demoUsers);

  // Create some connections (Sarah is already connected)
  await db.insert(connections).values([
    {
      requesterId: "demo-user-1",
      receiverId: "user-sarah",
      status: "accepted",
    },
    {
      requesterId: "user-james",
      receiverId: "demo-user-1",
      status: "pending",
    },
  ]);

  // Create some messages with Sarah
  await db.insert(messages).values([
    {
      senderId: "user-sarah",
      receiverId: "demo-user-1",
      content: "Hi! I saw you're into architecture too?",
      read: true,
    },
    {
      senderId: "demo-user-1",
      receiverId: "user-sarah",
      content: "Yes! I love exploring different architectural styles.",
      read: true,
    },
    {
      senderId: "user-sarah",
      receiverId: "demo-user-1",
      content: "That's amazing! Have you checked out the new museum downtown?",
      read: true,
    },
    {
      senderId: "demo-user-1",
      receiverId: "user-sarah",
      content: "Not yet, but I've been meaning to! Want to go together?",
      read: true,
    },
    {
      senderId: "user-sarah",
      receiverId: "demo-user-1",
      content: "That sounds like a great idea! Let's plan for this weekend. 🏛️",
      read: false,
    },
  ]);

  console.log("Database seeded successfully!");
}

seed()
  .catch((error) => {
    console.error("Error seeding database:", error);
    process.exit(1);
  })
  .finally(() => {
    process.exit(0);
  });
