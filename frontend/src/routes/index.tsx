import { createFileRoute } from '@tanstack/react-router'
import { SiteHeader } from '../components/layout/site-header'
import { HeroSection } from '../components/shared/hero-section'
import { PropertySearch } from "../features/properties/components/PropertySearch/property-search";
import { FeaturedProperties } from "../components/FeaturedProperties/featured-properties";


function HomePage() {
  return (
   <>
    <SiteHeader />
    <main>
      <HeroSection />
      <PropertySearch />
      <FeaturedProperties />
    </main>
   </>
  )
}

export const Route = createFileRoute('/')({
  component: HomePage,
})