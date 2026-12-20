import CinematicExperience from "@/components/cinematic/CinematicExperience";
import { BRAND } from "@/config/brand";
import { adapters } from "@/lib/adapters";
import { useAsync } from "@/hooks/useAsync";
import { useSeo } from "@/hooks/useSeo";
import { FAQ } from "@/content/support";
import { CtaBand } from "@/components/marketing/blocks";
import { EditorTeaser, FaqSection, FeatureGrid, Hero, PricingTeaser, SocialProof, TemplateCarousel, Testimonials } from "@/components/marketing/home";

export default function Home() {
  const { data: plans } = useAsync(() => adapters.billing.listPlans(), []);
  useSeo({
    title: `${BRAND.name} — photo editor, collage maker & social design studio`,
    path: "",
    jsonLd: [
      { "@context": "https://schema.org", "@type": "Organization", name: BRAND.name, url: BRAND.url, email: BRAND.supportEmail },
      { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) },
    ],
  });
  return (
    <>
      <CinematicExperience />
      <Hero />
      <SocialProof />
      <FeatureGrid />
      <TemplateCarousel />
      <EditorTeaser />
      <Testimonials />
      {plans && <PricingTeaser plans={plans} />}
      <FaqSection />
      <CtaBand />
    </>
  );
}
