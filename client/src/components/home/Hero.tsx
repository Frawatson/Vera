import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { useLocation } from "wouter";
import heroBg from "@assets/generated_images/elegant_evening_social_mixer_for_dating_app_hero.png";

export function Hero() {
  const [, setLocation] = useLocation();
  
  return (
    <section className="relative h-[90vh] min-h-[600px] w-full overflow-hidden bg-primary">
      {/* Background Image with Overlay */}
      <div className="absolute inset-0 z-0">
        <img 
          src={heroBg} 
          alt="Exclusive Social Mixer" 
          className="h-full w-full object-cover opacity-60"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-primary/40 via-primary/60 to-background" />
      </div>

      <div className="container relative z-10 mx-auto flex h-full flex-col justify-center px-4 pt-20">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="max-w-3xl space-y-6"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-gold/30 bg-primary/80 px-4 py-1.5 text-sm font-medium text-gold backdrop-blur-sm">
            <ShieldCheck className="h-4 w-4" />
            <span>Verified Identities Only</span>
          </div>
          
          <h1 className="font-serif text-5xl md:text-7xl font-bold leading-tight text-white">
            Real People. <br />
            <span className="text-gold italic">Real Connections.</span>
          </h1>
          
          <p className="max-w-xl text-lg md:text-xl text-gray-200 leading-relaxed">
            The exclusive dating platform where safety comes first. 
            Every member is screened, verified, and rated to ensure 
            you meet genuine people, not fake profiles.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 pt-4">
            <Button 
              size="lg" 
              className="bg-gold text-primary-foreground hover:bg-gold/90 text-lg h-14 px-8 rounded-full"
              onClick={() => window.location.href = "/api/login"}
              data-testid="button-apply-membership"
            >
              Apply for Membership
            </Button>
            <Button 
              size="lg" 
              variant="outline" 
              className="border-white/30 text-white hover:bg-white/10 text-lg h-14 px-8 rounded-full"
              onClick={() => setLocation("/safety")}
              data-testid="button-learn-more"
            >
              Learn More
            </Button>
          </div>
          
          <div className="pt-8 flex items-center gap-4 text-sm text-gray-300">
            <div className="flex -space-x-3">
              {[1,2,3].map(i => (
                <div key={i} className="w-10 h-10 rounded-full border-2 border-primary bg-gray-400" />
              ))}
            </div>
            <p>Join 10,000+ verified members today</p>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
