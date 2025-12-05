import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { ShieldCheck, Star, Crown } from "lucide-react";
import { motion } from "framer-motion";

interface ProfileCardProps {
  user: {
    id: number;
    name: string;
    age: number;
    location: string;
    image: string;
    bio: string;
    safetyRating: number;
    verified: boolean;
    badges: string[];
    isPremier?: boolean;
  };
}

export function ProfileCard({ user }: ProfileCardProps) {
  return (
    <motion.div
      whileHover={{ y: -5 }}
      transition={{ duration: 0.2 }}
    >
      <Card className="overflow-hidden border-border/50 bg-card hover:shadow-lg transition-all duration-300 group h-full flex flex-col">
        <div className="relative aspect-[3/4] overflow-hidden">
          <img
            src={user.image}
            alt={user.name}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          
          {user.isPremier && (
            <div className="absolute top-4 right-4 bg-gradient-to-r from-gold to-yellow-500 text-white text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1 shadow-lg">
              <Crown className="h-3 w-3" />
              PREMIER
            </div>
          )}

          <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-6 pt-20 text-white">
            <div className="flex justify-between items-end">
              <div>
                <h3 className="text-2xl font-serif font-bold">{user.name}, {user.age}</h3>
                <p className="text-white/80 text-sm">{user.location}</p>
              </div>
              <div className="flex flex-col items-end">
                <div className="flex items-center gap-1 bg-emerald-500/90 backdrop-blur-sm px-2 py-1 rounded-md text-xs font-bold">
                  <ShieldCheck className="h-3 w-3" />
                  {user.safetyRating} Safe
                </div>
              </div>
            </div>
          </div>
        </div>

        <CardContent className="p-6 flex-grow">
          <div className="flex flex-wrap gap-2 mb-4">
            {user.badges.map((badge, i) => (
              <Badge key={i} variant="secondary" className="text-[10px] font-medium bg-secondary text-secondary-foreground border-transparent">
                {badge}
              </Badge>
            ))}
          </div>
          <p className="text-muted-foreground text-sm line-clamp-3">
            "{user.bio}"
          </p>
        </CardContent>
      </Card>
    </motion.div>
  );
}
