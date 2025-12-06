import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Shield, User, MapPin, Heart, Camera, ArrowRight, ArrowLeft, Check, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { apiRequest, queryClient } from "@/lib/queryClient";

const INTEREST_OPTIONS = [
  "Travel", "Fitness", "Cooking", "Reading", "Music", "Art", 
  "Photography", "Hiking", "Movies", "Gaming", "Yoga", "Dancing",
  "Wine Tasting", "Coffee", "Volunteering", "Entrepreneurship",
  "Technology", "Fashion", "Sports", "Meditation"
];

const STEPS = [
  { id: 1, title: "Basic Info", icon: User },
  { id: 2, title: "About You", icon: Heart },
  { id: 3, title: "Interests", icon: MapPin },
  { id: 4, title: "Photo", icon: Camera },
];

export default function Onboarding() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { user } = useAuth();
  const [currentStep, setCurrentStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [initialized, setInitialized] = useState(false);
  
  const [formData, setFormData] = useState({
    name: "",
    age: "",
    location: "",
    bio: "",
    interests: [] as string[],
    image: "",
  });

  useEffect(() => {
    if (user && !initialized) {
      setFormData(prev => ({
        ...prev,
        name: user.name || (user.firstName && user.lastName 
          ? `${user.firstName} ${user.lastName}` 
          : user.firstName || prev.name),
        age: user.age?.toString() || prev.age,
        location: user.location || prev.location,
        bio: user.bio || prev.bio,
        interests: user.interests?.length ? user.interests : prev.interests,
        image: user.image || user.profileImageUrl || prev.image,
      }));
      setInitialized(true);
    }
  }, [user, initialized]);

  const updateField = (field: string, value: string | string[]) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const toggleInterest = (interest: string) => {
    setFormData(prev => ({
      ...prev,
      interests: prev.interests.includes(interest)
        ? prev.interests.filter(i => i !== interest)
        : [...prev.interests, interest]
    }));
  };

  const canProceed = () => {
    switch (currentStep) {
      case 1:
        return formData.name.trim() && formData.age && parseInt(formData.age) >= 18;
      case 2:
        return formData.location.trim() && formData.bio.trim().length >= 20;
      case 3:
        return formData.interests.length >= 3;
      case 4:
        return true;
      default:
        return false;
    }
  };

  const handleSubmit = async () => {
    if (!user?.id) return;
    
    setIsSubmitting(true);
    try {
      await apiRequest("PATCH", `/api/users/${user.id}`, {
        name: formData.name,
        age: parseInt(formData.age),
        location: formData.location,
        bio: formData.bio,
        interests: formData.interests,
        image: formData.image || null,
      });
      
      await queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      
      toast({
        title: "Profile Created!",
        description: "Welcome to Vera. Start discovering verified singles.",
      });
      
      setLocation("/discover");
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to create profile. Please try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className="space-y-6">
            <div className="text-center mb-8">
              <h2 className="font-serif text-2xl font-bold text-primary mb-2">Let's get to know you</h2>
              <p className="text-muted-foreground">Tell us your name and age to get started</p>
            </div>
            
            <div className="space-y-4">
              <div>
                <Label htmlFor="name">Display Name</Label>
                <Input
                  id="name"
                  placeholder="How would you like to be called?"
                  value={formData.name}
                  onChange={(e) => updateField("name", e.target.value)}
                  className="mt-1"
                  data-testid="input-name"
                />
              </div>
              
              <div>
                <Label htmlFor="age">Age</Label>
                <Input
                  id="age"
                  type="number"
                  placeholder="Your age"
                  min={18}
                  max={120}
                  value={formData.age}
                  onChange={(e) => updateField("age", e.target.value)}
                  className="mt-1"
                  data-testid="input-age"
                />
                <p className="text-xs text-muted-foreground mt-1">You must be 18 or older to use Vera</p>
              </div>
            </div>
          </div>
        );
        
      case 2:
        return (
          <div className="space-y-6">
            <div className="text-center mb-8">
              <h2 className="font-serif text-2xl font-bold text-primary mb-2">Tell us about yourself</h2>
              <p className="text-muted-foreground">Share where you're located and what makes you unique</p>
            </div>
            
            <div className="space-y-4">
              <div>
                <Label htmlFor="location">Location</Label>
                <Input
                  id="location"
                  placeholder="City, State"
                  value={formData.location}
                  onChange={(e) => updateField("location", e.target.value)}
                  className="mt-1"
                  data-testid="input-location"
                />
              </div>
              
              <div>
                <Label htmlFor="bio">Bio</Label>
                <Textarea
                  id="bio"
                  placeholder="Share a bit about yourself, what you're looking for, and what makes you unique..."
                  value={formData.bio}
                  onChange={(e) => updateField("bio", e.target.value)}
                  className="mt-1 min-h-[120px]"
                  data-testid="input-bio"
                />
                <p className="text-xs text-muted-foreground mt-1">
                  {formData.bio.length}/20 characters minimum
                </p>
              </div>
            </div>
          </div>
        );
        
      case 3:
        return (
          <div className="space-y-6">
            <div className="text-center mb-8">
              <h2 className="font-serif text-2xl font-bold text-primary mb-2">What are your interests?</h2>
              <p className="text-muted-foreground">Select at least 3 interests to help us find your matches</p>
            </div>
            
            <div className="flex flex-wrap gap-2 justify-center">
              {INTEREST_OPTIONS.map((interest) => (
                <Badge
                  key={interest}
                  variant={formData.interests.includes(interest) ? "default" : "outline"}
                  className={`cursor-pointer py-2 px-4 text-sm transition-all ${
                    formData.interests.includes(interest)
                      ? "bg-gold text-primary hover:bg-gold/90"
                      : "hover:border-gold hover:text-gold"
                  }`}
                  onClick={() => toggleInterest(interest)}
                  data-testid={`interest-${interest.toLowerCase().replace(/\s+/g, '-')}`}
                >
                  {formData.interests.includes(interest) && <Check className="h-3 w-3 mr-1" />}
                  {interest}
                </Badge>
              ))}
            </div>
            
            <p className="text-center text-sm text-muted-foreground">
              {formData.interests.length} of 3 minimum selected
            </p>
          </div>
        );
        
      case 4:
        return (
          <div className="space-y-6">
            <div className="text-center mb-8">
              <h2 className="font-serif text-2xl font-bold text-primary mb-2">Add a profile photo</h2>
              <p className="text-muted-foreground">A photo helps others recognize you</p>
            </div>
            
            <div className="flex flex-col items-center gap-6">
              <div className="relative">
                {formData.image ? (
                  <div className="relative">
                    <img 
                      src={formData.image} 
                      alt="Profile preview" 
                      className="w-40 h-40 rounded-full object-cover border-4 border-gold"
                    />
                    <button
                      onClick={() => updateField("image", "")}
                      className="absolute -top-2 -right-2 bg-destructive text-white rounded-full p-1"
                      data-testid="button-remove-photo"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <div className="w-40 h-40 rounded-full bg-muted flex items-center justify-center border-4 border-dashed border-muted-foreground/30">
                    <Camera className="h-12 w-12 text-muted-foreground" />
                  </div>
                )}
              </div>
              
              <div className="w-full max-w-xs">
                <Label htmlFor="imageUrl">Photo URL</Label>
                <Input
                  id="imageUrl"
                  placeholder="Paste an image URL"
                  value={formData.image}
                  onChange={(e) => updateField("image", e.target.value)}
                  className="mt-1"
                  data-testid="input-image-url"
                />
                <p className="text-xs text-muted-foreground mt-1 text-center">
                  You can skip this step and add a photo later
                </p>
              </div>
            </div>
          </div>
        );
        
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-background to-secondary/20">
      <header className="py-6 px-4">
        <div className="container mx-auto flex items-center justify-center">
          <div className="flex items-center gap-2 font-serif text-2xl font-bold text-primary">
            <Shield className="h-6 w-6 text-gold" />
            Vera
          </div>
        </div>
      </header>

      <main className="flex-grow flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-lg">
          <div className="flex justify-center mb-8">
            {STEPS.map((step, index) => (
              <div key={step.id} className="flex items-center">
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                    currentStep >= step.id
                      ? "bg-gold text-primary"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {currentStep > step.id ? (
                    <Check className="h-5 w-5" />
                  ) : (
                    <step.icon className="h-5 w-5" />
                  )}
                </div>
                {index < STEPS.length - 1 && (
                  <div
                    className={`w-12 h-1 mx-1 transition-all ${
                      currentStep > step.id ? "bg-gold" : "bg-muted"
                    }`}
                  />
                )}
              </div>
            ))}
          </div>

          <div className="bg-white rounded-2xl shadow-xl p-8 border border-border">
            {renderStep()}

            <div className="flex justify-between mt-8 pt-6 border-t">
              <Button
                variant="ghost"
                onClick={() => setCurrentStep(prev => prev - 1)}
                disabled={currentStep === 1}
                data-testid="button-back"
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back
              </Button>

              {currentStep < 4 ? (
                <Button
                  onClick={() => setCurrentStep(prev => prev + 1)}
                  disabled={!canProceed()}
                  className="bg-gold text-primary hover:bg-gold/90"
                  data-testid="button-next"
                >
                  Next
                  <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
              ) : (
                <Button
                  onClick={handleSubmit}
                  disabled={isSubmitting}
                  className="bg-primary text-white hover:bg-primary/90"
                  data-testid="button-complete"
                >
                  {isSubmitting ? "Creating Profile..." : "Complete Profile"}
                  <Check className="h-4 w-4 ml-2" />
                </Button>
              )}
            </div>
          </div>

          <p className="text-center text-xs text-muted-foreground mt-6">
            Your information is protected by our strict privacy policy.
            <br />
            We never share your data without your consent.
          </p>
        </div>
      </main>
    </div>
  );
}
