import { Shield, UserCheck, Star, Lock } from "lucide-react";
import { motion } from "framer-motion";
import shieldIcon from "@assets/generated_images/3d_gold_shield_icon_for_safety.png";
import starIcon from "@assets/generated_images/3d_star_badge_for_exclusivity.png";

export function Features() {
  const features = [
    {
      icon: Shield,
      image: shieldIcon,
      title: "Zero Tolerance Safety",
      description: "Rigorous screening for criminal history. We remove predators and strictly enforce our safety standards."
    },
    {
      icon: UserCheck,
      image: null, // Use icon fallback
      title: "Verified Humans Only",
      description: "Every account is identity-verified. No bots, no catfishing, no fake profiles. Just real people."
    },
    {
      icon: Star,
      image: starIcon,
      title: "Reputation System",
      description: "Community-driven accountability. Members rate their dates on safety and behavior to maintain a trusted community."
    },
    {
      icon: Lock,
      image: null,
      title: "Exclusive Events",
      description: "Access premier in-person mixers and events curated for our members to meet in safe, public settings."
    }
  ];

  return (
    <section className="py-24 bg-background">
      <div className="container mx-auto px-4">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <h2 className="font-serif text-4xl md:text-5xl font-bold text-primary mb-6">
            Dating Without the <span className="text-gold italic">Doubt</span>
          </h2>
          <p className="text-lg text-muted-foreground">
            We've reimagined online dating by prioritizing your safety and experience above all else.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {features.map((feature, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              viewport={{ once: true }}
              className="group relative p-8 rounded-2xl bg-white border border-border shadow-sm hover:shadow-xl hover:border-gold/30 transition-all duration-300"
            >
              <div className="mb-6 h-16 w-16 flex items-center justify-center rounded-xl bg-secondary text-primary group-hover:bg-primary group-hover:text-gold transition-colors">
                {feature.image ? (
                  <img src={feature.image} alt={feature.title} className="w-full h-full object-contain p-1" />
                ) : (
                  <feature.icon className="h-8 w-8" />
                )}
              </div>
              <h3 className="font-serif text-xl font-bold text-primary mb-3">
                {feature.title}
              </h3>
              <p className="text-muted-foreground leading-relaxed">
                {feature.description}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
