
import { useEffect } from "react";
import PageLayout from "@/components/layout/PageLayout";
import HeroSection from "@/components/home/HeroSection";
import FeaturedProducts from "@/components/home/FeaturedProducts";
import AboutSection from "@/components/home/AboutSection";
import ContactSection from "@/components/home/ContactSection";
import { usePageMeta } from "@/hooks/usePageMeta";

const Index = () => {
  usePageMeta({ title: "Lake Victoria Aquaculture Limited - Fresh Tilapia & Fish from Kenya", description: "Fresh tilapia and fish farmed on Lake Victoria, delivered across Kenya. Order online from Lake Victoria Aquaculture Limited for homes, hotels and restaurants." });
  // Scroll to top on page load
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <PageLayout>
      <HeroSection />
      <FeaturedProducts />
      <AboutSection />
      <ContactSection />
    </PageLayout>
  );
};

export default Index;
