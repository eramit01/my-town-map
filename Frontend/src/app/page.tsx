import { BrowseByCategorySection } from '@/features/categories';
import { HeroSection } from '@/features/hero';
import { OurPartnersSection } from '@/features/partners';
import { HomepagePropertySections } from '@/features/properties';

export default function HomePage() {
  return (
    <main className="flex flex-col">
      <HeroSection />
      <BrowseByCategorySection />
      <OurPartnersSection />
      <HomepagePropertySections />
    </main>
  );
}
