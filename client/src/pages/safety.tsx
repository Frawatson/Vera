import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Shield, CheckCircle, AlertTriangle, FileText, Lock, Star } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function Safety() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar />
      <main className="flex-grow">
        <div className="bg-primary text-white py-20">
          <div className="container mx-auto px-4 text-center">
            <Shield className="h-16 w-16 text-gold mx-auto mb-6" />
            <h1 className="font-serif text-5xl font-bold mb-6">The Vera Standard</h1>
            <p className="text-xl text-white/80 max-w-2xl mx-auto">
              We believe safety isn't a feature—it's the foundation. Here's how we protect our community.
            </p>
          </div>
        </div>

        <div className="container mx-auto px-4 py-16">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12 mb-20">
            <div>
              <h2 className="font-serif text-3xl font-bold text-primary mb-6">Comprehensive Screening</h2>
              <div className="space-y-6">
                <div className="flex gap-4">
                  <div className="h-10 w-10 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600 flex-shrink-0">
                    <CheckCircle className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-lg mb-1">Identity Verification</h3>
                    <p className="text-muted-foreground">Every user must verify their identity with government-issued ID and a live selfie check.</p>
                  </div>
                </div>
                <div className="flex gap-4">
                  <div className="h-10 w-10 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600 flex-shrink-0">
                    <CheckCircle className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-lg mb-1">Criminal Background Checks</h3>
                    <p className="text-muted-foreground">We screen for sexual offenses and violent crimes using national and international databases.</p>
                  </div>
                </div>
                <div className="flex gap-4">
                  <div className="h-10 w-10 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600 flex-shrink-0">
                    <CheckCircle className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-lg mb-1">Social Footprint Analysis</h3>
                    <p className="text-muted-foreground">We analyze digital footprints to ensure the person matches their online persona.</p>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="bg-secondary/30 p-8 rounded-2xl border border-border">
              <h3 className="font-serif text-2xl font-bold mb-6">Community Guidelines</h3>
              <ul className="space-y-4">
                <li className="flex items-start gap-3">
                  <AlertTriangle className="h-5 w-5 text-gold mt-0.5" />
                  <span className="text-foreground/80">Zero tolerance for harassment or aggressive behavior.</span>
                </li>
                <li className="flex items-start gap-3">
                  <AlertTriangle className="h-5 w-5 text-gold mt-0.5" />
                  <span className="text-foreground/80">No external links allowed (e.g., OnlyFans, Instagram promotion).</span>
                </li>
                <li className="flex items-start gap-3">
                  <AlertTriangle className="h-5 w-5 text-gold mt-0.5" />
                  <span className="text-foreground/80">Mandatory post-date feedback to maintain membership.</span>
                </li>
                <li className="flex items-start gap-3">
                  <AlertTriangle className="h-5 w-5 text-gold mt-0.5" />
                  <span className="text-foreground/80">Three strikes policy for minor infractions; immediate ban for safety concerns.</span>
                </li>
              </ul>
            </div>
          </div>

          <div className="max-w-4xl mx-auto">
            <h2 className="font-serif text-3xl font-bold text-center mb-12">Post-Date Accountability</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="h-5 w-5 text-primary" />
                    Review
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-muted-foreground text-sm">
                  After every date, users are prompted to provide confidential feedback about their experience.
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Star className="h-5 w-5 text-primary" />
                    Rate
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-muted-foreground text-sm">
                  Users are rated on accuracy of profile, behavior, and safety. Low scores trigger a manual review.
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Lock className="h-5 w-5 text-primary" />
                    Protect
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-muted-foreground text-sm">
                  This closed-loop system ensures that bad actors are identified and removed immediately.
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
