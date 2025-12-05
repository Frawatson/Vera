import { Shield, Heart, Crown, Lock } from "lucide-react";

export function Footer() {
  return (
    <footer className="bg-primary text-primary-foreground py-12 md:py-16">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-12">
          <div className="space-y-4">
            <div className="flex items-center gap-2 font-serif text-2xl font-bold text-gold">
              <Shield className="h-6 w-6" />
              Vera
            </div>
            <p className="text-sm text-primary-foreground/70 leading-relaxed">
              The exclusive dating platform focusing on safety, real people, and genuine connections. No fakes, just dates.
            </p>
          </div>
          
          <div>
            <h3 className="font-serif text-lg font-semibold mb-4 text-gold">Platform</h3>
            <ul className="space-y-2 text-sm text-primary-foreground/70">
              <li><a href="#" className="hover:text-white transition-colors">About Us</a></li>
              <li><a href="#" className="hover:text-white transition-colors">Safety Standards</a></li>
              <li><a href="#" className="hover:text-white transition-colors">Success Stories</a></li>
              <li><a href="#" className="hover:text-white transition-colors">Pricing</a></li>
            </ul>
          </div>
          
          <div>
            <h3 className="font-serif text-lg font-semibold mb-4 text-gold">Legal</h3>
            <ul className="space-y-2 text-sm text-primary-foreground/70">
              <li><a href="#" className="hover:text-white transition-colors">Privacy Policy</a></li>
              <li><a href="#" className="hover:text-white transition-colors">Terms of Service</a></li>
              <li><a href="#" className="hover:text-white transition-colors">Cookie Policy</a></li>
              <li><a href="#" className="hover:text-white transition-colors">Safety Guidelines</a></li>
            </ul>
          </div>
          
          <div>
            <h3 className="font-serif text-lg font-semibold mb-4 text-gold">Contact</h3>
            <ul className="space-y-2 text-sm text-primary-foreground/70">
              <li>support@vera.com</li>
              <li>1-800-VERA-SAFE</li>
              <li className="pt-4 flex gap-4">
                {/* Social Icons Placeholder */}
                <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center hover:bg-gold hover:text-primary transition-colors cursor-pointer">
                   <span className="font-bold">fb</span>
                </div>
                <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center hover:bg-gold hover:text-primary transition-colors cursor-pointer">
                   <span className="font-bold">ig</span>
                </div>
                <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center hover:bg-gold hover:text-primary transition-colors cursor-pointer">
                   <span className="font-bold">tw</span>
                </div>
              </li>
            </ul>
          </div>
        </div>
        
        <div className="border-t border-white/10 pt-8 flex flex-col md:flex-row justify-between items-center gap-4 text-xs text-primary-foreground/50">
          <p>© 2025 Vera Dating. All rights reserved.</p>
          <div className="flex gap-2 items-center">
            <Lock className="h-3 w-3" />
            <span>Secure & Encrypted Platform</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
