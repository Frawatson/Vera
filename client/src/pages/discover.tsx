import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { ProfileCard } from "@/components/profile/ProfileCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, SlidersHorizontal, MessageSquarePlus, X } from "lucide-react";
import { ReviewModal } from "@/components/reviews/ReviewModal";
import { MembershipModal } from "@/components/membership/MembershipModal";
import { useState, useMemo } from "react";
import { useToast } from "@/hooks/use-toast";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuCheckboxItem,
  DropdownMenuTrigger,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { useDiscoveryUsers, useCreateConnection, useConnections } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";

export default function Discover() {
  const [isReviewOpen, setIsReviewOpen] = useState(false);
  const [isMembershipOpen, setIsMembershipOpen] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const { toast } = useToast();
  const { user, isLoading: authLoading } = useAuth();
  const currentUserId = user?.id;

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState("");
  const [filters, setFilters] = useState({
    premierOnly: false,
    verifiedOnly: false,
    minRating: 0,
  });

  // Fetch discovery users (already ranked by algorithm) and connections from API
  const { data: discoveryUsers = [], isLoading } = useDiscoveryUsers();
  const { data: connections = [] } = useConnections(currentUserId);
  const createConnection = useCreateConnection();
  
  // Wait for auth to load before rendering
  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-pulse text-muted-foreground">Loading...</div>
      </div>
    );
  }

  // Get connection status for a user
  const getConnectionStatus = (userId: string): "none" | "pending" | "accepted" | "rejected" => {
    const connection = connections.find(
      c => (c.requesterId === currentUserId && c.receiverId === userId) ||
           (c.receiverId === currentUserId && c.requesterId === userId)
    );
    if (!connection) return "none";
    return connection.status as "pending" | "accepted" | "rejected";
  };

  // Apply client-side search/filters (discovery users are already ranked by algorithm)
  const filteredUsers = useMemo(() => {
    return discoveryUsers.filter(user => {
      const query = searchQuery.toLowerCase();
      const matchesSearch = !searchQuery || 
        (user.name?.toLowerCase().includes(query)) ||
        (user.location?.toLowerCase().includes(query)) ||
        (user.interests?.some(i => i?.toLowerCase().includes(query))) ||
        (user.bio?.toLowerCase().includes(query));

      const matchesPremier = filters.premierOnly ? user.isPremier : true;
      const matchesVerified = filters.verifiedOnly ? user.verified : true;
      const matchesRating = (user.safetyRating || 0) >= filters.minRating;

      return matchesSearch && matchesPremier && matchesVerified && matchesRating;
    });
  }, [searchQuery, filters, discoveryUsers]);

  const handleConnect = (userId: string) => {
    if (!currentUserId) return;
    createConnection.mutate(
      {
        requesterId: currentUserId,
        receiverId: userId,
        status: "pending",
      },
      {
        onSuccess: () => {
          toast({
            title: "Connection Request Sent",
            description: "If they accept, you'll be able to chat safely.",
            duration: 3000,
          });
        },
        onError: () => {
          toast({
            variant: "destructive",
            title: "Error",
            description: "Failed to send connection request. Please try again.",
            duration: 3000,
          });
        },
      }
    );
  };

  const activeFilterCount = 
    (filters.premierOnly ? 1 : 0) + 
    (filters.verifiedOnly ? 1 : 0) + 
    (filters.minRating > 0 ? 1 : 0);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar />
      <main className="flex-grow py-12">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row justify-between items-center mb-12 gap-6">
            <div>
              <h1 className="font-serif text-4xl font-bold text-primary mb-2">Discover</h1>
              <p className="text-muted-foreground">
                Showing {filteredUsers.length} verified members near you.
              </p>
            </div>
            
            <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
              <div className="relative flex-grow md:w-80">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input 
                  placeholder="Search by interest, name, or city..." 
                  className="pl-10 bg-white" 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                {searchQuery && (
                  <button 
                    onClick={() => setSearchQuery("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-primary"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" className="gap-2 relative">
                    <SlidersHorizontal className="h-4 w-4" />
                    Filters
                    {activeFilterCount > 0 && (
                      <Badge variant="secondary" className="absolute -top-2 -right-2 h-5 w-5 p-0 flex items-center justify-center rounded-full bg-primary text-gold text-[10px]">
                        {activeFilterCount}
                      </Badge>
                    )}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel>Filter Profiles</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuCheckboxItem
                    checked={filters.premierOnly}
                    onCheckedChange={(checked) => setFilters(prev => ({...prev, premierOnly: checked}))}
                  >
                    Premier Members Only
                  </DropdownMenuCheckboxItem>
                  <DropdownMenuCheckboxItem
                    checked={filters.verifiedOnly}
                    onCheckedChange={(checked) => setFilters(prev => ({...prev, verifiedOnly: checked}))}
                  >
                    Verified Identity Only
                  </DropdownMenuCheckboxItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuLabel>Safety Rating</DropdownMenuLabel>
                  <DropdownMenuCheckboxItem
                    checked={filters.minRating === 4.9}
                    onCheckedChange={(checked) => setFilters(prev => ({...prev, minRating: checked ? 4.9 : 0}))}
                  >
                    4.9+ Safety Score
                  </DropdownMenuCheckboxItem>
                </DropdownMenuContent>
              </DropdownMenu>

              <Button 
                className="gap-2 bg-secondary text-primary hover:bg-primary hover:text-white"
                onClick={() => {
                  setSelectedUserId("user-sarah");
                  setIsReviewOpen(true);
                }}
                data-testid="button-demo-review"
              >
                <MessageSquarePlus className="h-4 w-4" />
                Demo Review
              </Button>
            </div>
          </div>

          {isLoading ? (
            <div className="text-center py-20">
              <p className="text-xl text-muted-foreground">Loading profiles...</p>
            </div>
          ) : filteredUsers.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
              {filteredUsers.map((profileUser) => (
                <div key={profileUser.id} className="h-full">
                   <ProfileCard 
                     user={profileUser} 
                     onConnect={handleConnect}
                     connectionStatus={getConnectionStatus(profileUser.id)}
                   />
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-20">
              <p className="text-xl text-muted-foreground mb-4">No profiles match your search.</p>
              <Button 
                variant="link" 
                onClick={() => {
                  setSearchQuery("");
                  setFilters({ premierOnly: false, verifiedOnly: false, minRating: 0 });
                }}
                data-testid="button-clear-filters"
              >
                Clear all filters
              </Button>
            </div>
          )}
          
          <div className="mt-16 text-center">
            <p className="text-muted-foreground mb-4">You've reached the end of your daily recommendations.</p>
            <Button 
              variant="outline" 
              className="border-primary text-primary"
              onClick={() => setIsMembershipOpen(true)}
            >
              View More Profiles (Premium)
            </Button>
          </div>
        </div>
      </main>
      <Footer />
      
      <ReviewModal 
        isOpen={isReviewOpen} 
        onClose={() => setIsReviewOpen(false)} 
        userId={selectedUserId || ""}
      />
      
      <MembershipModal
        isOpen={isMembershipOpen}
        onClose={() => setIsMembershipOpen(false)}
      />
    </div>
  );
}
