import { useState, useEffect } from "react";
import { Link } from "@tanstack/react-router";
import { Menu, X } from "lucide-react";

import { ButtonStyles } from "../ui/button";

const navigation = [
  { label: "Buy", href: "#properties" },
  { label: "Rent", href: "#properties" },
  { label: "Explore Locations", href: "#locations" },
  { label: "List Property", href: "#list-property" },
  {label: "Agencies", href: "#agencies"},
  {label: "Agents", href: "#agents"},
];

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!menuOpen) return;

    const previousOverflow = document.body.style.overflow;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    };

    document.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [menuOpen]);

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-gray-100 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-primary text-brand-mint">
              <span className="text-xl font-extrabold">G</span>
            </div>

            <div>
              <p className="text-xl font-extrabold leading-none tracking-tight text-brand-primary">
                Giggler <span className="text-brand-mint">Homes</span>
              </p>

              <p className="mt-1 text-[10px] font-bold uppercase tracking-widest text-gray-500">
                Properties Ghana
              </p>
            </div>
          </Link>

          <nav className="hidden items-center gap-9 md:flex">
            {navigation.map((item) => (
              <a
                key={item.label}
                href={item.href}
                className="relative py-2 text-sm font-semibold text-brand-primary after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:origin-left after:scale-x-0 after:bg-brand-mint after:transition-transform hover:after:scale-x-100"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="hidden items-center gap-5 md:flex">
            <Link
              to="/"
              className="text-sm font-bold text-brand-primary transition-colors hover:text-brand-secondary"
            >
              Sign In
            </Link>

            <a
              href="#list-property"
              className={ButtonStyles({
                variant: "secondary",
                size: "md",
              })}
            >
              Get Started
            </a>
          </div>

          <button
            type="button"
            aria-label={
              menuOpen ? "Close navigation menu" : "Open navigation menu"
            }
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
            onClick={() => setMenuOpen((open) => !open)}
            className="flex size-10 items-center justify-center rounded-xl text-brand-primary transition-colors hover:bg-surface md:hidden"
          >
            {menuOpen ? <X size={23} /> : <Menu size={23} />}
          </button>
        </div>
      </header>

      {menuOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={() => setMenuOpen(false)}
            className="absolute inset-0 bg-brand-primary/50 backdrop-blur-sm"
          />

          <nav 
          id="mobile-navigation"
          arial-label="Mobile navigation"
          className="absolute right-0 top-0 flex h-full w-[82%] max-w-85 flex-col bg-white px-6 pb-8 pt-24 shadow-2xl">
            <div className="flex flex-col gap-2">
              {navigation.map((item) => (
                <a
                  key={item.label}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className="rounded-xl px-4 py-3.5 text-sm font-semibold text-brand-primary transition-colors hover:bg-surface"
                >
                  {item.label}
                </a>
              ))}
            </div>

            <div className="mt-auto flex flex-col gap-3 border-t border-gray-100 pt-6">
              <Link
                to="/"
                onClick={() => setMenuOpen(false)}
                className={ButtonStyles({
                  variant: "outline",
                  size: "md",
                  className: "w-full",
                })}
              >
                Sign In
              </Link>

              <a
                href="#list-property"
                onClick={() => setMenuOpen(false)}
                className={ButtonStyles({
                  variant: "secondary",
                  size: "md",
                  className: "w-full",
                })}
              >
                Get Started
              </a>
            </div>
          </nav>
        </div>
      )}
    </>
  );
}
