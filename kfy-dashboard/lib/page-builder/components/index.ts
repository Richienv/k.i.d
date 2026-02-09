import { NavbarMinimal } from "./navbar-minimal"
import { HeroGradient } from "./hero-gradient"
import { HeroSplit } from "./hero-split"
import { FeaturesGrid } from "./features-grid"
import { FeaturesAlternate } from "./features-alternate"
import { PricingSimple } from "./pricing-simple"
import { CtaBanner } from "./cta-banner"
import { CtaCentered } from "./cta-centered"
import { TestimonialsGrid } from "./testimonials-grid"
import { LeadCaptureForm } from "./lead-capture-form"
import { FooterSimple } from "./footer-simple"
import { SectionDivider } from "./section-divider"
import { WhatsappButton } from "./whatsapp-button"
import { SocialProof } from "./social-proof"
import { TwentyFirstFallback } from "./twenty-first-fallback"
import { PrimitiveHeading, PrimitiveParagraph, PrimitiveButton, PrimitiveImage, PrimitiveSpacer, PrimitiveDivider } from "./primitives"

export const componentRenderers: Record<string, React.ComponentType<any>> = {
  "navbar-minimal": NavbarMinimal,
  "hero-gradient": HeroGradient,
  "hero-split": HeroSplit,
  "features-grid": FeaturesGrid,
  "features-alternate": FeaturesAlternate,
  "pricing-simple": PricingSimple,
  "cta-banner": CtaBanner,
  "cta-centered": CtaCentered,
  "testimonials-grid": TestimonialsGrid,
  "lead-capture-form": LeadCaptureForm,
  "footer-simple": FooterSimple,
  "section-divider": SectionDivider,
  "whatsapp-button": WhatsappButton,
  "social-proof": SocialProof,
  // Primitives
  "primitive-heading": PrimitiveHeading,
  "primitive-paragraph": PrimitiveParagraph,
  "primitive-button": PrimitiveButton,
  "primitive-image": PrimitiveImage,
  "primitive-spacer": PrimitiveSpacer,
  "primitive-divider": PrimitiveDivider,
}
