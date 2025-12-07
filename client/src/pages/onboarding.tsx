import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Shield, User, MapPin, Heart, Camera, ArrowRight, ArrowLeft, Check, X, AlertCircle, Sparkles, Plus, Trash2, Upload, Loader2, Navigation } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAddPhoto } from "@/lib/api";
import { ObjectUploader } from "@/components/ObjectUploader";

const INTEREST_OPTIONS = [
  "Travel", "Fitness", "Cooking", "Reading", "Music", "Art", 
  "Photography", "Hiking", "Movies", "Gaming", "Yoga", "Dancing",
  "Wine Tasting", "Coffee", "Volunteering", "Entrepreneurship",
  "Technology", "Fashion", "Sports", "Meditation"
];

const GENDER_OPTIONS = [
  { value: "male", label: "Man" },
  { value: "female", label: "Woman" },
  { value: "non-binary", label: "Non-binary" },
];

const STEPS = [
  { id: 1, title: "Basic Info", icon: User, description: "Name & age" },
  { id: 2, title: "About You", icon: Heart, description: "Location & bio" },
  { id: 3, title: "Interests", icon: Sparkles, description: "What you love" },
  { id: 4, title: "Photo", icon: Camera, description: "Your best pic" },
];

export default function Onboarding() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { user } = useAuth();
  const [currentStep, setCurrentStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [initialized, setInitialized] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  
  const [formData, setFormData] = useState({
    name: "",
    age: "",
    gender: "",
    location: "",
    bio: "",
    interests: [] as string[],
    image: "",
    photos: [] as string[],
  });
  const [newPhotoUrl, setNewPhotoUrl] = useState("");
  const [isGettingLocation, setIsGettingLocation] = useState(false);
  const addPhoto = useAddPhoto();

  const handleGetLocation = () => {
    if (!navigator.geolocation) {
      toast({
        variant: "destructive",
        title: "Geolocation not supported",
        description: "Your browser doesn't support location services.",
      });
      return;
    }

    setIsGettingLocation(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        try {
          const response = await fetch(
            `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`
          );
          const data = await response.json();
          const city = data.city || data.locality || "";
          const state = data.principalSubdivision || "";
          const locationString = city && state ? `${city}, ${state}` : city || state || `${latitude.toFixed(2)}, ${longitude.toFixed(2)}`;
          updateField("location", locationString);
          toast({
            title: "Location found",
            description: `We found: ${locationString}`,
          });
        } catch (error) {
          updateField("location", `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`);
        }
        setIsGettingLocation(false);
      },
      (error) => {
        setIsGettingLocation(false);
        let message = "Unable to get your location.";
        if (error.code === error.PERMISSION_DENIED) {
          message = "Location permission denied. Please enable it in your browser.";
        }
        toast({
          variant: "destructive",
          title: "Location error",
          description: message,
        });
      },
      { timeout: 10000, enableHighAccuracy: false }
    );
  };

  const handlePhotoUploadComplete = (url: string) => {
    if (formData.photos.length < 6) {
      setFormData(prev => ({
        ...prev,
        photos: [...prev.photos, url]
      }));
      toast({
        title: "Photo uploaded",
        description: "Your photo has been added successfully.",
      });
    }
  };

  const handlePhotoUploadError = (error: string) => {
    toast({
      variant: "destructive",
      title: "Upload failed",
      description: error,
    });
  };

  useEffect(() => {
    if (user && !initialized) {
      setFormData(prev => ({
        ...prev,
        name: user.name || (user.firstName && user.lastName 
          ? `${user.firstName} ${user.lastName}` 
          : user.firstName || prev.name),
        age: user.age?.toString() || prev.age,
        gender: user.gender || prev.gender,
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
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: "" }));
    }
  };

  const toggleInterest = (interest: string) => {
    setFormData(prev => ({
      ...prev,
      interests: prev.interests.includes(interest)
        ? prev.interests.filter(i => i !== interest)
        : [...prev.interests, interest]
    }));
    if (errors.interests) {
      setErrors(prev => ({ ...prev, interests: "" }));
    }
  };

  const addPhotoUrl = () => {
    if (newPhotoUrl.trim() && formData.photos.length < 6) {
      setFormData(prev => ({
        ...prev,
        photos: [...prev.photos, newPhotoUrl.trim()]
      }));
      setNewPhotoUrl("");
    }
  };

  const removePhotoUrl = (index: number) => {
    setFormData(prev => ({
      ...prev,
      photos: prev.photos.filter((_, i) => i !== index)
    }));
  };

  const validateStep = (step: number): boolean => {
    const newErrors: Record<string, string> = {};
    
    switch (step) {
      case 1:
        if (!formData.name.trim()) {
          newErrors.name = "Please enter your name";
        }
        if (!formData.age) {
          newErrors.age = "Please enter your age";
        } else if (parseInt(formData.age) < 18) {
          newErrors.age = "You must be 18 or older";
        } else if (parseInt(formData.age) > 120) {
          newErrors.age = "Please enter a valid age";
        }
        if (!formData.gender) {
          newErrors.gender = "Please select your gender";
        }
        break;
      case 2:
        if (!formData.location.trim()) {
          newErrors.location = "Please enter your location";
        }
        if (!formData.bio.trim()) {
          newErrors.bio = "Please write something about yourself";
        } else if (formData.bio.trim().length < 20) {
          newErrors.bio = `${20 - formData.bio.trim().length} more characters needed`;
        }
        break;
      case 3:
        if (formData.interests.length < 3) {
          newErrors.interests = `Select ${3 - formData.interests.length} more interest${3 - formData.interests.length > 1 ? 's' : ''}`;
        }
        break;
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const canProceed = () => {
    switch (currentStep) {
      case 1:
        return formData.name.trim() && formData.age && parseInt(formData.age) >= 18 && parseInt(formData.age) <= 120 && formData.gender;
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

  const handleNext = () => {
    if (validateStep(currentStep)) {
      setCurrentStep(prev => prev + 1);
    }
  };

  const handleSubmit = async () => {
    if (!user?.id) return;
    
    setIsSubmitting(true);
    try {
      const primaryImage = formData.photos[0] || formData.image || null;
      
      await apiRequest("PATCH", `/api/users/${user.id}`, {
        name: formData.name,
        age: parseInt(formData.age),
        gender: formData.gender,
        location: formData.location,
        bio: formData.bio,
        interests: formData.interests,
        image: primaryImage,
      });
      
      for (let i = 0; i < formData.photos.length; i++) {
        try {
          await apiRequest("POST", `/api/users/${user.id}/photos`, {
            url: formData.photos[i],
            isPrimary: i === 0,
          });
        } catch (photoError) {
          console.error("Failed to add photo:", photoError);
        }
      }
      
      await queryClient.refetchQueries({ queryKey: ["/api/auth/user"] });
      
      toast({
        title: "Welcome to Vera!",
        description: "Your profile is ready. Start discovering verified singles.",
      });
      
      setTimeout(() => {
        setLocation("/discover");
      }, 100);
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

  const progressPercentage = ((currentStep - 1) / (STEPS.length - 1)) * 100;

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return (
          <motion.div
            key="step1"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6"
          >
            <div className="text-center mb-8">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gold/20 mb-4">
                <User className="h-8 w-8 text-gold" />
              </div>
              <h2 className="font-serif text-2xl font-bold text-primary mb-2">Let's get to know you</h2>
              <p className="text-muted-foreground">Tell us your name and age to get started</p>
            </div>
            
            <div className="space-y-4">
              <div>
                <Label htmlFor="name" className="flex items-center justify-between">
                  <span>Display Name</span>
                  {errors.name && (
                    <span className="text-destructive text-xs flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      {errors.name}
                    </span>
                  )}
                </Label>
                <Input
                  id="name"
                  placeholder="How would you like to be called?"
                  value={formData.name}
                  onChange={(e) => updateField("name", e.target.value)}
                  className={`mt-1 ${errors.name ? "border-destructive focus-visible:ring-destructive" : ""}`}
                  data-testid="input-name"
                />
              </div>
              
              <div>
                <Label htmlFor="age" className="flex items-center justify-between">
                  <span>Age</span>
                  {errors.age && (
                    <span className="text-destructive text-xs flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      {errors.age}
                    </span>
                  )}
                </Label>
                <Input
                  id="age"
                  type="number"
                  placeholder="Your age"
                  min={18}
                  max={120}
                  value={formData.age}
                  onChange={(e) => updateField("age", e.target.value)}
                  className={`mt-1 ${errors.age ? "border-destructive focus-visible:ring-destructive" : ""}`}
                  data-testid="input-age"
                />
                <p className="text-xs text-muted-foreground mt-1">You must be 18 or older to use Vera</p>
              </div>
              
              <div>
                <Label className="flex items-center justify-between mb-2">
                  <span>I am a</span>
                  {errors.gender && (
                    <span className="text-destructive text-xs flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      {errors.gender}
                    </span>
                  )}
                </Label>
                <div className="flex gap-2">
                  {GENDER_OPTIONS.map((option) => (
                    <Button
                      key={option.value}
                      type="button"
                      variant={formData.gender === option.value ? "default" : "outline"}
                      className={`flex-1 ${
                        formData.gender === option.value
                          ? "bg-gold text-primary hover:bg-gold/90"
                          : "hover:border-gold hover:text-gold"
                      }`}
                      onClick={() => updateField("gender", option.value)}
                      data-testid={`button-gender-${option.value}`}
                    >
                      {option.label}
                    </Button>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        );
        
      case 2:
        return (
          <motion.div
            key="step2"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6"
          >
            <div className="text-center mb-8">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gold/20 mb-4">
                <Heart className="h-8 w-8 text-gold" />
              </div>
              <h2 className="font-serif text-2xl font-bold text-primary mb-2">Tell us about yourself</h2>
              <p className="text-muted-foreground">Share where you're located and what makes you unique</p>
            </div>
            
            <div className="space-y-4">
              <div>
                <Label htmlFor="location" className="flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <MapPin className="h-4 w-4" />
                    Location
                  </span>
                  {errors.location && (
                    <span className="text-destructive text-xs flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      {errors.location}
                    </span>
                  )}
                </Label>
                <div className="flex gap-2 mt-1">
                  <Input
                    id="location"
                    placeholder="City, State"
                    value={formData.location}
                    onChange={(e) => updateField("location", e.target.value)}
                    className={`flex-1 ${errors.location ? "border-destructive focus-visible:ring-destructive" : ""}`}
                    data-testid="input-location"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleGetLocation}
                    disabled={isGettingLocation}
                    className="shrink-0"
                    data-testid="button-use-location"
                  >
                    {isGettingLocation ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Navigation className="h-4 w-4" />
                    )}
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Type your location or click the button to use your current location
                </p>
              </div>
              
              <div>
                <Label htmlFor="bio" className="flex items-center justify-between">
                  <span>Bio</span>
                  {errors.bio && (
                    <span className="text-destructive text-xs flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      {errors.bio}
                    </span>
                  )}
                </Label>
                <Textarea
                  id="bio"
                  placeholder="Share a bit about yourself, what you're looking for, and what makes you unique..."
                  value={formData.bio}
                  onChange={(e) => updateField("bio", e.target.value)}
                  className={`mt-1 min-h-[120px] ${errors.bio ? "border-destructive focus-visible:ring-destructive" : ""}`}
                  data-testid="input-bio"
                />
                <div className="flex justify-between items-center mt-1">
                  <p className={`text-xs ${formData.bio.length >= 20 ? "text-green-600" : "text-muted-foreground"}`}>
                    {formData.bio.length >= 20 ? (
                      <span className="flex items-center gap-1">
                        <Check className="h-3 w-3" />
                        Minimum reached
                      </span>
                    ) : (
                      `${formData.bio.length}/20 characters minimum`
                    )}
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        );
        
      case 3:
        return (
          <motion.div
            key="step3"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6"
          >
            <div className="text-center mb-8">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gold/20 mb-4">
                <Sparkles className="h-8 w-8 text-gold" />
              </div>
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
            
            <p className={`text-center text-sm ${formData.interests.length >= 3 ? "text-green-600" : errors.interests ? "text-destructive" : "text-muted-foreground"}`}>
              {formData.interests.length >= 3 ? (
                <span className="flex items-center justify-center gap-1">
                  <Check className="h-4 w-4" />
                  Great choices! {formData.interests.length} interests selected
                </span>
              ) : (
                `${formData.interests.length} of 3 minimum selected`
              )}
            </p>
          </motion.div>
        );
        
      case 4:
        return (
          <motion.div
            key="step4"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6"
          >
            <div className="text-center mb-8">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gold/20 mb-4">
                <Camera className="h-8 w-8 text-gold" />
              </div>
              <h2 className="font-serif text-2xl font-bold text-primary mb-2">Add your photos</h2>
              <p className="text-muted-foreground">Add up to 6 photos. The first one will be your main profile picture.</p>
            </div>
            
            <div className="space-y-4">
              {formData.photos.length > 0 && (
                <div className="grid grid-cols-3 gap-3">
                  {formData.photos.map((photoUrl, index) => (
                    <motion.div
                      key={index}
                      initial={{ scale: 0.8, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className={`relative aspect-square rounded-lg overflow-hidden ${
                        index === 0 ? "border-2 border-gold" : "border border-border"
                      }`}
                    >
                      <img 
                        src={photoUrl} 
                        alt={`Photo ${index + 1}`}
                        className="w-full h-full object-cover"
                      />
                      {index === 0 && (
                        <div className="absolute top-1 left-1 bg-gold text-primary text-[10px] px-1.5 py-0.5 rounded-full">
                          Main
                        </div>
                      )}
                      <button
                        onClick={() => removePhotoUrl(index)}
                        className="absolute top-1 right-1 bg-destructive text-white rounded-full p-1 shadow-md hover:bg-destructive/90 transition-colors"
                        data-testid={`button-remove-photo-${index}`}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </motion.div>
                  ))}
                </div>
              )}
              
              {formData.photos.length === 0 && (
                <div className="flex justify-center">
                  <div className="w-32 h-32 rounded-lg bg-muted flex flex-col items-center justify-center border-2 border-dashed border-muted-foreground/30">
                    <Camera className="h-8 w-8 text-muted-foreground mb-2" />
                    <span className="text-xs text-muted-foreground">No photos yet</span>
                  </div>
                </div>
              )}
              
              {formData.photos.length < 6 && (
                <div className="space-y-3">
                  <ObjectUploader
                    onUploadComplete={handlePhotoUploadComplete}
                    onError={handlePhotoUploadError}
                    buttonClassName="w-full bg-gold text-primary hover:bg-gold/90"
                    disabled={formData.photos.length >= 6}
                  >
                    <Upload className="h-4 w-4 mr-2" />
                    Upload Photo
                  </ObjectUploader>
                </div>
              )}
              
              <p className="text-xs text-muted-foreground text-center">
                {formData.photos.length > 0 ? (
                  <span className="flex items-center justify-center gap-1 text-green-600">
                    <Check className="h-3 w-3" />
                    {formData.photos.length} photo{formData.photos.length !== 1 ? "s" : ""} added
                  </span>
                ) : (
                  "You can skip this step and add photos later in Settings"
                )}
              </p>
            </div>
          </motion.div>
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
          <div className="mb-8">
            <div className="flex justify-between text-sm mb-2">
              <span className="text-muted-foreground">Step {currentStep} of {STEPS.length}</span>
              <span className="font-medium text-primary">{Math.round(progressPercentage)}% complete</span>
            </div>
            <Progress value={progressPercentage} className="h-2" />
          </div>
          
          <div className="flex justify-center mb-8">
            {STEPS.map((step, index) => (
              <div key={step.id} className="flex items-center">
                <div className="flex flex-col items-center">
                  <motion.div
                    className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                      currentStep >= step.id
                        ? "bg-gold text-primary"
                        : "bg-muted text-muted-foreground"
                    }`}
                    whileHover={{ scale: 1.05 }}
                  >
                    {currentStep > step.id ? (
                      <Check className="h-5 w-5" />
                    ) : (
                      <step.icon className="h-5 w-5" />
                    )}
                  </motion.div>
                  <span className={`text-xs mt-1 hidden sm:block ${currentStep >= step.id ? "text-primary font-medium" : "text-muted-foreground"}`}>
                    {step.title}
                  </span>
                </div>
                {index < STEPS.length - 1 && (
                  <div
                    className={`w-8 sm:w-12 h-1 mx-1 transition-all ${
                      currentStep > step.id ? "bg-gold" : "bg-muted"
                    }`}
                  />
                )}
              </div>
            ))}
          </div>

          <div className="bg-white rounded-2xl shadow-xl p-6 sm:p-8 border border-border">
            <AnimatePresence mode="wait">
              {renderStep()}
            </AnimatePresence>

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
                  onClick={handleNext}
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
                  {isSubmitting ? (
                    <>
                      <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                        className="mr-2"
                      >
                        <Sparkles className="h-4 w-4" />
                      </motion.div>
                      Creating Profile...
                    </>
                  ) : (
                    <>
                      Complete Profile
                      <Check className="h-4 w-4 ml-2" />
                    </>
                  )}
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
