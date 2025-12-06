import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { ShieldCheck, Crown, Heart, Check, MessageCircle, Clock } from "lucide-react";
import { motion } from "framer-motion";
import { useState } from "react";
import { useLocation } from "wouter";
import type { User } from "@shared/schema";

interface ProfileCardProps {
  user: User;
  onConnect?: (userId: string) => void;
  connectionStatus?: "none" | "pending" | "accepted" | "rejected";
}

export function ProfileCard({ user, onConnect, connectionStatus = "none" }: ProfileCardProps) {
  const [justRequested, setJustRequested] = useState(false);
  const [, setLocation] = useLocation();

  const handleConnect = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (connectionStatus === "none" && !justRequested) {
      setJustRequested(true);
      if (onConnect) {
        onConnect(user.id);
      }
    }
  };

  const isConnected = connectionStatus === "accepted";
  const isPending = connectionStatus === "pending" || justRequested;

  const handleCardClick = () => {
    setLocation(`/profile/${user.id}`);
  };

  return (
    <motion.div
      whileHover={{ y: -5 }}
      transition={{ duration: 0.2 }}
      className="h-full cursor-pointer"
      onClick={handleCardClick}
      data-testid={`card-profile-${user.id}`}
    >
      <Card className="overflow-hidden border-border/50 bg-card hover:shadow-lg transition-all duration-300 group h-full flex flex-col">
        <div className="relative aspect-[3/4] overflow-hidden">
          <img
            src={user.image || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=600"}
            alt={user.name || "Profile"}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          
          {user.isPremier && (
            <div className="absolute top-4 right-4 bg-gradient-to-r from-gold to-yellow-500 text-white text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1 shadow-lg">
              <Crown className="h-3 w-3" />
              PREMIER
            </div>
          )}

          <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 via-black/50 to-transparent p-6 pt-20 text-white">
            <div className="flex justify-between items-end">
              <div>
                <h3 className="text-2xl font-serif font-bold">{user.name}, {user.age}</h3>
                <p className="text-white/80 text-sm">{user.location}</p>
              </div>
              <div className="flex flex-col items-end">
                <div className="flex items-center gap-1 bg-emerald-500/90 backdrop-blur-sm px-2 py-1 rounded-md text-xs font-bold shadow-sm">
                  <ShieldCheck className="h-3 w-3" />
                  {user.safetyRating} Safe
                </div>
              </div>
            </div>
          </div>
        </div>

        <CardContent className="p-6 flex-grow space-y-4">
          <div className="flex flex-wrap gap-2">
            {user.badges.map((badge, i) => (
              <Badge key={i} variant="secondary" className="text-[10px] font-medium bg-secondary text-secondary-foreground border-transparent">
                {badge}
              </Badge>
            ))}
          </div>
          
          <p className="text-muted-foreground text-sm line-clamp-3 italic">
            "{user.bio}"
          </p>

          {user.interests && (
            <div className="flex flex-wrap gap-1 pt-2">
              {user.interests.map((interest, i) => (
                <span key={i} className="text-[10px] text-muted-foreground bg-muted px-2 py-1 rounded-md">
                  #{interest}
                </span>
              ))}
            </div>
          )}
        </CardContent>

        <CardFooter className="p-6 pt-0 mt-auto">
          <Button 
            className={`w-full transition-all duration-300 ${
              isConnected 
                ? "bg-emerald-500 hover:bg-emerald-600 text-white" 
                : isPending
                  ? "bg-amber-500 hover:bg-amber-600 text-white"
                  : "bg-primary text-primary-foreground hover:bg-primary/90"
            }`}
            onClick={isConnected ? () => setLocation("/chat") : handleConnect}
            disabled={isPending}
            data-testid={`button-connect-${user.id}`}
          >
            {isConnected ? (
              <>
                <MessageCircle className="mr-2 h-4 w-4" /> Message
              </>
            ) : isPending ? (
              <>
                <Clock className="mr-2 h-4 w-4" /> Request Pending
              </>
            ) : (
              <>
                <Heart className="mr-2 h-4 w-4" /> Connect
              </>
            )}
          </Button>
        </CardFooter>
      </Card>
    </motion.div>
  );
}
