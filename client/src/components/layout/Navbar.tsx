import { Link, useLocation } from "wouter";
import { Shield, Menu, X, MessageCircle } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { MembershipModal } from "@/components/membership/MembershipModal";

export function Navbar() {
  const [location] = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  const [showMembership, setShowMembership] = useState(false);

  const navItems = [
    { label: "Home", href: "/" },
    { label: "Discover", href: "/discover" },
    { label: "Safety", href: "/safety" },
    // { label: "Events", href: "/events" },
  ];

  return (
    <>
      <nav className="sticky top-0 z-50 w-full border-b border-white/10 bg-background/80 backdrop-blur-md">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <Link href="/" className="flex items-center gap-2 font-serif text-2xl font-bold text-primary cursor-pointer">
            <Shield className="h-6 w-6 text-gold" />
            Vera
          </Link>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center gap-8">
            {navItems.map((item) => (
              <Link 
                key={item.href} 
                href={item.href}
                className={`text-sm font-medium transition-colors hover:text-gold cursor-pointer ${
                  location === item.href ? "text-gold" : "text-foreground/80"
                }`}
              >
                {item.label}
              </Link>
            ))}
            <Link href="/chat">
              <Button variant="ghost" size="icon" className="text-foreground/80 hover:text-gold">
                <MessageCircle className="h-5 w-5" />
              </Button>
            </Link>
            <Button 
              variant="default" 
              className="bg-primary text-primary-foreground hover:bg-primary/90 mr-4"
              onClick={() => setShowMembership(true)}
            >
              Join Premier
            </Button>
            <Link href="/verify">
              <Button 
                variant="outline" 
                className="border-primary text-primary hover:bg-primary hover:text-white"
              >
                Get Verified
              </Button>
            </Link>
          </div>

          {/* Mobile Nav */}
          <Sheet open={isOpen} onOpenChange={setIsOpen}>
            <SheetTrigger asChild className="md:hidden">
              <Button variant="ghost" size="icon">
                <Menu className="h-6 w-6" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[300px] sm:w-[400px]">
              <div className="flex flex-col gap-6 mt-8">
                {navItems.map((item) => (
                  <Link 
                    key={item.href} 
                    href={item.href}
                    onClick={() => setIsOpen(false)}
                    className={`text-lg font-medium transition-colors hover:text-gold cursor-pointer ${
                      location === item.href ? "text-gold" : "text-foreground"
                    }`}
                  >
                    {item.label}
                  </Link>
                ))}
                <Button 
                  className="w-full bg-primary text-primary-foreground"
                  onClick={() => {
                    setIsOpen(false);
                    setShowMembership(true);
                  }}
                >
                  Join Premier
                </Button>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </nav>
      
      <MembershipModal isOpen={showMembership} onClose={() => setShowMembership(false)} />
    </>
  );
}
