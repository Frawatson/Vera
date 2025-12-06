import { useState } from "react";
import { Navbar } from "@/components/layout/Navbar";
import { ProfileCard } from "@/components/profile/ProfileCard";
import { useDiscoveryUsers, useCreateConnection, useConnections } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Search, SlidersHorizontal, Users } from "lucide-react";

export default function Discover() {
  const { user } = useAuth();
  const [ageRange, setAgeRange] = useState<[number, number]>([18, 60]);
  
  const { data: users = [], isLoading } = useDiscoveryUsers({
    minAge: ageRange[0],
    maxAge: ageRange[1],
  });
  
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

  const filteredUsers = users.filter(u => u.id !== user?.id);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      
      <main className="container mx-auto px-4 py-8">
        <div className="flex flex-col lg:flex-row gap-8">
          <aside className="lg:w-72 shrink-0">
            <Card className="sticky top-24">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <SlidersHorizontal className="h-5 w-5" />
                  Filters
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-4">
                  <Label className="text-sm font-medium">Age Range</Label>
                  <div className="pt-2">
                    <Slider
                      value={ageRange}
                      onValueChange={(value) => setAgeRange(value as [number, number])}
                      min={18}
                      max={80}
                      step={1}
                      className="w-full"
                      data-testid="slider-age-range"
                    />
                    <div className="flex justify-between text-sm text-muted-foreground mt-2">
                      <span>{ageRange[0]}</span>
                      <span>{ageRange[1]}</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </aside>

          <div className="flex-1">
            <div className="flex items-center gap-4 mb-8">
              <div className="p-3 bg-primary/10 rounded-full">
                <Users className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h1 className="font-serif text-3xl font-bold text-primary">Discover</h1>
                <p className="text-muted-foreground">Find your perfect match</p>
              </div>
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
          </div>
        </div>
      </main>
    </div>
  );
}
