import { useState, useEffect, useRef, useCallback } from "react";
import { useLocation } from "wouter";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { 
  User, Settings, Shield, LogOut, Trash2, Camera, Upload,
  Check, MapPin, Heart, Bell, Eye, Lock, AlertTriangle, Plus, Star, X
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Navbar } from "@/components/layout/Navbar";
import { useUserPhotos, useAddPhoto, useDeletePhoto, useSetPrimaryPhoto } from "@/lib/api";
import { ObjectUploader } from "@/components/ObjectUploader";
import { 
  isPushSupported, 
  checkPushSubscription, 
  subscribeToPush, 
  unsubscribeFromPush,
  requestNotificationPermission 
} from "@/lib/push-notifications";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

const INTEREST_OPTIONS = [
  "Travel", "Fitness", "Cooking", "Reading", "Music", "Art", 
  "Photography", "Hiking", "Movies", "Gaming", "Yoga", "Dancing",
  "Wine Tasting", "Coffee", "Volunteering", "Entrepreneurship",
  "Technology", "Fashion", "Sports", "Meditation"
];

export default function SettingsPage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { user, isLoading } = useAuth();
  const [isSaving, setIsSaving] = useState(false);
  const [activeTab, setActiveTab] = useState("profile");
  const [isUploading, setIsUploading] = useState(false);
  
  const { data: photos = [], isLoading: photosLoading } = useUserPhotos(user?.id);
  const addPhoto = useAddPhoto();
  const deletePhoto = useDeletePhoto();
  const setPrimaryPhoto = useSetPrimaryPhoto();
  
  const [formData, setFormData] = useState({
    name: "",
    age: "",
    gender: "",
    genderPreference: "",
    location: "",
    bio: "",
    interests: [] as string[],
    image: "",
  });

  const [preferences, setPreferences] = useState({
    showOnlineStatus: true,
    emailNotifications: true,
    pushNotifications: false,
    profileVisibility: "everyone",
  });

  const [pushSupported, setPushSupported] = useState(false);
  const [pushLoading, setPushLoading] = useState(false);
  const [pushBlocked, setPushBlocked] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);

  const formInitializedRef = useRef(false);

  // Check push notification support and subscription status
  useEffect(() => {
    const checkPush = async () => {
      // Detect iOS
      const iOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || 
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      setIsIOS(iOS);
      
      // Check if running as installed PWA
      const standalone = window.matchMedia('(display-mode: standalone)').matches ||
        (window.navigator as any).standalone === true;
      setIsStandalone(standalone);
      
      if (isPushSupported()) {
        setPushSupported(true);
        // Check if permission is blocked
        if ('Notification' in window && Notification.permission === 'denied') {
          setPushBlocked(true);
        }
        const isSubscribed = await checkPushSubscription();
        setPreferences(prev => ({ ...prev, pushNotifications: isSubscribed }));
      }
    };
    checkPush();
  }, []);

  const handlePushToggle = async (enabled: boolean) => {
    console.log('Push toggle clicked, enabled:', enabled, 'pushSupported:', pushSupported);
    if (!pushSupported) {
      console.log('Push not supported, returning');
      return;
    }
    
    setPushLoading(true);
    try {
      if (enabled) {
        console.log('Requesting notification permission...');
        const permission = await requestNotificationPermission();
        console.log('Permission result:', permission);
        if (permission !== 'granted') {
          toast({ 
            variant: "destructive", 
            title: "Permission Denied", 
            description: "Please enable notifications in your browser settings." 
          });
          setPushLoading(false);
          return;
        }
        
        console.log('Subscribing to push...');
        const subscription = await subscribeToPush();
        console.log('Subscription result:', subscription);
        if (subscription) {
          setPreferences(prev => ({ ...prev, pushNotifications: true }));
          toast({ title: "Push Notifications Enabled", description: "You'll receive instant alerts." });
        } else {
          toast({ variant: "destructive", title: "Error", description: "Failed to enable push notifications." });
        }
      } else {
        console.log('Unsubscribing from push...');
        await unsubscribeFromPush();
        setPreferences(prev => ({ ...prev, pushNotifications: false }));
        toast({ title: "Push Notifications Disabled", description: "You won't receive push alerts." });
      }
    } catch (error) {
      console.error('Push toggle error:', error);
      toast({ variant: "destructive", title: "Error", description: "Failed to update push notifications." });
    }
    setPushLoading(false);
  };

  useEffect(() => {
    if (user && !formInitializedRef.current) {
      formInitializedRef.current = true;
      const primaryPhoto = photos.find(p => p.isPrimary);
      setFormData({
        name: user.name || "",
        age: user.age?.toString() || "",
        gender: user.gender || "",
        genderPreference: user.genderPreference || "",
        location: user.location || "",
        bio: user.bio || "",
        interests: user.interests || [],
        image: primaryPhoto?.url || user.image || user.profileImageUrl || "",
      });
    }
  }, [user, photos]);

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

  const handleSaveProfile = async () => {
    if (!user?.id) return;
    
    if (!formData.name.trim()) {
      toast({ variant: "destructive", title: "Error", description: "Name is required" });
      return;
    }
    if (!formData.age || parseInt(formData.age) < 18) {
      toast({ variant: "destructive", title: "Error", description: "You must be 18 or older" });
      return;
    }
    if (!formData.location.trim()) {
      toast({ variant: "destructive", title: "Error", description: "Location is required" });
      return;
    }
    if (formData.bio.trim().length < 20) {
      toast({ variant: "destructive", title: "Error", description: "Bio must be at least 20 characters" });
      return;
    }
    if (formData.interests.length < 3) {
      toast({ variant: "destructive", title: "Error", description: "Please select at least 3 interests" });
      return;
    }
    
    setIsSaving(true);
    try {
      await apiRequest("PATCH", `/api/users/${user.id}`, {
        name: formData.name,
        age: parseInt(formData.age),
        gender: formData.gender || null,
        genderPreference: formData.genderPreference || null,
        location: formData.location,
        bio: formData.bio,
        interests: formData.interests,
        image: formData.image || null,
      });
      
      await queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      
      toast({
        title: "Profile Updated",
        description: "Your changes have been saved successfully.",
      });
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to update profile. Please try again.",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch("/api/logout", { method: "POST", credentials: "include" });
      queryClient.clear();
      setLocation("/");
      window.location.reload();
    } catch (error) {
      window.location.href = "/";
    }
  };

  const handleDeleteAccount = async () => {
    toast({
      title: "Account Deletion Requested",
      description: "Please contact support@vera.app to complete your account deletion request.",
    });
  };

  const handlePhotoUpload = useCallback(async (file: File) => {
    if (!user?.id) return;
    
    const formData = new FormData();
    formData.append("file", file);
    
    const response = await fetch("/api/photos/upload", {
      method: "POST",
      body: formData,
      credentials: "include",
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || "Upload failed");
    }
    
    await queryClient.invalidateQueries({ queryKey: [`/api/users/${user.id}/photos`] });
    toast({ title: "Photo Uploaded", description: "Your photo has been added successfully." });
  }, [user?.id, toast]);

  const handleDeletePhoto = (photoId: string) => {
    if (!user?.id) return;
    
    deletePhoto.mutate(
      { userId: user.id, photoId },
      {
        onSuccess: () => {
          toast({ title: "Photo Deleted", description: "Your photo has been removed." });
        },
        onError: () => {
          toast({ variant: "destructive", title: "Error", description: "Failed to delete photo." });
        },
      }
    );
  };

  const handleSetPrimary = (photoId: string) => {
    if (!user?.id) return;
    
    const photo = photos.find(p => p.id === photoId);
    
    setPrimaryPhoto.mutate(
      { userId: user.id, photoId },
      {
        onSuccess: () => {
          if (photo) {
            setFormData(prev => ({ ...prev, image: photo.url }));
          }
          toast({ title: "Primary Photo Updated", description: "Your profile photo has been updated." });
        },
        onError: () => {
          toast({ variant: "destructive", title: "Error", description: "Failed to set primary photo." });
        },
      }
    );
  };

  useEffect(() => {
    if (!isLoading && !user) {
      setLocation("/login");
    }
  }, [isLoading, user, setLocation]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="flex items-center justify-center py-20">
          <div className="animate-pulse text-muted-foreground">Loading...</div>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="flex items-center justify-center py-20">
          <div className="animate-pulse text-muted-foreground">Redirecting...</div>
        </div>
      </div>
    );
  }

  const getInitials = () => {
    if (user?.name) {
      return user.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    }
    if (user?.firstName) {
      return (user.firstName[0] + (user.lastName?.[0] || '')).toUpperCase();
    }
    return 'U';
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      
      <main className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="flex items-center gap-4 mb-8">
          <div className="p-3 bg-primary/10 rounded-full">
            <Settings className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1 className="font-serif text-3xl font-bold text-primary">Settings</h1>
            <p className="text-muted-foreground">Manage your profile, preferences, and account</p>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="profile" className="flex items-center gap-2" data-testid="tab-profile">
              <User className="h-4 w-4" />
              Profile
            </TabsTrigger>
            <TabsTrigger value="preferences" className="flex items-center gap-2" data-testid="tab-preferences">
              <Bell className="h-4 w-4" />
              Preferences
            </TabsTrigger>
            <TabsTrigger value="account" className="flex items-center gap-2" data-testid="tab-account">
              <Shield className="h-4 w-4" />
              Account
            </TabsTrigger>
          </TabsList>

          <TabsContent value="profile" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Camera className="h-5 w-5" />
                  Profile Photos
                </CardTitle>
                <CardDescription>Manage your profile photos. The primary photo appears on your profile card.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {photosLoading ? (
                  <div className="text-center py-4 text-muted-foreground">Loading photos...</div>
                ) : (
                  <>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                      {photos.map((photo) => (
                        <div 
                          key={photo.id} 
                          className={`relative aspect-square rounded-lg overflow-hidden border-2 ${
                            photo.isPrimary ? "border-gold" : "border-border"
                          }`}
                          data-testid={`photo-${photo.id}`}
                        >
                          <img 
                            src={photo.url} 
                            alt="Profile photo" 
                            className="w-full h-full object-cover"
                          />
                          {photo.isPrimary && (
                            <div className="absolute top-2 left-2 bg-gold text-primary text-xs px-2 py-1 rounded-full flex items-center gap-1">
                              <Star className="h-3 w-3" />
                              Primary
                            </div>
                          )}
                          <div className="absolute bottom-2 right-2 flex gap-1">
                            {!photo.isPrimary && (
                              <Button
                                size="icon"
                                variant="secondary"
                                className="h-8 w-8"
                                onClick={() => handleSetPrimary(photo.id)}
                                disabled={setPrimaryPhoto.isPending}
                                data-testid={`button-set-primary-${photo.id}`}
                              >
                                <Star className="h-4 w-4" />
                              </Button>
                            )}
                            <Button
                              size="icon"
                              variant="destructive"
                              className="h-8 w-8"
                              onClick={() => handleDeletePhoto(photo.id)}
                              disabled={deletePhoto.isPending}
                              data-testid={`button-delete-photo-${photo.id}`}
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      ))}
                      
                      {photos.length === 0 && (
                        <div className="col-span-full text-center py-8 text-muted-foreground">
                          <Camera className="h-12 w-12 mx-auto mb-2 opacity-50" />
                          <p>No photos yet. Add your first photo below.</p>
                        </div>
                      )}
                    </div>
                    
                    <div className="flex gap-2">
                      <ObjectUploader
                        maxFileSize={5 * 1024 * 1024}
                        allowedFileTypes={["image/*"]}
                        onUpload={handlePhotoUpload}
                        buttonClassName="bg-gold text-primary hover:bg-gold/90"
                      >
                        <Upload className="h-4 w-4 mr-2" />
                        Upload Photo
                      </ObjectUploader>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      You can add up to 6 photos. Click the star icon to set a photo as your primary profile picture.
                    </p>
                  </>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="h-5 w-5" />
                  Basic Information
                </CardTitle>
                <CardDescription>Your public profile details</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="name">Display Name</Label>
                    <Input
                      id="name"
                      placeholder="Your name"
                      value={formData.name}
                      onChange={(e) => updateField("name", e.target.value)}
                      className="mt-1"
                      data-testid="input-settings-name"
                    />
                  </div>
                  <div>
                    <Label htmlFor="age">Age</Label>
                    <Input
                      id="age"
                      type="number"
                      min={18}
                      max={120}
                      placeholder="Your age"
                      value={formData.age}
                      onChange={(e) => updateField("age", e.target.value)}
                      className="mt-1"
                      data-testid="input-settings-age"
                    />
                  </div>
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="gender">I am</Label>
                    <Select value={formData.gender || undefined} onValueChange={(value) => updateField("gender", value)}>
                      <SelectTrigger className="mt-1" data-testid="select-gender">
                        <SelectValue placeholder="Select your gender" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="male">Male</SelectItem>
                        <SelectItem value="female">Female</SelectItem>
                        <SelectItem value="non-binary">Non-binary</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="genderPreference">Looking for</Label>
                    <Select value={formData.genderPreference || undefined} onValueChange={(value) => updateField("genderPreference", value)}>
                      <SelectTrigger className="mt-1" data-testid="select-gender-preference">
                        <SelectValue placeholder="Select preference" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="men">Men</SelectItem>
                        <SelectItem value="women">Women</SelectItem>
                        <SelectItem value="everyone">Everyone</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                
                <div>
                  <Label htmlFor="location" className="flex items-center gap-2">
                    <MapPin className="h-4 w-4" />
                    Location
                  </Label>
                  <Input
                    id="location"
                    placeholder="City, State"
                    value={formData.location}
                    onChange={(e) => updateField("location", e.target.value)}
                    className="mt-1"
                    data-testid="input-settings-location"
                  />
                </div>
                
                <div>
                  <Label htmlFor="bio">Bio</Label>
                  <Textarea
                    id="bio"
                    placeholder="Tell others about yourself..."
                    value={formData.bio}
                    onChange={(e) => updateField("bio", e.target.value)}
                    className="mt-1 min-h-[100px]"
                    data-testid="input-settings-bio"
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    {formData.bio.length}/20 characters minimum
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Heart className="h-5 w-5" />
                  Interests
                </CardTitle>
                <CardDescription>Select at least 3 interests to help find better matches</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {INTEREST_OPTIONS.map((interest) => (
                    <Badge
                      key={interest}
                      variant={formData.interests.includes(interest) ? "default" : "outline"}
                      className={`cursor-pointer py-2 px-3 transition-all ${
                        formData.interests.includes(interest)
                          ? "bg-gold text-primary hover:bg-gold/90"
                          : "hover:border-gold hover:text-gold"
                      }`}
                      onClick={() => toggleInterest(interest)}
                      data-testid={`settings-interest-${interest.toLowerCase().replace(/\s+/g, '-')}`}
                    >
                      {formData.interests.includes(interest) && <Check className="h-3 w-3 mr-1" />}
                      {interest}
                    </Badge>
                  ))}
                </div>
                <p className="text-sm text-muted-foreground mt-3">
                  {formData.interests.length} of 3 minimum selected
                </p>
              </CardContent>
            </Card>

            <div className="flex justify-end">
              <Button 
                onClick={handleSaveProfile} 
                disabled={isSaving}
                className="bg-primary hover:bg-primary/90"
                data-testid="button-save-profile"
              >
                {isSaving ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </TabsContent>

          <TabsContent value="preferences" className="space-y-6">
            {isIOS && !isStandalone && (
              <div className="bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-lg p-4" data-testid="ios-pwa-banner">
                <div className="flex items-start gap-3">
                  <Bell className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="font-medium text-blue-700 dark:text-blue-400">Enable Push Notifications on iPhone</p>
                    <p className="text-sm text-blue-600 dark:text-blue-500 mt-1">
                      To receive instant alerts on iOS, tap the Share button at the bottom of Safari, then select "Add to Home Screen". After that, open Vera from your home screen to enable push notifications.
                    </p>
                  </div>
                </div>
              </div>
            )}
            
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Bell className="h-5 w-5" />
                  Notifications
                </CardTitle>
                <CardDescription>Control how you receive updates</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Email Notifications</Label>
                    <p className="text-sm text-muted-foreground">
                      Receive updates about matches and messages via email
                    </p>
                  </div>
                  <Switch
                    checked={preferences.emailNotifications}
                    onCheckedChange={(checked) => 
                      setPreferences(prev => ({ ...prev, emailNotifications: checked }))
                    }
                    data-testid="switch-email-notifications"
                  />
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Push Notifications</Label>
                    <p className="text-sm text-muted-foreground">
                      {!pushSupported 
                        ? (isIOS && !isStandalone
                          ? "Add this app to your home screen first (see above)"
                          : "Push notifications are not supported in this browser")
                        : pushBlocked
                        ? "Notifications are blocked. Please enable them in your browser settings."
                        : "Get instant alerts for new matches and messages"}
                    </p>
                  </div>
                  <Switch
                    checked={preferences.pushNotifications}
                    onCheckedChange={handlePushToggle}
                    disabled={!pushSupported || pushLoading || pushBlocked}
                    data-testid="switch-push-notifications"
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Eye className="h-5 w-5" />
                  Privacy
                </CardTitle>
                <CardDescription>Control your visibility and privacy settings</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Show Online Status</Label>
                    <p className="text-sm text-muted-foreground">
                      Let others see when you're active
                    </p>
                  </div>
                  <Switch
                    checked={preferences.showOnlineStatus}
                    onCheckedChange={(checked) => 
                      setPreferences(prev => ({ ...prev, showOnlineStatus: checked }))
                    }
                    data-testid="switch-online-status"
                  />
                </div>
              </CardContent>
            </Card>

            <div className="flex justify-end">
              <Button 
                className="bg-primary hover:bg-primary/90"
                onClick={() => toast({ title: "Preferences Saved", description: "Your preferences have been updated." })}
                data-testid="button-save-preferences"
              >
                Save Preferences
              </Button>
            </div>
          </TabsContent>

          <TabsContent value="account" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Lock className="h-5 w-5" />
                  Account Security
                </CardTitle>
                <CardDescription>Manage your account and security settings</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-muted/50 rounded-lg">
                  <div>
                    <p className="font-medium">Email</p>
                    <p className="text-sm text-muted-foreground">{user?.email || "Not set"}</p>
                  </div>
                  <Badge variant="outline">Verified via Replit</Badge>
                </div>
                
                {user?.verified && (
                  <div className="flex items-center justify-between p-4 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
                    <div className="flex items-center gap-3">
                      <Shield className="h-5 w-5 text-green-600" />
                      <div>
                        <p className="font-medium text-green-700 dark:text-green-400">Identity Verified</p>
                        <p className="text-sm text-green-600 dark:text-green-500">Your profile has been verified</p>
                      </div>
                    </div>
                    <Badge className="bg-green-600">Verified</Badge>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <LogOut className="h-5 w-5" />
                  Session
                </CardTitle>
                <CardDescription>Manage your current session</CardDescription>
              </CardHeader>
              <CardContent>
                <Button 
                  variant="outline" 
                  onClick={handleLogout}
                  className="w-full sm:w-auto"
                  data-testid="button-logout"
                >
                  <LogOut className="h-4 w-4 mr-2" />
                  Sign Out
                </Button>
              </CardContent>
            </Card>

            <Card className="border-destructive/50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-destructive">
                  <AlertTriangle className="h-5 w-5" />
                  Danger Zone
                </CardTitle>
                <CardDescription>Irreversible actions for your account</CardDescription>
              </CardHeader>
              <CardContent>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button 
                      variant="destructive"
                      className="w-full sm:w-auto"
                      data-testid="button-delete-account"
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      Delete Account
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                      <AlertDialogDescription>
                        This action cannot be undone. This will permanently delete your
                        account and remove your data from our servers.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel data-testid="button-cancel-delete">Cancel</AlertDialogCancel>
                      <AlertDialogAction 
                        onClick={handleDeleteAccount}
                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        data-testid="button-confirm-delete"
                      >
                        Delete Account
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
                <p className="text-xs text-muted-foreground mt-2">
                  Once you delete your account, there is no going back.
                </p>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
