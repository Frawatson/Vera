import { useState } from "react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckCircle, Upload, Camera, Shield, ArrowRight, Loader2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";

export default function Verify() {
  const [step, setStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();
  const [, setLocation] = useLocation();

  const handleNext = () => {
    setIsLoading(true);
    // Simulate processing time
    setTimeout(() => {
      setIsLoading(false);
      setStep(step + 1);
    }, 1000);
  };

  const handleComplete = () => {
    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      toast({
        title: "Verification Submitted",
        description: "We are processing your application. You will be notified within 24 hours.",
        duration: 5000,
      });
      setLocation("/");
    }, 2000);
  };

  const steps = [
    { id: 1, title: "Identity", icon: Shield },
    { id: 2, title: "Documents", icon: Upload },
    { id: 3, title: "Liveness", icon: Camera },
    { id: 4, title: "Review", icon: CheckCircle },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar />
      <main className="flex-grow py-12 flex items-center justify-center bg-secondary/20">
        <div className="container max-w-3xl px-4">
          
          {/* Progress Steps */}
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
                  {step === 3 && "Liveness Check"}
                  {step === 4 && "Consent & Review"}
                </CardTitle>
                <CardDescription className="text-lg mt-2">
                  {step === 1 && "We need your official details to run our background checks."}
                  {step === 2 && "Please provide a clear photo of your driver's license or passport."}
                  {step === 3 && "We'll take a quick video selfie to ensure you match your ID."}
                  {step === 4 && "Almost done! Please review your information and sign."}
                </CardDescription>
              </CardHeader>

              <CardContent className="p-8">
                {step === 1 && (
                  <div className="grid gap-6">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="firstName">First Name</Label>
                        <Input id="firstName" placeholder="Legal First Name" />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="lastName">Last Name</Label>
                        <Input id="lastName" placeholder="Legal Last Name" />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="dob">Date of Birth</Label>
                      <Input id="dob" type="date" />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="ssn">Social Security Number (Last 4)</Label>
                      <Input id="ssn" placeholder="XXX-XX-1234" maxLength={11} />
                      <p className="text-xs text-muted-foreground">
                        Encrypted and only used for one-time background verification.
                      </p>
                    </div>
                  </div>
                )}

                {step === 2 && (
                  <div className="space-y-6">
                    <div className="border-2 border-dashed border-border rounded-xl p-12 text-center hover:bg-secondary/20 transition-colors cursor-pointer group">
                      <div className="h-16 w-16 bg-primary/5 rounded-full flex items-center justify-center mx-auto mb-4 group-hover:bg-primary/10">
                        <Upload className="h-8 w-8 text-primary" />
                      </div>
                      <h3 className="font-bold text-lg mb-2">Front of ID</h3>
                      <p className="text-muted-foreground text-sm">Drag and drop or click to upload</p>
                    </div>
                    <div className="border-2 border-dashed border-border rounded-xl p-12 text-center hover:bg-secondary/20 transition-colors cursor-pointer group">
                      <div className="h-16 w-16 bg-primary/5 rounded-full flex items-center justify-center mx-auto mb-4 group-hover:bg-primary/10">
                        <Upload className="h-8 w-8 text-primary" />
                      </div>
                      <h3 className="font-bold text-lg mb-2">Back of ID</h3>
                      <p className="text-muted-foreground text-sm">Drag and drop or click to upload</p>
                    </div>
                  </div>
                )}

                {step === 3 && (
                  <div className="flex flex-col items-center py-8">
                    <div className="h-64 w-64 rounded-full bg-black relative overflow-hidden mb-8 border-4 border-gold shadow-2xl">
                      <div className="absolute inset-0 flex items-center justify-center">
                        <Camera className="h-16 w-16 text-white/50" />
                      </div>
                      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 text-white text-xs bg-black/50 px-3 py-1 rounded-full">
                        Camera Preview
                      </div>
                    </div>
                    <p className="text-center max-w-md text-muted-foreground mb-6">
                      Position your face in the oval. We will ask you to perform a simple movement to prove you are human.
                    </p>
                    <Button variant="outline" className="gap-2">
                      <Camera className="h-4 w-4" />
                      Enable Camera
                    </Button>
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
                    
                    <div className="space-y-2">
                      <Label>Digital Signature</Label>
                      <Input placeholder="Type your full legal name" />
                    </div>
                  </div>
                )}
              </CardContent>

              <CardFooter className="flex justify-between p-8 border-t border-border/50">
                <Button 
                  variant="outline" 
                  onClick={() => setStep(Math.max(1, step - 1))}
                  disabled={step === 1 || isLoading}
                >
                  Back
                </Button>
                
                {step < 4 ? (
                  <Button 
                    onClick={handleNext} 
                    disabled={isLoading}
                    className="bg-primary text-gold hover:bg-primary/90 min-w-[120px]"
                  >
                    {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Next Step"}
                  </Button>
                ) : (
                  <Button 
                    onClick={handleComplete} 
                    disabled={isLoading}
                    className="bg-gold text-primary font-bold hover:bg-gold/90 min-w-[140px]"
                  >
                    {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Submit Application"}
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
