import { useState } from "react";
import { Navbar } from "@/components/layout/Navbar";
import { ProfileCard } from "@/components/profile/ProfileCard";
import { useDiscoveryUsers, useCreateConnection, useConnections } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, Users, SlidersHorizontal } from "lucide-react";

export default function Discover() {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  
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
    createConnection.mutate({
      requesterId: user.id,
      receiverId: userId,
      status: "pending",
    });
  };

  const filteredUsers = users.filter(u => {
    if (u.id === user?.id) return false;
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      const matchesName = u.name?.toLowerCase().includes(query);
      const matchesLocation = u.location?.toLowerCase().includes(query);
      const matchesInterests = u.interests?.some(i => i.toLowerCase().includes(query));
      return matchesName || matchesLocation || matchesInterests;
    }
    return true;
  });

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
          <Button variant="outline" className="flex items-center gap-2" data-testid="button-filters">
            <SlidersHorizontal className="h-4 w-4" />
            Filters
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
    </div>
  );
}
