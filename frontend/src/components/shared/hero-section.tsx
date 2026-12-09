
import { ArrowRight, CheckCircle2 } from 'lucide-react'

export function HeroSection() {
  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-surface to-white pb-20 pt-10 sm:pt-14 lg:pb-28 lg:pt-16">
      <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:px-8">
        {/* Hero content */}
        <div className="z-10 space-y-7 lg:col-span-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-brand-mint/40 bg-white px-3.5 py-1.5 text-[11px] font-extrabold uppercase tracking-wider text-brand-secondary shadow-sm">
            <span className="h-2 w-2 rounded-full bg-brand-mint" />
            Ghana's Premier Property Platform
          </div>

          <h1 className="text-4xl font-extrabold leading-[1.12] tracking-tight text-brand-primary sm:text-5xl lg:text-6xl">
            Find a place that feels{' '}
            <span className="bg-gradient-to-r from-brand-primary via-brand-secondary to-[#3D14B3] bg-clip-text text-transparent">
              like yours.
            </span>
          </h1>

          <p className="max-w-xl text-lg leading-relaxed text-gray-500 sm:text-xl">
            Discover homes and properties worth calling your own, curated
            across prime neighborhoods in Ghana.
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <a
              href="#properties"
              className="inline-flex items-center gap-2.5 rounded-full bg-brand-mint px-7 py-3.5 text-base font-bold text-brand-primary shadow-lg shadow-brand-mint/20 transition-all hover:-translate-y-0.5 hover:bg-[#00c99a]"
            >
              Explore Properties
              <ArrowRight size={17} strokeWidth={2.5} />
            </a>

            <a
              href="#list-property"
              className="inline-flex items-center rounded-full border-2 border-brand-primary px-7 py-3.5 text-base font-bold text-brand-primary transition-all hover:bg-brand-primary hover:text-white"
            >
              List Your Property
            </a>
          </div>

          <div className="flex items-center gap-3 pt-3 text-xs font-medium text-gray-500 sm:text-sm">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-brand-mint" />
            <span>
              Explore property opportunities across Ghana's major cities.
            </span>
          </div>
        </div>

        {/* Architectural showcase */}
        <div className="relative lg:col-span-6">
          <div className="group relative overflow-hidden rounded-3xl border-4 border-white shadow-2xl">
            <img
              src="https://lh3.googleusercontent.com/aida-public/AB6AXuC5jPp4GCo8CwjPmh3sB3i9pjHkPbx8dpPnkH6lFdEhqXuCGadwdE-13v6lkUguGNroR4PrlyBCVlxiUud_PPaijmX8VgFr2D8nuSND9LKlTzqW1rT38tDjsBYAzNlIwblohpL1l2M5HnAz0tfw9sDro6CONKCuVKMy6snML8k4fdbcmvMeNDGv0ACkkZmC37M_F2iQ7ZgeE6w5CSPjSHwKpPDXPB2VsvBoNJC-5a_Y"
              alt="Modern architectural residence"
              className="h-[360px] w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105 sm:h-[460px] lg:h-[520px]"
            />

            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-brand-primary/80 via-transparent to-black/20" />

            <div className="absolute left-5 top-5 flex items-center gap-2 rounded-full bg-white/95 px-3.5 py-1.5 shadow-md backdrop-blur-md">
              <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-emerald-500" />
              <span className="text-xs font-bold tracking-tight text-brand-primary">
                Discover Ghana
              </span>
            </div>

            <div className="absolute bottom-5 left-5 right-5 rounded-2xl border border-white/10 bg-brand-primary/90 p-4 text-white shadow-xl backdrop-blur-md sm:p-5">
              <span className="text-xs font-semibold uppercase tracking-wider text-brand-mint">
                Find Your Next Home
              </span>

              <h2 className="mt-1 text-lg font-bold text-white sm:text-xl">
                A place to call yours.
              </h2>

              <p className="mt-1 text-sm text-white/75">
                Explore homes, apartments and more across Ghana.
              </p>
            </div>
          </div>

          <div className="pointer-events-none absolute -bottom-6 -right-6 -z-10 h-72 w-72 rounded-full bg-brand-mint/20 blur-3xl" />
        </div>
      </div>
    </section>
  )
}
