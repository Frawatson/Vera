import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Check, Crown, X } from "lucide-react";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";

interface MembershipModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function MembershipModal({ isOpen, onClose }: MembershipModalProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[800px] bg-background p-0 overflow-hidden gap-0 max-h-[90vh] overflow-y-auto" aria-describedby={undefined}>
        <VisuallyHidden>
          <DialogTitle>Vera Premier Membership</DialogTitle>
        </VisuallyHidden>
        <button
          onClick={onClose}
          className="absolute right-3 top-3 z-50 rounded-full bg-white/20 p-2 text-white hover:bg-white/30 transition-colors md:hidden"
          data-testid="button-close-membership-modal"
        >
          <X className="h-5 w-5" />
          <span className="sr-only">Close</span>
        </button>
        <div className="grid grid-cols-1 md:grid-cols-2">
          <div className="bg-primary p-8 pt-14 md:pt-8 text-white flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 font-serif text-2xl font-bold text-gold mb-6">
                <Crown className="h-6 w-6" />
                Vera Premier
              </div>
              <h2 className="text-3xl font-serif font-bold mb-4">Unlock Exclusive Access</h2>
              <p className="text-white/80 mb-8">
                Join the most exclusive community of verified singles. Safety, privacy, and quality guaranteed.
              </p>
              
              <ul className="space-y-4">
                <li className="flex items-center gap-3">
                  <div className="h-6 w-6 rounded-full bg-gold/20 flex items-center justify-center">
                    <Check className="h-3 w-3 text-gold" />
                  </div>
                  <span className="font-medium">Unlimited Daily Connections</span>
                </li>
                <li className="flex items-center gap-3">
                  <div className="h-6 w-6 rounded-full bg-gold/20 flex items-center justify-center">
                    <Check className="h-3 w-3 text-gold" />
                  </div>
                  <span className="font-medium">Priority Access to Mixers</span>
                </li>
                <li className="flex items-center gap-3">
                  <div className="h-6 w-6 rounded-full bg-gold/20 flex items-center justify-center">
                    <Check className="h-3 w-3 text-gold" />
                  </div>
                  <span className="font-medium">Advanced Safety Filters</span>
                </li>
                <li className="flex items-center gap-3">
                  <div className="h-6 w-6 rounded-full bg-gold/20 flex items-center justify-center">
                    <Check className="h-3 w-3 text-gold" />
                  </div>
                  <span className="font-medium">Concierge Support</span>
                </li>
              </ul>
            </div>
            
            <div className="mt-12 pt-8 border-t border-white/10">
              <p className="text-xs text-white/40">
                *Membership requires identity verification and background check clearance.
              </p>
            </div>
          </div>

          <div className="p-8 bg-white">
            <div className="space-y-6">
              <div className="rounded-xl border-2 border-gold bg-gold/5 p-6 relative">
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-gold text-primary text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">
                  Most Popular
                </div>
                <h3 className="font-bold text-lg text-center mb-2">Quarterly Membership</h3>
                <div className="text-center mb-4">
                  <span className="text-4xl font-serif font-bold">$17</span>
                  <span className="text-muted-foreground">/mo</span>
                </div>
                <Button className="w-full bg-gold text-primary hover:bg-gold/90 font-bold">Select Plan</Button>
              </div>

              <div className="rounded-xl border border-border p-6 hover:border-primary/30 transition-colors">
                <h3 className="font-bold text-lg text-center mb-2">Monthly Membership</h3>
                <div className="text-center mb-4">
                  <span className="text-4xl font-serif font-bold">$24</span>
                  <span className="text-muted-foreground">/mo</span>
                </div>
                <Button variant="outline" className="w-full">Select Plan</Button>
              </div>
              
              <div className="text-center">
                 <p className="text-sm text-muted-foreground mb-2">Just want to browse?</p>
                 <Button variant="link" className="text-primary underline" onClick={onClose}>
                   Continue with limited free account
                 </Button>
                 <p className="text-xs text-muted-foreground mt-2">
                   (Limited to 5 connections/day)
                 </p>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
