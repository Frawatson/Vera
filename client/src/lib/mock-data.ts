import { CheckCircle, Shield, Star, Crown } from "lucide-react";
import user1 from "@assets/generated_images/portrait_of_a_professional_woman_for_user_profile.png";
import user2 from "@assets/generated_images/portrait_of_a_professional_man_for_user_profile.png";

export const USERS = [
  {
    id: 1,
    name: "Sarah Chen",
    age: 28,
    location: "San Francisco, CA",
    image: user1,
    bio: "Architect who loves jazz clubs and hiking. Looking for genuine connection and someone who enjoys good conversation.",
    safetyRating: 4.9,
    verified: true,
    badges: ["Identity Verified", "Background Checked", "Reference Checked"],
    interests: ["Architecture", "Jazz", "Hiking", "Art History"],
    isPremier: true,
  },
  {
    id: 2,
    name: "James Wilson",
    age: 32,
    location: "San Francisco, CA",
    image: user2,
    bio: "Tech entrepreneur focused on sustainable energy. Weekend surfer and amateur chef.",
    safetyRating: 5.0,
    verified: true,
    badges: ["Identity Verified", "Background Checked", "In-Person Interviewed"],
    interests: ["Sustainability", "Surfing", "Cooking", "Travel"],
    isPremier: true,
  },
  {
    id: 3,
    name: "Elena Rodriguez",
    age: 29,
    location: "Oakland, CA",
    image: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=1000",
    bio: "Pediatrician with a passion for salsa dancing. Looking for a partner to explore the city with.",
    safetyRating: 4.8,
    verified: true,
    badges: ["Identity Verified", "Background Checked"],
    interests: ["Medicine", "Salsa", "Travel", "Reading"],
    isPremier: false,
  },
  {
    id: 4,
    name: "Michael Chang",
    age: 31,
    location: "San Jose, CA",
    image: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=1000",
    bio: "Landscape photographer. I spend my weekends chasing light. Looking for a muse or a fellow adventurer.",
    safetyRating: 4.9,
    verified: true,
    badges: ["Identity Verified", "Background Checked", "Reference Checked"],
    interests: ["Photography", "Hiking", "Nature", "Coffee"],
    isPremier: false,
  }
];

export const EVENTS = [
  {
    id: 1,
    title: "Exclusive Rooftop Mixer",
    date: "Oct 15, 7:00 PM",
    location: "The View Lounge, SF",
    description: "An evening of cocktails and conversation for verified members.",
    image: "https://images.unsplash.com/photo-1519671482502-9759101d4561?auto=format&fit=crop&q=80&w=1000",
  },
  {
    id: 2,
    title: "Art Gallery Private View",
    date: "Oct 22, 6:30 PM",
    location: "Modern Art Museum, SF",
    description: "Private tour of the new exhibition followed by wine tasting.",
    image: "https://images.unsplash.com/photo-1536924940846-227afb31e2a5?auto=format&fit=crop&q=80&w=1000",
  }
];
