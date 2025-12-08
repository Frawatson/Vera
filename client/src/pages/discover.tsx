import { useState } from "react";
import { Navbar } from "@/components/layout/Navbar";
import { ProfileCard } from "@/components/profile/ProfileCard";
import { useDiscoveryUsers, useCreateConnection, useConnections } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, Users, SlidersHorizontal, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function Discover() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [ageRange, setAgeRange] = useState<[number, number]>([18, 65]);
  const [genderFilter, setGenderFilter] = useState<string>("all");
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  
  const { data: users = [], isLoading } = useDiscoveryUsers();
  
  const { data: connections = [] } = useConnections(user?.id, undefined);
  const createConnection = useCreateConnection();

  const getConnectionStatus = (userId: string) => {
    const connection = connections.find(
      (c) => c.requesterId === userId || c.receiverId === userId
    );
    return connection?.status as "none" | "pending" | "accepted" | "rejected" || "none";
  };

  const handleConnect = (userId: string) => {
    if (!user?.id) return;
    const targetUser = users.find(u => u.id === userId);
    const targetName = targetUser?.name || "this person";
    createConnection.mutate({
      requesterId: user.id,
      receiverId: userId,
      status: "pending",
    }, {
      onSuccess: () => {
        toast({
          title: "Connection Request Sent!",
          description: `Your request to connect with ${targetName} has been sent. They'll be notified when they log in.`,
        });
      },
      onError: () => {
        toast({
          variant: "destructive",
          title: "Failed to send request",
          description: "Please try again later.",
        });
      }
    });
  };

  const filteredUsers = users.filter(u => {
    if (u.id === user?.id) return false;
    
    // Search query filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      const matchesName = u.name?.toLowerCase().includes(query);
      const matchesLocation = u.location?.toLowerCase().includes(query);
      const matchesInterests = u.interests?.some(i => i.toLowerCase().includes(query));
      if (!(matchesName || matchesLocation || matchesInterests)) return false;
    }
    
    // Age filter
    if (u.age) {
      if (u.age < ageRange[0] || u.age > ageRange[1]) return false;
    }
    
    // Gender filter
    if (genderFilter !== "all" && u.gender) {
      if (u.gender !== genderFilter) return false;
    }
    
    // Verified only filter
    if (verifiedOnly && !u.verified) return false;
    
    return true;
  });
  
  const hasActiveFilters = ageRange[0] !== 18 || ageRange[1] !== 65 || genderFilter !== "all" || verifiedOnly;
  
  const resetFilters = () => {
    setAgeRange([18, 65]);
    setGenderFilter("all");
    setVerifiedOnly(false);
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      
      <main className="container mx-auto px-4 py-8">
        <div className="flex items-center gap-4 mb-8">
          <div className="p-3 bg-primary/10 rounded-full">
            <Users className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1 className="font-serif text-3xl font-bold text-primary">Discover</h1>
            <p className="text-muted-foreground">Find your perfect match</p>
          </div>
        </div>

        <div className="flex gap-3 mb-8">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by interest, name, or city..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
              data-testid="input-search"
            />
          </div>
          <Button 
            variant="outline" 
            className={`flex items-center gap-2 ${hasActiveFilters ? 'border-gold text-gold' : ''}`}
            onClick={() => setShowFilters(true)}
            data-testid="button-filters"
          >
            <SlidersHorizontal className="h-4 w-4" />
            Filters
            {hasActiveFilters && (
              <span className="h-2 w-2 rounded-full bg-gold" />
            )}
          </Button>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <div className="animate-pulse text-muted-foreground">Loading profiles...</div>
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <Search className="h-16 w-16 text-muted-foreground/50 mb-4" />
            <h3 className="text-xl font-semibold mb-2">No matches found</h3>
            <p className="text-muted-foreground max-w-md">
              Try adjusting your filters to discover more profiles
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredUsers.map((profile) => (
              <ProfileCard
                key={profile.id}
                user={profile}
                onConnect={handleConnect}
                connectionStatus={getConnectionStatus(profile.id)}
              />
            ))}
          </div>
        )}
      </main>
      
      {/* Filters Dialog */}
      <Dialog open={showFilters} onOpenChange={setShowFilters}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-serif">Filter Profiles</DialogTitle>
          </DialogHeader>
          
          <div className="space-y-6 py-4">
            {/* Age Range */}
            <div className="space-y-3">
              <Label>Age Range: {ageRange[0]} - {ageRange[1]}</Label>
              <div className="flex gap-4 items-center">
                <span className="text-sm text-muted-foreground w-8">18</span>
                <Slider
                  value={ageRange}
                  onValueChange={(value) => setAgeRange(value as [number, number])}
                  min={18}
                  max={65}
                  step={1}
                  className="flex-1"
                  data-testid="slider-age-range"
                />
                <span className="text-sm text-muted-foreground w-8">65+</span>
              </div>
            </div>
            
            {/* Gender Filter */}
            <div className="space-y-3">
              <Label>Show me</Label>
              <Select value={genderFilter} onValueChange={setGenderFilter}>
                <SelectTrigger data-testid="select-gender">
                  <SelectValue placeholder="Everyone" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Everyone</SelectItem>
                  <SelectItem value="female">Women</SelectItem>
                  <SelectItem value="male">Men</SelectItem>
                  <SelectItem value="non-binary">Non-binary</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            {/* Verified Only */}
            <div className="flex items-center justify-between">
              <Label htmlFor="verified-only">Verified profiles only</Label>
              <button
                id="verified-only"
                role="switch"
                aria-checked={verifiedOnly}
                onClick={() => setVerifiedOnly(!verifiedOnly)}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  verifiedOnly ? 'bg-gold' : 'bg-muted'
                }`}
                data-testid="switch-verified-only"
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    verifiedOnly ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>
          
          <DialogFooter className="flex gap-2 sm:gap-0">
            <Button variant="outline" onClick={resetFilters} data-testid="button-reset-filters">
              Reset
            </Button>
            <Button onClick={() => setShowFilters(false)} className="bg-gold text-primary hover:bg-gold/90" data-testid="button-apply-filters">
              Apply Filters
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
