import { Link, useLocation } from "wouter";
import { Shield, Menu, MessageCircle, Settings, LogOut, User, ChevronDown, Bell, Check, X } from "lucide-react";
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
import { usePendingRequests, useUpdateConnection, useUsers } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

export function Navbar() {
  const [location, setLocation] = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  const [showMembership, setShowMembership] = useState(false);
  const { isAuthenticated, user } = useAuth();
  const { toast } = useToast();
  
  const { data: pendingRequests = [] } = usePendingRequests(user?.id);
  const { data: allUsers = [] } = useUsers();
  const updateConnection = useUpdateConnection();

  const publicNavItems = [
    { label: "Home", href: "/" },
  ];

  const authNavItems = [
    { label: "Discover", href: "/discover" },
    { label: "Safety", href: "/safety" },
  ];

  const navItems = isAuthenticated ? authNavItems : publicNavItems;
  
  const getRequesterInfo = (requesterId: string) => {
    return allUsers.find(u => u.id === requesterId);
  };
  
  const handleAcceptRequest = (connectionId: string, requesterName: string) => {
    updateConnection.mutate(
      { id: connectionId, status: "accepted" },
      {
        onSuccess: () => {
          toast({ title: "Connection Accepted", description: `You are now connected with ${requesterName}!` });
          queryClient.invalidateQueries({ queryKey: [`/api/connections/pending/${user?.id}`] });
          queryClient.invalidateQueries({ queryKey: ["/api/connections"] });
        },
        onError: () => {
          toast({ variant: "destructive", title: "Error", description: "Failed to accept request" });
        }
      }
    );
  };
  
  const handleRejectRequest = (connectionId: string, requesterName: string) => {
    updateConnection.mutate(
      { id: connectionId, status: "rejected" },
      {
        onSuccess: () => {
          toast({ title: "Request Declined", description: `Connection request from ${requesterName} was declined.` });
          queryClient.invalidateQueries({ queryKey: [`/api/connections/pending/${user?.id}`] });
          queryClient.invalidateQueries({ queryKey: ["/api/connections"] });
        },
        onError: () => {
          toast({ variant: "destructive", title: "Error", description: "Failed to decline request" });
        }
      }
    );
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
                {/* Notifications Bell */}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="text-foreground/80 hover:text-gold relative" data-testid="button-notifications">
                      <Bell className="h-5 w-5" />
                      {pendingRequests.length > 0 && (
                        <span className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-gold text-primary text-[10px] font-bold flex items-center justify-center">
                          {pendingRequests.length}
                        </span>
                      )}
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-80">
                    <DropdownMenuLabel>Connection Requests</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    {pendingRequests.length === 0 ? (
                      <div className="p-4 text-center text-muted-foreground text-sm">
                        No pending requests
                      </div>
                    ) : (
                      pendingRequests.map((request) => {
                        const requester = getRequesterInfo(request.requesterId);
                        const requesterName = requester?.name || requester?.firstName || "Someone";
                        return (
                          <div key={request.id} className="p-3 border-b last:border-b-0">
                            <div className="flex items-center gap-3">
                              <Avatar className="h-10 w-10 border border-border">
                                <AvatarImage src={requester?.image || requester?.profileImageUrl || undefined} />
                                <AvatarFallback>{requesterName[0]?.toUpperCase()}</AvatarFallback>
                              </Avatar>
                              <div className="flex-1 min-w-0">
                                <p className="font-medium text-sm truncate">{requesterName}</p>
                                <p className="text-xs text-muted-foreground">wants to connect</p>
                              </div>
                            </div>
                            <div className="flex gap-2 mt-2">
                              <Button
                                size="sm"
                                className="flex-1 bg-gold text-primary hover:bg-gold/90"
                                onClick={() => handleAcceptRequest(request.id, requesterName)}
                                disabled={updateConnection.isPending}
                                data-testid={`button-accept-${request.id}`}
                              >
                                <Check className="h-4 w-4 mr-1" />
                                Accept
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                className="flex-1"
                                onClick={() => handleRejectRequest(request.id, requesterName)}
                                disabled={updateConnection.isPending}
                                data-testid={`button-reject-${request.id}`}
                              >
                                <X className="h-4 w-4 mr-1" />
                                Decline
                              </Button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
                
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
                {user?.verified ? (
                  <div className="flex items-center gap-1.5 px-3 py-1.5 bg-green-500/10 border border-green-500/30 rounded-md" data-testid="badge-verified">
                    <Shield className="h-4 w-4 text-green-500" />
                    <span className="text-sm font-medium text-green-500">Verified</span>
                  </div>
                ) : (
                  <Link href="/verify">
                    <Button 
                      variant="outline" 
                      className="border-primary text-primary hover:bg-primary hover:text-white"
                      data-testid="button-get-verified"
                    >
                      Get Verified
                    </Button>
                  </Link>
                )}
                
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
          <div className="flex items-center gap-2 md:hidden">
            {isAuthenticated && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="text-foreground/80 hover:text-gold relative" data-testid="button-mobile-notifications">
                    <Bell className="h-5 w-5" />
                    {pendingRequests.length > 0 && (
                      <span className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-gold text-primary text-[10px] font-bold flex items-center justify-center">
                        {pendingRequests.length}
                      </span>
                    )}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-80">
                  <DropdownMenuLabel>Connection Requests</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {pendingRequests.length === 0 ? (
                    <div className="p-4 text-center text-muted-foreground text-sm">
                      No pending requests
                    </div>
                  ) : (
                    pendingRequests.map((request) => {
                      const requester = getRequesterInfo(request.requesterId);
                      const requesterName = requester?.name || requester?.firstName || "Someone";
                      return (
                        <div key={request.id} className="p-3 border-b last:border-b-0">
                          <div className="flex items-center gap-3">
                            <Avatar className="h-10 w-10 border border-border">
                              <AvatarImage src={requester?.image || requester?.profileImageUrl || undefined} />
                              <AvatarFallback>{requesterName[0]?.toUpperCase()}</AvatarFallback>
                            </Avatar>
                            <div className="flex-1 min-w-0">
                              <p className="font-medium text-sm truncate">{requesterName}</p>
                              <p className="text-xs text-muted-foreground">wants to connect</p>
                            </div>
                          </div>
                          <div className="flex gap-2 mt-2">
                            <Button
                              size="sm"
                              className="flex-1 bg-gold text-primary hover:bg-gold/90"
                              onClick={() => handleAcceptRequest(request.id, requesterName)}
                              disabled={updateConnection.isPending}
                              data-testid={`button-mobile-accept-${request.id}`}
                            >
                              <Check className="h-4 w-4 mr-1" />
                              Accept
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="flex-1"
                              onClick={() => handleRejectRequest(request.id, requesterName)}
                              disabled={updateConnection.isPending}
                              data-testid={`button-mobile-reject-${request.id}`}
                            >
                              <X className="h-4 w-4 mr-1" />
                              Decline
                            </Button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            )}
            
            <Sheet open={isOpen} onOpenChange={setIsOpen}>
              <SheetTrigger asChild>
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
                      {user?.verified ? (
                        <div className="flex items-center justify-center gap-2 py-2 bg-green-500/10 border border-green-500/30 rounded-md" data-testid="badge-mobile-verified">
                          <Shield className="h-4 w-4 text-green-500" />
                          <span className="text-sm font-medium text-green-500">Verified Member</span>
                        </div>
                      ) : (
                        <Link 
                          href="/verify"
                          onClick={() => setIsOpen(false)}
                          className="block"
                        >
                          <Button 
                            variant="outline"
                            className="w-full border-primary text-primary hover:bg-primary hover:text-white"
                            data-testid="button-mobile-get-verified"
                          >
                            <Shield className="h-4 w-4 mr-2" />
                            Get Verified
                          </Button>
                        </Link>
                      )}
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
                      href="/verify"
                      onClick={() => setIsOpen(false)}
                      className="block"
                    >
                      <Button 
                        variant="outline"
                        className="w-full border-gold text-gold hover:bg-gold hover:text-primary"
                        data-testid="button-mobile-get-verified-public"
                      >
                        <Shield className="h-4 w-4 mr-2" />
                        Get Verified
                      </Button>
                    </Link>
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
        </div>
      </nav>
      
      <MembershipModal isOpen={showMembership} onClose={() => setShowMembership(false)} />
    </>
  );
}
