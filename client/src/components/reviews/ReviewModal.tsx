import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Star, ShieldCheck } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useCreateReview, useUser } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";

interface ReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  userId: string;
}

function StarRating({ value, onChange }: { value: number; onChange: (val: number) => void }) {
  const [hoverValue, setHoverValue] = useState(0);
  
  return (
    <div className="flex gap-1" role="group" aria-label="Safety rating" data-testid="star-rating">
      {[1, 2, 3, 4, 5].map((star) => {
        const isSelected = (hoverValue || value) >= star;
        return (
          <button
            key={star}
            type="button"
            className="p-1 transition-transform hover:scale-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 rounded"
            onClick={() => onChange(star)}
            onMouseEnter={() => setHoverValue(star)}
            onMouseLeave={() => setHoverValue(0)}
            aria-label={`Rate ${star} out of 5 stars`}
            aria-pressed={value === star}
            data-testid={`star-${star}`}
          >
            <Star
              className={`h-8 w-8 transition-colors ${
                isSelected
                  ? "text-gold"
                  : "text-muted-foreground"
              }`}
              fill={isSelected ? "currentColor" : "none"}
              strokeWidth={isSelected ? 0 : 1.5}
            />
          </button>
        );
      })}
    </div>
  );
}

export function ReviewModal({ isOpen, onClose, userId }: ReviewModalProps) {
  const { toast } = useToast();
  const [step, setStep] = useState(1);
  const [safetyRating, setSafetyRating] = useState(5);
  const [profileAccuracy, setProfileAccuracy] = useState("yes");
  const [behaviorComments, setBehaviorComments] = useState("");
  
  const { data: reviewedUser } = useUser(userId);
  const createReview = useCreateReview(userId);
  const { user } = useAuth();

  const handleSubmit = () => {
    if (!user?.id) return;
    
    createReview.mutate(
      {
        reviewerId: user.id,
        reviewedId: userId,
        safetyRating,
        profileAccuracy,
        behaviorComments: behaviorComments || undefined,
      },
      {
        onSuccess: () => {
          toast({
            title: "Review Submitted",
            description: "Thank you for helping keep our community safe.",
          });
          onClose();
          setStep(1);
          setSafetyRating(5);
          setProfileAccuracy("yes");
          setBehaviorComments("");
        },
        onError: () => {
          toast({
            variant: "destructive",
            title: "Error",
            description: "Failed to submit review. Please try again.",
          });
        },
      }
    );
  };

  const getSafetyLabel = (rating: number) => {
    switch (rating) {
      case 1: return "Very Unsafe";
      case 2: return "Somewhat Unsafe";
      case 3: return "Neutral";
      case 4: return "Safe";
      case 5: return "Very Safe";
      default: return "";
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px] bg-white dark:bg-slate-900 border-2 border-gold/20 shadow-2xl">
        <DialogHeader>
          <DialogTitle className="font-serif text-2xl">How was your date with {reviewedUser?.name || "them"}?</DialogTitle>
          <DialogDescription>
            Your feedback is confidential and helps keep Vera safe for everyone.
          </DialogDescription>
        </DialogHeader>

        {step === 1 && (
          <div className="space-y-6 py-4">
            <div className="space-y-4">
              <Label className="text-base font-semibold">Did they look like their profile?</Label>
              <RadioGroup value={profileAccuracy} onValueChange={setProfileAccuracy}>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="yes" id="r1" data-testid="radio-profile-yes" />
                  <Label htmlFor="r1">Yes, exactly</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="somewhat" id="r2" data-testid="radio-profile-somewhat" />
                  <Label htmlFor="r2">Somewhat</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="no" id="r3" data-testid="radio-profile-no" />
                  <Label htmlFor="r3">No, they were different</Label>
                </div>
              </RadioGroup>
            </div>

            <div className="space-y-4">
              <Label className="text-base font-semibold">How safe did you feel?</Label>
              <div className="flex flex-col items-center gap-2">
                <StarRating value={safetyRating} onChange={setSafetyRating} />
                <p className="text-sm font-medium text-muted-foreground">
                  {getSafetyLabel(safetyRating)}
                </p>
              </div>
            </div>

            <Button onClick={() => setStep(2)} className="w-full bg-primary text-white hover:bg-primary/90" data-testid="button-next">Next</Button>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-6 py-4">
            <div className="space-y-2">
              <Label className="text-base font-semibold">Any comments on their behavior?</Label>
              <Textarea 
                placeholder="They were respectful, polite..." 
                className="h-32"
                value={behaviorComments}
                onChange={(e) => setBehaviorComments(e.target.value)}
                data-testid="textarea-comments"
              />
            </div>
            
            <div className="bg-secondary/50 p-4 rounded-lg text-sm text-muted-foreground flex gap-3">
               <ShieldCheck className="h-5 w-5 text-primary flex-shrink-0" />
               <p>If you report a safety concern, our team will review it immediately. Serious infractions result in immediate suspension.</p>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setStep(1)} data-testid="button-back">Back</Button>
              <Button onClick={handleSubmit} className="bg-gold text-primary font-bold hover:bg-gold/90" data-testid="button-submit-review">Submit Review</Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
