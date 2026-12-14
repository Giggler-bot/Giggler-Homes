import {
  ArrowRight,
  Search,
  FileText,
  MessageCircle,
  Globe2,
} from "lucide-react";

const steps = [
  {
    number: "01",
    icon: Search,
    title: "Discover properties",
    description:
      "Browse curated property listings with clear details, photos and useful information to help you find the right place.",
  },
  {
    number: "02",
    icon: FileText,
    title: "Explore the details",
    description:
      "Review property features, locations and available information before deciding which properties interest you.",
  },
  {
    number: "03",
    icon: MessageCircle,
    title: "Connect with the owner or agent",
    description:
      "Take the next step by contacting the property owner or agent directly to make your inquiry.",
  },
];

export function HowItWorks() {
  return (
    <section className="bg-white py-16 sm:py-20 lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <div className="mb-10 max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-widest text-brand-mint">
            Practical way of use
          </p>

          <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-brand-primary sm:text-3xl">
            How Giggler Homes Works
          </h2>

          <p className="mt-2 text-sm leading-relaxed text-gray-500 sm:text-base">
            A simple, practical process built specifically for high-trust real
            estate in Ghana.
          </p>
        </div>

        {/* Section Content */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch lg:gap-10">
          {/* Home Seekers */}
          <div className="lg:col-span-7">
            <p className="mb-4 text-[11px] font-bold uppercase tracking-widest text-brand-secondary">
              For home seekers
            </p>
            <div className="space-y-3">
              {steps.map((step) => {
                const Icon = step.icon;

                return (
                  <article
                    key={step.number}
                    className="group flex items-start gap-4 rounded-2xl border border-gray-100 
                    bg-gray-50 p-4 transition-all duration-300 hover:-translate-y-0.5 
                    hover:border-brand-mint/40 hover:bg-white hover:shadow-md sm:gap-5 sm:p-5"
                  >
                    <div
                      className="flex h-10 w-10 shrink-0 items-center justify-center 
                    rounded-xl bg-brand-primary text-brand-mint transition-colors 
                    duration-300 group-hover:bg-brand-secondary"
                    >
                      <span className="text-xs font-extrabold">
                        {step.number}
                      </span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <Icon
                          size={16}
                          className="shrink-0 text-brand-secondary"
                        />

                        <h3 className="text-sm font-bold text-brand-primary sm:text-base">
                          {step.title}
                        </h3>
                      </div>

                      <p className="mt-2 text-xs leading-relaxed text-gray-500 sm:text-sm">
                        {step.description}
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>

          {/* Property Owners & Developers */}
          <div className="lg:col-span-5">
            <p className="mb-4 text-[11px] font-bold uppercase tracking-widest text-brand-secondary">
              For owners & developers
            </p>
            <div
              className="relative flex h-full min-h-85 flex-col overflow-hidden 
            rounded-2xl bg-linear-to-br from-brand-primary 
            via-[#24106F] to-[#30218D] p-6 text-white shadow-xl shadow-brand-primary/10 sm:p-8"
            >
              {/* Decorative Accent */}
              <div
                className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 
               rounded-full bg-brand-mint/10 blur-3xl"
              />

              <div className="relative">
                <span className="inline-flex items-center gap-2 rounded-full border border-brand-mint/20 bg-brand-mint/10 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-brand-mint">
                  <span className="h-1.5 w-1.5 rounded-full bg-brand-mint" />
                  List with us
                </span>

                <h3 className="mt-5 max-w-sm text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl">
                  Reach serious buyers across Ghana and the diaspora.
                </h3>

                <p className="mt-4 max-w-md text-sm leading-relaxed text-white/70">
                  Give your property visibility among people actively exploring
                  real estate opportunities. Connect with prospective buyers and
                  tenants through Giggler Homes.
                </p>
              </div>

              <div className="relative mt-auto pt-8">
                <div className="mb-5 border-t border-white/15 pt-5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-mint/10 text-brand-mint">
                      <Globe2 size={23} />
                    </div>

                    <div>
                      <p className="text-lg font-extrabold text-brand-mint">
                        Ghana + Diaspora
                      </p>
                      <p className="text-xs text-white/60">
                        A wider audience for your property
                      </p>
                    </div>
                  </div>
                </div>

                <a
                  href="#list-property"
                  className="group flex w-full items-center justify-center gap-2 rounded-full bg-brand-mint px-5 py-3.5 text-sm font-bold text-brand-primary transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#00c99a] hover:shadow-lg hover:shadow-brand-mint/20"
                >
                  List Your Property Now
                  <ArrowRight
                    size={17}
                    className="transition-transform duration-300 group-hover:translate-x-1"
                  />
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
