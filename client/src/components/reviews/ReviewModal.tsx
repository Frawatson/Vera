import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Slider } from "@/components/ui/slider";
import { ShieldAlert, ShieldCheck } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useCreateReview, useUser } from "@/lib/api";
import { getCurrentUserId } from "@/lib/current-user";

interface ReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  userId: string;
}

export function ReviewModal({ isOpen, onClose, userId }: ReviewModalProps) {
  const { toast } = useToast();
  const [step, setStep] = useState(1);
  const [safetyRating, setSafetyRating] = useState(5);
  const [profileAccuracy, setProfileAccuracy] = useState("yes");
  const [behaviorComments, setBehaviorComments] = useState("");
  
  const { data: reviewedUser } = useUser(userId);
  const createReview = useCreateReview();
  const currentUserId = getCurrentUserId();

  const handleSubmit = () => {
    createReview.mutate(
      {
        reviewerId: currentUserId,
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
            duration: 3000,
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
            duration: 3000,
          });
        },
      }
    );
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
                  <RadioGroupItem value="yes" id="r1" />
                  <Label htmlFor="r1">Yes, exactly</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="somewhat" id="r2" />
                  <Label htmlFor="r2">Somewhat</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="no" id="r3" />
                  <Label htmlFor="r3">No, they were different</Label>
                </div>
              </RadioGroup>
            </div>

            <div className="space-y-4">
              <Label className="text-base font-semibold">How safe did you feel?</Label>
              <div className="flex items-center gap-4">
                <ShieldAlert className="h-5 w-5 text-destructive" />
                <Slider 
                  defaultValue={[5]} 
                  max={5} 
                  step={1} 
                  className="flex-1" 
                  onValueChange={(vals) => setSafetyRating(vals[0])}
                />
                <ShieldCheck className="h-5 w-5 text-emerald-500" />
              </div>
              <p className="text-center text-sm font-medium text-muted-foreground">
                {safetyRating === 5 ? "Completely Safe" : safetyRating === 1 ? "Unsafe" : "Moderate"}
              </p>
            </div>

            <Button onClick={() => setStep(2)} className="w-full bg-primary text-white hover:bg-primary/90">Next</Button>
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
              />
            </div>
            
            <div className="bg-secondary/50 p-4 rounded-lg text-sm text-muted-foreground flex gap-3">
               <ShieldCheck className="h-5 w-5 text-primary flex-shrink-0" />
               <p>If you report a safety concern, our team will review it immediately. Serious infractions result in immediate suspension.</p>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setStep(1)}>Back</Button>
              <Button onClick={handleSubmit} className="bg-gold text-primary font-bold hover:bg-gold/90">Submit Review</Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
