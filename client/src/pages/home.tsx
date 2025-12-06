import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Hero } from "@/components/home/Hero";
import { Features } from "@/components/home/Features";
import { EVENTS } from "@/lib/mock-data";
import { Button } from "@/components/ui/button";
import { ArrowRight, Calendar } from "lucide-react";
import { useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";

export default function Home() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const handleReserveSpot = (eventTitle: string) => {
    toast({
      title: "Spot Reserved!",
      description: `You've been added to the waitlist for "${eventTitle}". We'll notify you with details soon.`,
    });
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main>
        <Hero />
        <Features />
        
        {/* Exclusive Mixers Section */}
        <section className="py-24 bg-secondary/30">
          <div className="container mx-auto px-4">
            <div className="flex flex-col md:flex-row justify-between items-end mb-12 gap-4">
              <div className="max-w-2xl">
                <h2 className="font-serif text-4xl md:text-5xl font-bold text-primary mb-4">
                  Exclusive <span className="text-gold italic">Mixers</span>
                </h2>
                <p className="text-lg text-muted-foreground">
                  Skip the swiping. Meet pre-screened singles at our curated, high-end social events.
                </p>
              </div>
              <Button 
                variant="outline" 
                className="gap-2 border-primary text-primary hover:bg-primary hover:text-white"
                onClick={() => setLocation("/discover")}
                data-testid="button-view-all-events"
              >
                View All Events <ArrowRight className="h-4 w-4" />
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {EVENTS.map((event) => (
                <div key={event.id} className="group relative overflow-hidden rounded-2xl h-[400px]">
                  <img 
                    src={event.image} 
                    alt={event.title} 
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />
                  <div className="absolute bottom-0 left-0 p-8 text-white w-full">
                    <div className="flex items-center gap-2 text-gold mb-2 font-medium">
                      <Calendar className="h-4 w-4" />
                      {event.date}
                    </div>
                    <h3 className="font-serif text-3xl font-bold mb-2">{event.title}</h3>
                    <p className="text-white/80 mb-6">{event.location}</p>
                    <p className="text-white/70 text-sm line-clamp-2 mb-4">{event.description}</p>
                    <Button 
                      className="w-full bg-white text-primary hover:bg-gold hover:text-white transition-colors"
                      onClick={() => handleReserveSpot(event.title)}
                      data-testid={`button-reserve-spot-${event.id}`}
                    >
                      Reserve Spot
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Safety CTA */}
        <section className="py-24 bg-primary text-white">
          <div className="container mx-auto px-4 text-center max-w-3xl">
            <h2 className="font-serif text-4xl md:text-5xl font-bold mb-6">
              Ready for <span className="text-gold italic">Real</span>?
            </h2>
            <p className="text-xl text-white/80 mb-10 leading-relaxed">
              Join the community that values safety and authenticity. Verification takes less than 5 minutes.
            </p>
            <Button 
              size="lg" 
              className="bg-gold text-primary-foreground hover:bg-gold/90 text-lg h-14 px-12 rounded-full shadow-xl shadow-gold/20"
              onClick={() => window.location.href = "/api/login"}
              data-testid="button-get-started"
            >
              Get Started
            </Button>
            <p className="mt-6 text-sm text-white/40">
              Strict verification process applies. Not all applicants are accepted.
            </p>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
