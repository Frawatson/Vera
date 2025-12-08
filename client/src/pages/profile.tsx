import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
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
  ChevronRight,
  Ban,
  Flag,
  MoreVertical,
  AlertCircle,
  Clock,
  XCircle
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { motion } from "framer-motion";
import { useState } from "react";
import { useParams, useLocation, Link } from "wouter";
import { useUser, useUserPhotos, useReviews, useCreateConnection, useConnections, useIsBlocked, useBlockUser, useUnblockUser, useReportUser, useVerificationStatus } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { ReviewModal } from "@/components/reviews/ReviewModal";

export default function Profile() {
  const { id } = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0);
  const [isReviewOpen, setIsReviewOpen] = useState(false);
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("");
  const [reportDetails, setReportDetails] = useState("");
  
  const { user: currentUser } = useAuth();
  const currentUserId = currentUser?.id;
  const { data: user, isLoading: isUserLoading } = useUser(id);
  const { data: photos = [] } = useUserPhotos(id);
  const { data: reviews = [] } = useReviews(id);
  const { data: connections = [] } = useConnections(currentUserId || undefined, undefined);
  const { data: blockStatus } = useIsBlocked(id);
  const createConnection = useCreateConnection();
  const blockUser = useBlockUser();
  const unblockUser = useUnblockUser();
  const reportUser = useReportUser();
  
  const isOwnProfile = currentUserId === id;
  const { data: verificationStatus } = useVerificationStatus(currentUserId, isOwnProfile);
  
  const isBlocked = blockStatus?.isBlocked || false;

  const existingConnection = connections.find(
    c => (c.requesterId === currentUserId && c.receiverId === id) ||
         (c.requesterId === id && c.receiverId === currentUserId)
  );

  const isConnected = existingConnection?.status === "accepted";
  const isPending = existingConnection?.status === "pending";
  const hasConfirmedDate = existingConnection?.dateConfirmed === true;

  const handleConnect = () => {
    if (!id || !currentUserId) return;
    
    createConnection.mutate(
      { receiverId: id, requesterId: currentUserId, status: "pending" },
      {
        onSuccess: () => {
          toast({
            title: "Connection Request Sent",
            description: "If they accept, you'll be able to chat safely.",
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
          });
        },
      }
    );
  };

  const handleBlock = () => {
    if (!id) return;
    
    blockUser.mutate(id, {
      onSuccess: () => {
        toast({
          title: "User Blocked",
          description: "This user has been blocked and will no longer appear in your feed.",
        });
      },
      onError: () => {
        toast({
          variant: "destructive",
          title: "Error",
          description: "Failed to block user. Please try again.",
        });
      },
    });
  };

  const handleUnblock = () => {
    if (!id) return;
    
    unblockUser.mutate(id, {
      onSuccess: () => {
        toast({
          title: "User Unblocked",
          description: "This user has been unblocked.",
        });
      },
      onError: () => {
        toast({
          variant: "destructive",
          title: "Error",
          description: "Failed to unblock user. Please try again.",
        });
      },
    });
  };

  const handleReport = () => {
    if (!id || !reportReason) return;
    
    reportUser.mutate(
      { userId: id, reason: reportReason, details: reportDetails || undefined },
      {
        onSuccess: () => {
          toast({
            title: "Report Submitted",
            description: "Thank you for helping keep our community safe. We'll review your report.",
          });
          setIsReportOpen(false);
          setReportReason("");
          setReportDetails("");
        },
        onError: () => {
          toast({
            variant: "destructive",
            title: "Error",
            description: "Failed to submit report. Please try again.",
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

          {isOwnProfile && verificationStatus && verificationStatus.status !== "none" && (
            <div className={`mb-6 p-4 rounded-lg flex items-center gap-3 ${
              verificationStatus.status === "approved" 
                ? "bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800" 
                : verificationStatus.status === "rejected"
                ? "bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800"
                : "bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800"
            }`} data-testid="verification-status-banner">
              {verificationStatus.status === "approved" ? (
                <>
                  <ShieldCheck className="h-5 w-5 text-emerald-600" />
                  <div>
                    <p className="font-medium text-emerald-700 dark:text-emerald-400">Identity Verified</p>
                    <p className="text-sm text-emerald-600 dark:text-emerald-500">Your identity has been successfully verified.</p>
                  </div>
                </>
              ) : verificationStatus.status === "rejected" ? (
                <>
                  <XCircle className="h-5 w-5 text-red-600" />
                  <div className="flex-1">
                    <p className="font-medium text-red-700 dark:text-red-400">Verification Failed</p>
                    <p className="text-sm text-red-600 dark:text-red-500">
                      {verificationStatus.rejectionReason || "Your verification was not approved."}
                    </p>
                  </div>
                  <Link href="/verify">
                    <Button variant="outline" size="sm" className="border-red-300 text-red-700 hover:bg-red-100" data-testid="button-retry-verification">
                      Try Again
                    </Button>
                  </Link>
                </>
              ) : (
                <>
                  <Clock className="h-5 w-5 text-amber-600 animate-pulse" />
                  <div>
                    <p className="font-medium text-amber-700 dark:text-amber-400">Verification In Progress</p>
                    <p className="text-sm text-amber-600 dark:text-amber-500">
                      {verificationStatus.status === "submitted" 
                        ? "Your verification has been submitted and is being processed."
                        : "We're reviewing your documents. This usually takes a few seconds."}
                    </p>
                  </div>
                </>
              )}
            </div>
          )}

          {isOwnProfile && (!verificationStatus || verificationStatus.status === "none") && !user.verified && (
            <div className="mb-6 p-4 rounded-lg bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 flex items-center gap-3" data-testid="verification-prompt-banner">
              <AlertCircle className="h-5 w-5 text-blue-600" />
              <div className="flex-1">
                <p className="font-medium text-blue-700 dark:text-blue-400">Get Verified</p>
                <p className="text-sm text-blue-600 dark:text-blue-500">Verify your identity to build trust with other members.</p>
              </div>
              <Link href="/verify">
                <Button size="sm" className="bg-blue-600 hover:bg-blue-700" data-testid="button-start-verification">
                  Verify Now
                </Button>
              </Link>
            </div>
          )}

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
                    disabled={createConnection.isPending || isBlocked}
                    data-testid="button-connect-user"
                  >
                    <Heart className="mr-2 h-4 w-4" /> Connect
                  </Button>
                )}
                {hasConfirmedDate && (
                  <Button 
                    variant="outline"
                    onClick={() => setIsReviewOpen(true)}
                    data-testid="button-leave-review"
                  >
                    <Star className="mr-2 h-4 w-4" /> Review
                  </Button>
                )}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" size="icon" data-testid="button-more-options">
                      <MoreVertical className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    {isBlocked ? (
                      <DropdownMenuItem 
                        onClick={handleUnblock}
                        disabled={unblockUser.isPending}
                        data-testid="button-unblock-user"
                      >
                        <Ban className="mr-2 h-4 w-4" />
                        Unblock User
                      </DropdownMenuItem>
                    ) : (
                      <DropdownMenuItem 
                        onClick={handleBlock}
                        disabled={blockUser.isPending}
                        className="text-red-600 focus:text-red-600"
                        data-testid="button-block-user"
                      >
                        <Ban className="mr-2 h-4 w-4" />
                        Block User
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuItem 
                      onClick={() => setIsReportOpen(true)}
                      className="text-red-600 focus:text-red-600"
                      data-testid="button-report-user"
                    >
                      <Flag className="mr-2 h-4 w-4" />
                      Report User
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
              
              {isBlocked && (
                <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-lg text-center">
                  <p className="text-sm text-red-600 font-medium" data-testid="text-user-blocked">
                    You have blocked this user
                  </p>
                </div>
              )}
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

      <Dialog open={isReportOpen} onOpenChange={setIsReportOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Report User</DialogTitle>
            <DialogDescription>
              Help us keep the community safe by reporting inappropriate behavior.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="report-reason">Reason for Report</Label>
              <Select value={reportReason} onValueChange={setReportReason}>
                <SelectTrigger id="report-reason" data-testid="select-report-reason">
                  <SelectValue placeholder="Select a reason" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="harassment">Harassment or Bullying</SelectItem>
                  <SelectItem value="fake_profile">Fake or Misleading Profile</SelectItem>
                  <SelectItem value="inappropriate_content">Inappropriate Content</SelectItem>
                  <SelectItem value="scam">Scam or Fraud</SelectItem>
                  <SelectItem value="unsafe_behavior">Unsafe Behavior</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="report-details">Additional Details (Optional)</Label>
              <Textarea
                id="report-details"
                placeholder="Please provide any additional information..."
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                className="min-h-[100px]"
                data-testid="input-report-details"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setIsReportOpen(false);
                setReportReason("");
                setReportDetails("");
              }}
              data-testid="button-cancel-report"
            >
              Cancel
            </Button>
            <Button
              onClick={handleReport}
              disabled={!reportReason || reportUser.isPending}
              className="bg-red-600 hover:bg-red-700"
              data-testid="button-submit-report"
            >
              Submit Report
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
