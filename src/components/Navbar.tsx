import { useState } from "react";
import { Menu, X } from "lucide-react";
import type { AppView } from "../types.ts";

interface NavbarProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  isVoiceActive: boolean;
}

const NAV_ITEMS: { id: AppView; label: string }[] = [
  { id: "landing", label: "Overview" },
  { id: "studio", label: "Marketing Studio" },
  { id: "posters", label: "Poster Maker" },
  { id: "voice", label: "Voice Coach" },
  { id: "saved", label: "Saved Kits" },
];

export function Navbar({ activeView, onNavigate, isVoiceActive }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSelect = (view: AppView) => {
    onNavigate(view);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#E5DEC9] bg-[#FAF7F2]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleSelect("landing")}
          className="font-display text-xl font-bold tracking-tight text-[#113C2E] whitespace-nowrap shrink-0 hover:text-[#C85223] transition-colors cursor-pointer"
        >
          KarigarAI
        </button>

        {/* Zone 2: Concise single-line text navigation links */}
        <nav className="hidden md:flex items-center gap-6" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`relative py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isActive
                    ? "text-[#113C2E] after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-[#C85223]"
                    : "text-[#565C58] hover:text-[#1C201E]"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleSelect(activeView === "voice" ? "studio" : "voice")}
            className="hidden sm:inline-flex items-center gap-2 rounded-lg bg-[#C85223] px-4 py-2 text-sm font-semibold text-[#FAF7F2] hover:bg-[#AD441B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isVoiceActive && (
              <span className="h-2 w-2 rounded-full bg-[#FAF7F2]" aria-hidden="true" />
            )}
            {activeView === "voice" ? "Open Studio" : "Talk to Voice Coach"}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E5DEC9] text-[#1C201E] md:hidden cursor-pointer"
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <nav
          className="border-t border-[#E5DEC9] bg-[#FAF7F2] px-4 py-3 md:hidden"
          aria-label="Mobile navigation"
        >
          <div className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-[#113C2E] text-[#FAF7F2]"
                      : "text-[#1C201E] hover:bg-[#F2ECE1]"
                  }`}
                >
                  <span>{item.label}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => handleSelect("voice")}
              className="mt-2 w-full rounded-lg bg-[#C85223] px-4 py-2.5 text-center text-sm font-semibold text-[#FAF7F2]"
            >
              Talk to Voice Coach
            </button>
          </div>
        </nav>
      )}
    </header>
  );
}
