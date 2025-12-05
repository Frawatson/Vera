import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { ProfileCard } from "@/components/profile/ProfileCard";
import { USERS } from "@/lib/mock-data";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, SlidersHorizontal, MessageSquarePlus } from "lucide-react";
import { ReviewModal } from "@/components/reviews/ReviewModal";
import { MembershipModal } from "@/components/membership/MembershipModal";
import { useState } from "react";

export default function Discover() {
  const [isReviewOpen, setIsReviewOpen] = useState(false);
  const [isMembershipOpen, setIsMembershipOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState("Sarah");

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar />
      <main className="flex-grow py-12">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row justify-between items-center mb-12 gap-6">
            <div>
              <h1 className="font-serif text-4xl font-bold text-primary mb-2">Discover</h1>
              <p className="text-muted-foreground">Connect with verified members near you.</p>
            </div>
            
            <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
              <div className="relative flex-grow md:w-80">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Search by interest or location..." className="pl-10 bg-white" />
              </div>
              <Button variant="outline" className="gap-2">
                <SlidersHorizontal className="h-4 w-4" />
                Filters
              </Button>
              <Button 
                className="gap-2 bg-secondary text-primary hover:bg-primary hover:text-white"
                onClick={() => {
                  setSelectedUser("James");
                  setIsReviewOpen(true);
                }}
              >
                <MessageSquarePlus className="h-4 w-4" />
                Demo Review
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {USERS.map((user) => (
              <div key={user.id} className="h-full">
                 <ProfileCard user={user} />
              </div>
            ))}
            {/* Duplicate for demo density */}
            {USERS.map((user) => (
              <div key={`dup-${user.id}`} className="h-full">
                <ProfileCard user={{...user, id: user.id + 100}} />
              </div>
            ))}
          </div>
          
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
        userName={selectedUser} 
      />
      
      <MembershipModal
        isOpen={isMembershipOpen}
        onClose={() => setIsMembershipOpen(false)}
      />
    </div>
  );
}
