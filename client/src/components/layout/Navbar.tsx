import { Link, useLocation } from "wouter";
import { Shield, Menu, MessageCircle, Settings, LogOut, User, ChevronDown } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from "@/components/ui/sheet";
import { MembershipModal } from "@/components/membership/MembershipModal";
import { useAuth } from "@/hooks/useAuth";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { queryClient } from "@/lib/queryClient";

export function Navbar() {
  const [location, setLocation] = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  const [showMembership, setShowMembership] = useState(false);
  const { isAuthenticated, user } = useAuth();

  const publicNavItems = [
    { label: "Home", href: "/" },
  ];

  const authNavItems = [
    { label: "Discover", href: "/discover" },
    { label: "Safety", href: "/safety" },
  ];

  const navItems = isAuthenticated ? authNavItems : publicNavItems;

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

  const getInitials = () => {
    if (user?.name) {
      return user.name.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2);
    }
    if (user?.firstName) {
      return (user.firstName[0] + (user.lastName?.[0] || '')).toUpperCase();
    }
    return 'U';
  };

  const getUserDisplayName = () => {
    return user?.name || user?.firstName || 'User';
  };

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
                data-testid={`link-${item.label.toLowerCase()}`}
              >
                {item.label}
              </Link>
            ))}
            {isAuthenticated ? (
              <>
                <Link href="/chat">
                  <Button variant="ghost" size="icon" className="text-foreground/80 hover:text-gold" data-testid="button-chat">
                    <MessageCircle className="h-5 w-5" />
                  </Button>
                </Link>
                <Button 
                  variant="default" 
                  className="bg-primary text-primary-foreground hover:bg-primary/90"
                  onClick={() => setShowMembership(true)}
                  data-testid="button-join-premier"
                >
                  Join Premier
                </Button>
                <Link href="/verify">
                  <Button 
                    variant="outline" 
                    className="border-primary text-primary hover:bg-primary hover:text-white"
                    data-testid="button-get-verified"
                  >
                    Get Verified
                  </Button>
                </Link>
                
                {/* User Menu Dropdown */}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" className="flex items-center gap-2 px-2" data-testid="button-user-menu">
                      <Avatar className="h-8 w-8 border-2 border-gold">
                        <AvatarImage src={user?.image || user?.profileImageUrl || undefined} alt={getUserDisplayName()} />
                        <AvatarFallback className="bg-primary text-primary-foreground text-sm">
                          {getInitials()}
                        </AvatarFallback>
                      </Avatar>
                      <ChevronDown className="h-4 w-4 text-muted-foreground" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56">
                    <DropdownMenuLabel>
                      <div className="flex flex-col">
                        <span className="font-medium">{getUserDisplayName()}</span>
                        <span className="text-xs text-muted-foreground">{user?.email}</span>
                      </div>
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem asChild className="cursor-pointer">
                      <Link href="/settings" className="flex items-center w-full" data-testid="menu-settings">
                        <Settings className="h-4 w-4 mr-2" />
                        Settings
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild className="cursor-pointer">
                      <Link href="/settings" className="flex items-center w-full" data-testid="menu-edit-profile">
                        <User className="h-4 w-4 mr-2" />
                        Edit Profile
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem 
                      onClick={handleLogout} 
                      className="cursor-pointer text-destructive focus:text-destructive"
                      data-testid="menu-logout"
                    >
                      <LogOut className="h-4 w-4 mr-2" />
                      Sign Out
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <Link href="/login">
                  <Button 
                    variant="outline" 
                    className="border-primary text-primary hover:bg-primary hover:text-white"
                    data-testid="button-sign-in"
                  >
                    Sign In
                  </Button>
                </Link>
                <Link href="/signup">
                  <Button 
                    variant="default" 
                    className="bg-primary text-primary-foreground hover:bg-primary/90"
                    data-testid="button-sign-up"
                  >
                    Get Started
                  </Button>
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Nav */}
          <Sheet open={isOpen} onOpenChange={setIsOpen}>
            <SheetTrigger asChild className="md:hidden">
              <Button variant="ghost" size="icon" data-testid="button-mobile-menu">
                <Menu className="h-6 w-6" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[300px] sm:w-[400px]">
              <VisuallyHidden>
                <SheetTitle>Navigation Menu</SheetTitle>
              </VisuallyHidden>
              <div className="flex flex-col gap-6 mt-8">
                {isAuthenticated && (
                  <div className="flex items-center gap-3 pb-4 border-b">
                    <Avatar className="h-12 w-12 border-2 border-gold">
                      <AvatarImage src={user?.image || user?.profileImageUrl || undefined} alt={getUserDisplayName()} />
                      <AvatarFallback className="bg-primary text-primary-foreground">
                        {getInitials()}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-medium">{getUserDisplayName()}</p>
                      <p className="text-sm text-muted-foreground">{user?.email}</p>
                    </div>
                  </div>
                )}
                
                {navItems.map((item) => (
                  <Link 
                    key={item.href} 
                    href={item.href}
                    onClick={() => setIsOpen(false)}
                    className={`text-lg font-medium transition-colors hover:text-gold cursor-pointer ${
                      location === item.href ? "text-gold" : "text-foreground"
                    }`}
                    data-testid={`link-mobile-${item.label.toLowerCase()}`}
                  >
                    {item.label}
                  </Link>
                ))}
                
                {isAuthenticated && (
                  <>
                    <Link 
                      href="/chat"
                      onClick={() => setIsOpen(false)}
                      className="text-lg font-medium transition-colors hover:text-gold cursor-pointer flex items-center gap-2"
                      data-testid="link-mobile-chat"
                    >
                      <MessageCircle className="h-5 w-5" />
                      Messages
                    </Link>
                    <Link 
                      href="/settings"
                      onClick={() => setIsOpen(false)}
                      className="text-lg font-medium transition-colors hover:text-gold cursor-pointer flex items-center gap-2"
                      data-testid="link-mobile-settings"
                    >
                      <Settings className="h-5 w-5" />
                      Settings
                    </Link>
                    
                    <div className="pt-4 border-t space-y-3">
                      <Button 
                        className="w-full bg-primary text-primary-foreground"
                        onClick={() => {
                          setIsOpen(false);
                          setShowMembership(true);
                        }}
                        data-testid="button-mobile-join-premier"
                      >
                        Join Premier
                      </Button>
                      <Button 
                        variant="outline"
                        className="w-full"
                        onClick={() => {
                          setIsOpen(false);
                          handleLogout();
                        }}
                        data-testid="button-mobile-logout"
                      >
                        <LogOut className="h-4 w-4 mr-2" />
                        Sign Out
                      </Button>
                    </div>
                  </>
                )}
                
                {!isAuthenticated && (
                  <div className="space-y-3">
                    <Link 
                      href="/login"
                      onClick={() => setIsOpen(false)}
                      className="block"
                    >
                      <Button 
                        variant="outline"
                        className="w-full border-primary text-primary"
                        data-testid="button-mobile-sign-in"
                      >
                        Sign In
                      </Button>
                    </Link>
                    <Link 
                      href="/signup"
                      onClick={() => setIsOpen(false)}
                      className="block"
                    >
                      <Button 
                        className="w-full bg-primary text-primary-foreground"
                        data-testid="button-mobile-sign-up"
                      >
                        Get Started
                      </Button>
                    </Link>
                  </div>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </nav>
      
      <MembershipModal isOpen={showMembership} onClose={() => setShowMembership(false)} />
    </>
  );
}
