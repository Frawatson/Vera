import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { 
  ShieldCheck, 
  Crown, 
  Heart, 
  Check, 
  ArrowLeft, 
  MapPin, 
  MessageCircle,
  Star,
  ChevronLeft,
  ChevronRight
} from "lucide-react";
import { motion } from "framer-motion";
import { useState } from "react";
import { useParams, useLocation } from "wouter";
import { useUser, useUserPhotos, useReviews, useCreateConnection, useConnections } from "@/lib/api";
import { getCurrentUserId } from "@/lib/current-user";
import { useToast } from "@/hooks/use-toast";
import { ReviewModal } from "@/components/reviews/ReviewModal";

export default function Profile() {
  const { id } = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0);
  const [isReviewOpen, setIsReviewOpen] = useState(false);
  
  const currentUserId = getCurrentUserId();
  const { data: user, isLoading: isUserLoading } = useUser(id);
  const { data: photos = [] } = useUserPhotos(id);
  const { data: reviews = [] } = useReviews(id);
  const { data: connections = [] } = useConnections(currentUserId || undefined, undefined);
  const createConnection = useCreateConnection();

  const existingConnection = connections.find(
    c => (c.requesterId === currentUserId && c.receiverId === id) ||
         (c.requesterId === id && c.receiverId === currentUserId)
  );

  const isConnected = existingConnection?.status === "accepted";
  const isPending = existingConnection?.status === "pending";

  const handleConnect = () => {
    if (!id) return;
    
    createConnection.mutate(
      { receiverId: id, requesterId: currentUserId, status: "pending" },
      {
        onSuccess: () => {
          toast({
            title: "Connection Request Sent",
            description: "If they accept, you'll be able to chat safely.",
            duration: 3000,
          });
        },
        onError: (error: any) => {
          const message = error?.message?.includes("already exists") 
            ? "You already have a connection with this user."
            : "Failed to send connection request. Please try again.";
          toast({
            variant: "destructive",
            title: "Error",
            description: message,
            duration: 3000,
          });
        },
      }
    );
  };

  const displayPhotos = photos.length > 0 
    ? photos.map(p => p.url) 
    : user?.image 
      ? [user.image] 
      : ["https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=600"];

  const nextPhoto = () => {
    setCurrentPhotoIndex((prev) => (prev + 1) % displayPhotos.length);
  };

  const prevPhoto = () => {
    setCurrentPhotoIndex((prev) => (prev - 1 + displayPhotos.length) % displayPhotos.length);
  };

  if (isUserLoading) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <Navbar />
        <main className="flex-grow flex items-center justify-center">
          <div className="animate-pulse text-muted-foreground">Loading profile...</div>
        </main>
        <Footer />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <Navbar />
        <main className="flex-grow flex flex-col items-center justify-center">
          <p className="text-xl text-muted-foreground mb-4">User not found</p>
          <Button onClick={() => setLocation("/discover")} variant="outline">
            <ArrowLeft className="mr-2 h-4 w-4" /> Back to Discover
          </Button>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar />
      <main className="flex-grow py-8">
        <div className="container mx-auto px-4">
          <Button 
            variant="ghost" 
            className="mb-6" 
            onClick={() => setLocation("/discover")}
            data-testid="button-back-discover"
          >
            <ArrowLeft className="mr-2 h-4 w-4" /> Back to Discover
          </Button>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-1">
              <Card className="overflow-hidden">
                <div className="relative aspect-[3/4]">
                  <motion.img
                    key={currentPhotoIndex}
                    src={displayPhotos[currentPhotoIndex]}
                    alt={user.name || "Profile"}
                    className="h-full w-full object-cover"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.3 }}
                  />
                  
                  {displayPhotos.length > 1 && (
                    <>
                      <button
                        onClick={prevPhoto}
                        className="absolute left-2 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white p-2 rounded-full transition-colors"
                        data-testid="button-prev-photo"
                      >
                        <ChevronLeft className="h-5 w-5" />
                      </button>
                      <button
                        onClick={nextPhoto}
                        className="absolute right-2 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white p-2 rounded-full transition-colors"
                        data-testid="button-next-photo"
                      >
                        <ChevronRight className="h-5 w-5" />
                      </button>
                      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-1.5">
                        {displayPhotos.map((_, i) => (
                          <button
                            key={i}
                            onClick={() => setCurrentPhotoIndex(i)}
                            className={`h-2 w-2 rounded-full transition-colors ${
                              i === currentPhotoIndex ? "bg-white" : "bg-white/50"
                            }`}
                            data-testid={`button-photo-dot-${i}`}
                          />
                        ))}
                      </div>
                    </>
                  )}

                  {user.isPremier && (
                    <div className="absolute top-4 right-4 bg-gradient-to-r from-gold to-yellow-500 text-white text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1 shadow-lg">
                      <Crown className="h-3 w-3" />
                      PREMIER
                    </div>
                  )}
                </div>
              </Card>

              <div className="mt-4 flex gap-3">
                {isConnected ? (
                  <Button 
                    className="flex-1 bg-emerald-500 hover:bg-emerald-600"
                    onClick={() => setLocation("/chat")}
                    data-testid="button-message-user"
                  >
                    <MessageCircle className="mr-2 h-4 w-4" /> Message
                  </Button>
                ) : isPending ? (
                  <Button className="flex-1 bg-muted" disabled data-testid="button-pending">
                    <Check className="mr-2 h-4 w-4" /> Request Pending
                  </Button>
                ) : (
                  <Button 
                    className="flex-1 bg-primary"
                    onClick={handleConnect}
                    disabled={createConnection.isPending}
                    data-testid="button-connect-user"
                  >
                    <Heart className="mr-2 h-4 w-4" /> Connect
                  </Button>
                )}
                <Button 
                  variant="outline"
                  onClick={() => setIsReviewOpen(true)}
                  data-testid="button-leave-review"
                >
                  <Star className="mr-2 h-4 w-4" /> Review
                </Button>
              </div>
            </div>

            <div className="lg:col-span-2 space-y-6">
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h1 className="font-serif text-3xl font-bold text-primary" data-testid="text-user-name">
                        {user.name}, {user.age}
                      </h1>
                      <p className="text-muted-foreground flex items-center gap-1 mt-1" data-testid="text-user-location">
                        <MapPin className="h-4 w-4" /> {user.location}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 bg-emerald-500/10 px-3 py-2 rounded-lg">
                      <ShieldCheck className="h-5 w-5 text-emerald-500" />
                      <span className="font-bold text-emerald-600" data-testid="text-safety-rating">
                        {user.safetyRating?.toFixed(1)} Safety
                      </span>
                    </div>
                  </div>

                  {user.badges && user.badges.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-4">
                      {user.badges.map((badge, i) => (
                        <Badge 
                          key={i} 
                          variant="secondary" 
                          className="text-xs"
                          data-testid={`badge-${badge.toLowerCase().replace(/\s+/g, '-')}`}
                        >
                          {badge}
                        </Badge>
                      ))}
                    </div>
                  )}

                  <div className="border-t pt-4">
                    <h3 className="font-semibold mb-2">About</h3>
                    <p className="text-muted-foreground italic" data-testid="text-user-bio">
                      "{user.bio}"
                    </p>
                  </div>

                  {user.interests && user.interests.length > 0 && (
                    <div className="border-t pt-4 mt-4">
                      <h3 className="font-semibold mb-2">Interests</h3>
                      <div className="flex flex-wrap gap-2">
                        {user.interests.map((interest, i) => (
                          <span 
                            key={i} 
                            className="text-sm bg-muted px-3 py-1 rounded-full"
                            data-testid={`interest-${interest.toLowerCase()}`}
                          >
                            #{interest}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <h3 className="font-semibold mb-4">Reviews ({reviews.length})</h3>
                  {reviews.length > 0 ? (
                    <div className="space-y-4">
                      {reviews.slice(0, 5).map((review) => (
                        <div 
                          key={review.id} 
                          className="border-b last:border-0 pb-4 last:pb-0"
                          data-testid={`review-${review.id}`}
                        >
                          <div className="flex items-center gap-2 mb-2">
                            <div className="flex">
                              {[...Array(5)].map((_, i) => (
                                <Star 
                                  key={i} 
                                  className={`h-4 w-4 ${
                                    i < review.safetyRating 
                                      ? "text-yellow-500 fill-yellow-500" 
                                      : "text-gray-300"
                                  }`}
                                />
                              ))}
                            </div>
                            <span className="text-xs text-muted-foreground">
                              Profile Accuracy: {review.profileAccuracy}
                            </span>
                          </div>
                          {review.behaviorComments && (
                            <p className="text-sm text-muted-foreground">
                              "{review.behaviorComments}"
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-muted-foreground text-sm">
                      No reviews yet. Be the first to leave a review after connecting!
                    </p>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </main>
      <Footer />

      <ReviewModal 
        isOpen={isReviewOpen} 
        onClose={() => setIsReviewOpen(false)} 
        userId={id || ""}
      />
    </div>
  );
}
