import { createFileRoute } from '@tanstack/react-router'
import { SiteHeader } from '../components/layout/site-header'
import { HeroSection } from '../components/shared/hero-section'
import { PropertySearch } from "../features/properties/components/PropertySearch/property-search";

function HomePage() {
  return (
   <>
    <SiteHeader />
    <main>
      <HeroSection />
      <PropertySearch />
    </main>
   </>
  )
}

export const Route = createFileRoute('/')({
  component: HomePage,
})