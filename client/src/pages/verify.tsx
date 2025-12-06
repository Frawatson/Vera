import { useState, useRef, useEffect, useCallback } from "react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckCircle, Upload, Camera, Shield, Loader2, X, Image, Video, VideoOff, LogIn } from "lucide-react";
import { motion } from "framer-motion";
import { useToast } from "@/hooks/use-toast";
import { useLocation, Link } from "wouter";
import { useAuth } from "@/hooks/useAuth";

interface VerificationData {
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  ssnLast4: string;
  idFrontUrl: string | null;
  idBackUrl: string | null;
  selfieUrl: string | null;
  signature: string;
}

export default function Verify() {
  const [step, setStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [uploadingFront, setUploadingFront] = useState(false);
  const [uploadingBack, setUploadingBack] = useState(false);
  const [uploadingSelfie, setUploadingSelfie] = useState(false);
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const { user, isLoading: authLoading } = useAuth();
  
  const frontInputRef = useRef<HTMLInputElement>(null);
  const backInputRef = useRef<HTMLInputElement>(null);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [formData, setFormData] = useState<VerificationData>({
    firstName: "",
    lastName: "",
    dateOfBirth: "",
    ssnLast4: "",
    idFrontUrl: null,
    idBackUrl: null,
    selfieUrl: null,
    signature: "",
  });

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }, []);

  const startCamera = useCallback(async () => {
    setCameraError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      
      streamRef.current = stream;
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      
      setCameraActive(true);
    } catch (error: any) {
      console.error("Camera error:", error);
      setCameraError(error.message || "Could not access camera. Please allow camera access.");
      setCameraActive(false);
    }
  }, []);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  useEffect(() => {
    if (step === 3 && !formData.selfieUrl) {
      startCamera();
    } else if (step !== 3) {
      stopCamera();
    }
  }, [step, formData.selfieUrl, startCamera, stopCamera]);

  const captureSelfie = async () => {
    if (!videoRef.current || !canvasRef.current) return;
    
    setUploadingSelfie(true);
    
    try {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const context = canvas.getContext("2d");
      
      if (!context) throw new Error("Could not get canvas context");
      
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      context.drawImage(video, 0, 0);
      
      const blob = await new Promise<Blob | null>((resolve) => {
        canvas.toBlob(resolve, "image/jpeg", 0.9);
      });
      
      if (!blob) throw new Error("Could not capture image");
      
      const file = new File([blob], "selfie.jpg", { type: "image/jpeg" });
      
      const formDataUpload = new FormData();
      formDataUpload.append("file", file);
      
      const response = await fetch("/api/verification/upload", {
        method: "POST",
        body: formDataUpload,
        credentials: "include",
      });
      
      if (!response.ok) throw new Error("Upload failed");
      
      const data = await response.json();
      setFormData(prev => ({ ...prev, selfieUrl: data.url }));
      
      stopCamera();
      
      toast({
        title: "Selfie Captured",
        description: "Your live selfie has been captured successfully.",
      });
    } catch (error) {
      toast({
        title: "Capture Failed",
        description: "Please try again.",
        variant: "destructive",
      });
    } finally {
      setUploadingSelfie(false);
    }
  };

  const uploadFile = async (file: File, type: 'front' | 'back') => {
    const setUploading = type === 'front' ? setUploadingFront : setUploadingBack;
    setUploading(true);

    try {
      const formDataUpload = new FormData();
      formDataUpload.append("file", file);

      const response = await fetch("/api/verification/upload", {
        method: "POST",
        body: formDataUpload,
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error("Upload failed");
      }

      const data = await response.json();
      
      if (type === 'front') {
        setFormData(prev => ({ ...prev, idFrontUrl: data.url }));
      } else {
        setFormData(prev => ({ ...prev, idBackUrl: data.url }));
      }

      toast({
        title: "Upload Successful",
        description: `Your ${type === 'front' ? 'ID front' : 'ID back'} has been uploaded.`,
      });
    } catch (error) {
      toast({
        title: "Upload Failed",
        description: "Please try again or use a different image.",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>, type: 'front' | 'back') => {
    const file = event.target.files?.[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        toast({
          title: "Invalid File",
          description: "Please upload an image file.",
          variant: "destructive",
        });
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        toast({
          title: "File Too Large",
          description: "Please upload an image under 5MB.",
          variant: "destructive",
        });
        return;
      }
      uploadFile(file, type);
    }
  };

  const clearUpload = (type: 'front' | 'back' | 'selfie') => {
    if (type === 'front') {
      setFormData(prev => ({ ...prev, idFrontUrl: null }));
      if (frontInputRef.current) frontInputRef.current.value = '';
    } else if (type === 'back') {
      setFormData(prev => ({ ...prev, idBackUrl: null }));
      if (backInputRef.current) backInputRef.current.value = '';
    } else {
      setFormData(prev => ({ ...prev, selfieUrl: null }));
      startCamera();
    }
  };

  const canProceedStep1 = formData.firstName && formData.lastName && formData.dateOfBirth && formData.ssnLast4.length >= 4;
  const canProceedStep2 = formData.idFrontUrl && formData.idBackUrl;
  const canProceedStep3 = formData.selfieUrl;
  const canProceedStep4 = formData.signature.length >= 3;

  const handleNext = () => {
    if (step === 1 && !canProceedStep1) {
      toast({
        title: "Missing Information",
        description: "Please fill in all required fields.",
        variant: "destructive",
      });
      return;
    }
    if (step === 2 && !canProceedStep2) {
      toast({
        title: "Missing Documents",
        description: "Please upload both sides of your ID.",
        variant: "destructive",
      });
      return;
    }
    if (step === 3 && !canProceedStep3) {
      toast({
        title: "Missing Selfie",
        description: "Please capture a live selfie for verification.",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      setStep(step + 1);
    }, 500);
  };

  const handleComplete = async () => {
    if (!canProceedStep4) {
      toast({
        title: "Signature Required",
        description: "Please type your full legal name as your digital signature.",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    
    try {
      const response = await fetch("/api/verification/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: formData.firstName,
          lastName: formData.lastName,
          dateOfBirth: formData.dateOfBirth,
          ssnLast4: formData.ssnLast4,
          idFrontUrl: formData.idFrontUrl,
          idBackUrl: formData.idBackUrl,
          selfieUrl: formData.selfieUrl,
        }),
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error("Verification submission failed");
      }

      await fetch(`/api/users/${user?.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: formData.firstName,
          lastName: formData.lastName,
        }),
        credentials: "include",
      });

      
      toast({
        title: "Verification Submitted",
        description: "We are processing your verification. This may take a few moments.",
      });
      
      setLocation(`/profile/${user?.id}`);
    } catch (error) {
      toast({
        title: "Submission Failed",
        description: "Please try again later.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const steps = [
    { id: 1, title: "Identity", icon: Shield },
    { id: 2, title: "Documents", icon: Upload },
    { id: 3, title: "Liveness", icon: Camera },
    { id: 4, title: "Review", icon: CheckCircle },
  ];

  const UploadZone = ({ 
    title, 
    url, 
    uploading, 
    inputRef, 
    type,
    testId
  }: { 
    title: string; 
    url: string | null; 
    uploading: boolean; 
    inputRef: React.RefObject<HTMLInputElement | null>;
    type: 'front' | 'back';
    testId: string;
  }) => (
    <div className="relative">
      <input
        type="file"
        ref={inputRef}
        className="hidden"
        accept="image/*"
        onChange={(e) => handleFileSelect(e, type)}
        data-testid={`input-${testId}`}
      />
      {url ? (
        <div className="border-2 border-emerald-500 rounded-xl p-4 bg-emerald-50 dark:bg-emerald-950/20">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 bg-emerald-100 dark:bg-emerald-900/30 rounded-lg flex items-center justify-center">
                <Image className="h-6 w-6 text-emerald-600" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-emerald-700 dark:text-emerald-400">{title}</h3>
                <p className="text-xs text-emerald-600 dark:text-emerald-500">Uploaded successfully</p>
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => clearUpload(type)}
              className="text-muted-foreground hover:text-destructive"
              data-testid={`button-clear-${testId}`}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>
      ) : (
        <div 
          className="border-2 border-dashed border-border rounded-xl p-12 text-center hover:bg-secondary/20 transition-colors cursor-pointer group"
          onClick={() => !uploading && inputRef.current?.click()}
          data-testid={`zone-${testId}`}
        >
          <div className="h-16 w-16 bg-primary/5 rounded-full flex items-center justify-center mx-auto mb-4 group-hover:bg-primary/10">
            {uploading ? (
              <Loader2 className="h-8 w-8 text-primary animate-spin" />
            ) : (
              <Upload className="h-8 w-8 text-primary" />
            )}
          </div>
          <h3 className="font-bold text-lg mb-2">{title}</h3>
          <p className="text-muted-foreground text-sm">
            {uploading ? "Uploading..." : "Drag and drop or click to upload"}
          </p>
        </div>
      )}
    </div>
  );

  if (authLoading) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <Navbar />
        <main className="flex-grow py-12 flex items-center justify-center bg-secondary/20">
          <div className="text-center">
            <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
            <p className="mt-4 text-muted-foreground">Loading...</p>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <Navbar />
        <main className="flex-grow py-12 flex items-center justify-center bg-secondary/20">
          <Card className="max-w-md w-full mx-4">
            <CardHeader className="text-center">
              <div className="mx-auto w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mb-4">
                <Shield className="h-8 w-8 text-primary" />
              </div>
              <CardTitle className="font-serif text-2xl">Get Verified</CardTitle>
              <CardDescription>
                Sign in to your account to start the verification process and unlock premium features.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Link href="/login">
                <Button className="w-full bg-primary" data-testid="button-verify-login">
                  <LogIn className="h-4 w-4 mr-2" />
                  Sign In to Continue
                </Button>
              </Link>
              <p className="text-center text-sm text-muted-foreground">
                Don't have an account?{" "}
                <Link href="/signup" className="text-primary hover:underline">
                  Sign up
                </Link>
              </p>
            </CardContent>
          </Card>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar />
      <main className="flex-grow py-12 flex items-center justify-center bg-secondary/20">
        <div className="container max-w-3xl px-4">
          
          <div className="mb-12">
            <div className="flex justify-between items-center relative">
              <div className="absolute left-0 top-1/2 -translate-y-1/2 h-1 bg-border w-full -z-10" />
              <div 
                className="absolute left-0 top-1/2 -translate-y-1/2 h-1 bg-primary transition-all duration-500 -z-10" 
                style={{ width: `${((step - 1) / (steps.length - 1)) * 100}%` }} 
              />
              
              {steps.map((s) => (
                <div key={s.id} className="flex flex-col items-center gap-2 bg-background px-2">
                  <div className={`
                    h-10 w-10 rounded-full flex items-center justify-center border-2 transition-colors duration-300
                    ${step >= s.id ? "bg-primary border-primary text-gold" : "bg-background border-muted-foreground/30 text-muted-foreground"}
                  `}>
                    <s.icon className="h-5 w-5" />
                  </div>
                  <span className={`text-xs font-medium ${step >= s.id ? "text-primary" : "text-muted-foreground"}`}>
                    {s.title}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <motion.div
            key={step}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3 }}
          >
            <Card className="border-2 border-primary/5 shadow-xl">
              <CardHeader className="text-center border-b border-border/50 pb-8">
                <CardTitle className="font-serif text-3xl text-primary">
                  {step === 1 && "Let's Verify Your Identity"}
                  {step === 2 && "Upload Government ID"}
                  {step === 3 && "Live Selfie Capture"}
                  {step === 4 && "Consent & Review"}
                </CardTitle>
                <CardDescription className="text-lg mt-2">
                  {step === 1 && "We need your official details to run our background checks."}
                  {step === 2 && "Please provide a clear photo of your driver's license or passport."}
                  {step === 3 && "Take a live selfie to verify you match your ID photo."}
                  {step === 4 && "Almost done! Please review your information and sign."}
                </CardDescription>
              </CardHeader>

              <CardContent className="p-8">
                {step === 1 && (
                  <div className="grid gap-6">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="firstName">First Name</Label>
                        <Input 
                          id="firstName" 
                          placeholder="Legal First Name"
                          value={formData.firstName}
                          onChange={(e) => setFormData(prev => ({ ...prev, firstName: e.target.value }))}
                          data-testid="input-firstName"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="lastName">Last Name</Label>
                        <Input 
                          id="lastName" 
                          placeholder="Legal Last Name"
                          value={formData.lastName}
                          onChange={(e) => setFormData(prev => ({ ...prev, lastName: e.target.value }))}
                          data-testid="input-lastName"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="dob">Date of Birth</Label>
                      <Input 
                        id="dob" 
                        type="date"
                        value={formData.dateOfBirth}
                        onChange={(e) => setFormData(prev => ({ ...prev, dateOfBirth: e.target.value }))}
                        data-testid="input-dob"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="ssn">Social Security Number (Last 4)</Label>
                      <Input 
                        id="ssn" 
                        placeholder="1234" 
                        maxLength={4}
                        value={formData.ssnLast4}
                        onChange={(e) => setFormData(prev => ({ ...prev, ssnLast4: e.target.value.replace(/\D/g, '') }))}
                        data-testid="input-ssn"
                      />
                      <p className="text-xs text-muted-foreground">
                        Encrypted and only used for one-time background verification.
                      </p>
                    </div>
                  </div>
                )}

                {step === 2 && (
                  <div className="space-y-6">
                    <UploadZone 
                      title="Front of ID"
                      url={formData.idFrontUrl}
                      uploading={uploadingFront}
                      inputRef={frontInputRef}
                      type="front"
                      testId="id-front"
                    />
                    <UploadZone 
                      title="Back of ID"
                      url={formData.idBackUrl}
                      uploading={uploadingBack}
                      inputRef={backInputRef}
                      type="back"
                      testId="id-back"
                    />
                  </div>
                )}

                {step === 3 && (
                  <div className="flex flex-col items-center py-8">
                    <canvas ref={canvasRef} className="hidden" />
                    
                    {formData.selfieUrl ? (
                      <div className="text-center">
                        <div className="h-64 w-64 rounded-full bg-emerald-100 dark:bg-emerald-900/30 relative overflow-hidden mb-8 border-4 border-emerald-500 shadow-2xl flex items-center justify-center">
                          <CheckCircle className="h-24 w-24 text-emerald-500" />
                        </div>
                        <p className="text-emerald-600 font-medium mb-4">Live selfie captured successfully!</p>
                        <Button 
                          variant="outline" 
                          onClick={() => clearUpload('selfie')}
                          data-testid="button-retake-selfie"
                        >
                          Retake Selfie
                        </Button>
                      </div>
                    ) : cameraError ? (
                      <div className="text-center">
                        <div className="h-64 w-64 rounded-full bg-red-100 dark:bg-red-900/30 relative overflow-hidden mb-8 border-4 border-red-500 shadow-2xl flex items-center justify-center">
                          <VideoOff className="h-16 w-16 text-red-500" />
                        </div>
                        <p className="text-red-600 font-medium mb-4">{cameraError}</p>
                        <Button 
                          variant="outline" 
                          onClick={startCamera}
                          className="gap-2"
                          data-testid="button-retry-camera"
                        >
                          <Video className="h-4 w-4" />
                          Try Again
                        </Button>
                      </div>
                    ) : (
                      <>
                        <div 
                          className="h-64 w-64 rounded-full bg-black relative overflow-hidden mb-8 border-4 border-gold shadow-2xl"
                          data-testid="zone-selfie-camera"
                        >
                          <video 
                            ref={videoRef}
                            className="absolute inset-0 w-full h-full object-cover scale-x-[-1]"
                            playsInline
                            muted
                          />
                          {!cameraActive && (
                            <div className="absolute inset-0 flex items-center justify-center">
                              <Loader2 className="h-16 w-16 text-white/50 animate-spin" />
                            </div>
                          )}
                        </div>
                        <p className="text-center max-w-md text-muted-foreground mb-6">
                          Position your face in the circle and click capture. Make sure your face is well-lit and fully visible.
                        </p>
                        <Button 
                          className="gap-2 bg-primary text-gold"
                          onClick={captureSelfie}
                          disabled={uploadingSelfie || !cameraActive}
                          data-testid="button-capture-selfie"
                        >
                          {uploadingSelfie ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Camera className="h-4 w-4" />
                          )}
                          {uploadingSelfie ? "Capturing..." : "Capture Selfie"}
                        </Button>
                      </>
                    )}
                  </div>
                )}

                {step === 4 && (
                  <div className="space-y-6">
                    <div className="bg-secondary/30 p-6 rounded-lg space-y-4">
                      <div className="flex items-start gap-3">
                        <CheckCircle className="h-5 w-5 text-emerald-500 mt-0.5" />
                        <div>
                          <h4 className="font-bold text-sm">Identity Verification Consent</h4>
                          <p className="text-xs text-muted-foreground mt-1">
                            I consent to Vera verifying my identity using the documents provided.
                          </p>
                        </div>
                      </div>
                      <div className="flex items-start gap-3">
                        <CheckCircle className="h-5 w-5 text-emerald-500 mt-0.5" />
                        <div>
                          <h4 className="font-bold text-sm">Background Check Authorization</h4>
                          <p className="text-xs text-muted-foreground mt-1">
                            I authorize a criminal background check to ensure community safety.
                          </p>
                        </div>
                      </div>
                      <div className="flex items-start gap-3">
                        <CheckCircle className="h-5 w-5 text-emerald-500 mt-0.5" />
                        <div>
                          <h4 className="font-bold text-sm">Truthfulness Declaration</h4>
                          <p className="text-xs text-muted-foreground mt-1">
                            I declare that all information provided is accurate and true.
                          </p>
                        </div>
                      </div>
                    </div>
                    
                    <div className="bg-muted/50 p-4 rounded-lg">
                      <h4 className="font-medium text-sm mb-2">Submitted Information</h4>
                      <div className="grid grid-cols-2 gap-2 text-sm">
                        <span className="text-muted-foreground">Name:</span>
                        <span>{formData.firstName} {formData.lastName}</span>
                        <span className="text-muted-foreground">Date of Birth:</span>
                        <span>{formData.dateOfBirth}</span>
                        <span className="text-muted-foreground">ID Documents:</span>
                        <span className="text-emerald-600">{formData.idFrontUrl && formData.idBackUrl ? "✓ Uploaded" : "Missing"}</span>
                        <span className="text-muted-foreground">Live Selfie:</span>
                        <span className="text-emerald-600">{formData.selfieUrl ? "✓ Captured" : "Missing"}</span>
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="signature">Digital Signature</Label>
                      <Input 
                        id="signature"
                        placeholder="Type your full legal name"
                        value={formData.signature}
                        onChange={(e) => setFormData(prev => ({ ...prev, signature: e.target.value }))}
                        data-testid="input-signature"
                      />
                      <p className="text-xs text-muted-foreground">
                        By signing, you agree to all terms above and certify the accuracy of your information.
                      </p>
                    </div>
                  </div>
                )}
              </CardContent>

              <CardFooter className="flex justify-between p-8 border-t border-border/50">
                <Button 
                  variant="outline" 
                  onClick={() => setStep(Math.max(1, step - 1))}
                  disabled={step === 1 || isLoading}
                  data-testid="button-back"
                >
                  Back
                </Button>
                
                {step < 4 ? (
                  <Button 
                    onClick={handleNext} 
                    disabled={isLoading || uploadingFront || uploadingBack || uploadingSelfie}
                    className="bg-primary text-gold hover:bg-primary/90 min-w-[120px]"
                    data-testid="button-next"
                  >
                    {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Next Step"}
                  </Button>
                ) : (
                  <Button 
                    onClick={handleComplete} 
                    disabled={isLoading || !canProceedStep4}
                    className="bg-gold text-primary font-bold hover:bg-gold/90 min-w-[140px]"
                    data-testid="button-submit"
                  >
                    {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Submit Verification"}
                  </Button>
                )}
              </CardFooter>
            </Card>
          </motion.div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
