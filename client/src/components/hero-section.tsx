import { ArrowRight, PawPrint, ShoppingBag } from "lucide-react";
import PetIllustration from "./pet-illustration";

export default function HeroSection() {
  return (
    <section id="home">
      <div className="hero-inner">
        <div className="hero-copy">
          <p className="eyebrow"><PawPrint size={17} fill="currentColor" /> Personalized pet care</p>
          <h1>Happy pets,<br /><em>made simple.</em></h1>
          <p className="intro">Get care tips tailored to your pet, find everyday essentials, and learn new tricks together.</p>
          <div className="hero-actions">
            <a href="#profile">Create pet profile <ArrowRight size={19} /></a>
            <a href="#products"><ShoppingBag size={18} /> Explore shop</a>
          </div>
        </div>
        <PetIllustration />
      </div>
      <svg className="wave" viewBox="0 0 1440 64" preserveAspectRatio="none" aria-hidden="true">
        <path fill="currentColor" d="M0 22Q210 74 508 32T1020 29T1440 18V65H0Z"/>
      </svg>
    </section>
  );
}
