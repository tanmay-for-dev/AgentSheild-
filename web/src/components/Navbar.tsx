import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { RoutePath } from '../types/security';

interface NavbarProps {
  activeRoute: RoutePath;
  onNavigate: (route: RoutePath, hash?: string) => void;
}

export function FlowerRootLogo({ size = 24 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <circle cx="12" cy="5.5" r="2.75" stroke="#18181B" strokeWidth="1.5" />
      <circle cx="18.18" cy="10" r="2.75" stroke="#18181B" strokeWidth="1.5" />
      <circle cx="15.82" cy="17.25" r="2.75" stroke="#18181B" strokeWidth="1.5" />
      <circle cx="8.18" cy="17.25" r="2.75" stroke="#18181B" strokeWidth="1.5" />
      <circle cx="5.82" cy="10" r="2.75" stroke="#18181B" strokeWidth="1.5" />
      <circle cx="12" cy="12" r="2.25" fill="#005D42" />
    </svg>
  );
}

export const Navbar: React.FC<NavbarProps> = ({ activeRoute, onNavigate }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const go = (route: RoutePath, hash?: string) => {
    setMobileMenuOpen(false);
    onNavigate(route, hash);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-zinc-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3 sm:gap-8">
        {/* Zone 1: Single-element Brand Wordmark */}
        <button
          type="button"
          onClick={() => go('/')}
          className="inline-flex items-center gap-2.5 text-zinc-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005D42] rounded-sm cursor-pointer"
        >
          <FlowerRootLogo size={24} />
          <span className="text-[18px] font-semibold tracking-tight text-zinc-900">
            FlowerRoot
          </span>
        </button>

        {/* Zone 2: Clean single-line Navigation Links */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-8">
          <button
            type="button"
            onClick={() => go('/how-it-works')}
            aria-current={activeRoute === '/how-it-works' ? 'page' : undefined}
            className={`text-[14px] font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
              activeRoute === '/how-it-works'
                ? 'text-zinc-900 underline underline-offset-8 decoration-[#005D42] decoration-2'
                : 'text-zinc-600 hover:text-zinc-900'
            }`}
          >
            How It Works
          </button>
          <button
            type="button"
            onClick={() => go('/playground')}
            aria-current={activeRoute === '/playground' ? 'page' : undefined}
            className={`text-[14px] font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
              activeRoute === '/playground'
                ? 'text-zinc-900 underline underline-offset-8 decoration-[#005D42] decoration-2'
                : 'text-zinc-600 hover:text-zinc-900'
            }`}
          >
            Playground
          </button>
          <button
            type="button"
            onClick={() => go('/docs')}
            aria-current={activeRoute === '/docs' ? 'page' : undefined}
            className={`text-[14px] font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
              activeRoute === '/docs'
                ? 'text-zinc-900 underline underline-offset-8 decoration-[#005D42] decoration-2'
                : 'text-zinc-600 hover:text-zinc-900'
            }`}
          >
            Documentation
          </button>
          <button
            type="button"
            onClick={() => go('/about')}
            aria-current={activeRoute === '/about' ? 'page' : undefined}
            className={`text-[14px] font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
              activeRoute === '/about'
                ? 'text-zinc-900 underline underline-offset-8 decoration-[#005D42] decoration-2'
                : 'text-zinc-600 hover:text-zinc-900'
            }`}
          >
            About
          </button>
        </nav>

        {/* Zone 3: Single Primary Action (+ mobile menu trigger on small screens) */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={() => go('/dashboard')}
            className="inline-flex items-center justify-center px-3 sm:px-4 py-2 rounded-md bg-[#005D42] text-white text-[13px] sm:text-[14px] font-medium hover:bg-[#047857] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005D42] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Open Dashboard
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-md border border-zinc-200 text-zinc-700 hover:bg-zinc-50 cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Navigation */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-zinc-200 bg-white px-4 sm:px-6 py-4 flex flex-col gap-3"
        >
          <button
            type="button"
            onClick={() => go('/how-it-works')}
            aria-current={activeRoute === '/how-it-works' ? 'page' : undefined}
            className={`text-left py-1.5 text-[14px] font-medium cursor-pointer ${
              activeRoute === '/how-it-works'
                ? 'text-[#005D42]'
                : 'text-zinc-700 hover:text-zinc-900'
            }`}
          >
            How It Works
          </button>
          <button
            type="button"
            onClick={() => go('/playground')}
            aria-current={activeRoute === '/playground' ? 'page' : undefined}
            className={`text-left py-1.5 text-[14px] font-medium cursor-pointer ${
              activeRoute === '/playground'
                ? 'text-[#005D42]'
                : 'text-zinc-700 hover:text-zinc-900'
            }`}
          >
            Playground
          </button>
          <button
            type="button"
            onClick={() => go('/docs')}
            aria-current={activeRoute === '/docs' ? 'page' : undefined}
            className={`text-left py-1.5 text-[14px] font-medium cursor-pointer ${
              activeRoute === '/docs'
                ? 'text-[#005D42]'
                : 'text-zinc-700 hover:text-zinc-900'
            }`}
          >
            Documentation
          </button>
          <button
            type="button"
            onClick={() => go('/about')}
            aria-current={activeRoute === '/about' ? 'page' : undefined}
            className={`text-left py-1.5 text-[14px] font-medium cursor-pointer ${
              activeRoute === '/about'
                ? 'text-[#005D42]'
                : 'text-zinc-700 hover:text-zinc-900'
            }`}
          >
            About
          </button>
        </nav>
      )}
    </header>
  );
};
