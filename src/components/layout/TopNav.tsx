import {
  Maximize2,
  Menu,
  Search,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { BUILDINGS, DISTRICTS, ROAD_SEGMENTS } from '../../data/cityData';
import { useCityStore } from '../../store/useCityStore';
import type { SectionId } from '../../types/city';
import { playTone } from '../../utils/sound';
import { NeovaraLogo } from '../brand/NeovaraLogo';

const TOP_LINKS: { id: SectionId; label: string }[] = [
  { id: 'overview', label: 'City Overview' },
  { id: 'infrastructure', label: 'Infrastructure' },
  { id: 'analytics', label: 'Analytics' },
  { id: 'environment', label: 'Environment' },
  { id: 'emergency', label: 'Alerts' },
];

export function TopNav() {
  const {
    activeSection,
    setActiveSection,
    searchQuery,
    setSearchQuery,
    selectBuilding,
    selectDistrict,
    selectRoad,
    demoAlertActive,
    soundEnabled,
    toggleSound,
    enterPresentationMode,
    leftNavOpen,
    setLeftNavOpen,
  } = useCityStore();

  const [clock, setClock] = useState(() =>
    new Date().toLocaleTimeString('en-GB', { hour12: false })
  );
  const [searchFocused, setSearchFocused] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => {
      setClock(new Date().toLocaleTimeString('en-GB', { hour12: false }));
    }, 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
        setSearchFocused(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const districtHits = DISTRICTS.filter(
      (d) =>
        d.name.toLowerCase().includes(q) || d.subtitle.toLowerCase().includes(q)
    ).map((d) => ({
      type: 'District' as const,
      id: d.id,
      title: d.name,
      meta: d.subtitle,
    }));

    const buildingHits = BUILDINGS.filter(
      (b) =>
        b.name.toLowerCase().includes(q) || b.category.toLowerCase().includes(q)
    ).map((b) => ({
      type: 'Building' as const,
      id: b.id,
      title: b.name,
      meta: `${b.category} · ${b.energyMW} MW`,
    }));

    const roadHits = ROAD_SEGMENTS.filter((r) =>
      r.name.toLowerCase().includes(q)
    ).map((r) => ({
      type: 'Corridor' as const,
      id: r.id,
      title: r.name,
      meta: r.corridor,
    }));

    return [...districtHits, ...buildingHits, ...roadHits].slice(0, 7);
  }, [searchQuery]);

  const handleSelectResult = (item: (typeof searchResults)[number]) => {
    playTone(soundEnabled, 'select');
    if (item.type === 'District') {
      selectDistrict(item.id);
    } else if (item.type === 'Building') {
      selectBuilding(item.id);
    } else {
      selectRoad(item.id);
    }
    setSearchQuery('');
    setSearchFocused(false);
  };

  return (
    <header className="relative z-30 flex h-14 w-full items-center justify-between gap-4 border-b border-white/10 bg-[#070B12]/95 px-4 lg:px-6">
      {/* Left Zone: Sidebar toggle + Brand */}
      <div className="flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={() => setLeftNavOpen(!leftNavOpen)}
          aria-label="Toggle navigation sidebar"
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-[#0B1421] text-[#8795A7] hover:border-[#57D9FF]/40 hover:text-[#F4F8FC] transition-colors cursor-pointer"
        >
          <Menu className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => setActiveSection('overview')}
          className="cursor-pointer focus:outline-none"
          aria-label="NEOVARA Home"
        >
          <NeovaraLogo size={26} />
        </button>
      </div>

      {/* Center Zone: Clean single-line text nav links */}
      <nav
        aria-label="Primary sections"
        className="hidden xl:flex items-center gap-6 text-sm font-medium"
      >
        {TOP_LINKS.map((link) => {
          const isActive = activeSection === link.id;
          const isAlertHighlight = link.id === 'emergency' && demoAlertActive;
          return (
            <button
              key={link.id}
              type="button"
              onClick={() => {
                playTone(soundEnabled, 'select');
                setActiveSection(link.id);
              }}
              className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                isAlertHighlight
                  ? 'text-[#FF5B67]'
                  : isActive
                  ? 'text-[#57D9FF]'
                  : 'text-[#8795A7] hover:text-[#F4F8FC]'
              }`}
            >
              {link.label}
              {isActive && (
                <span className="absolute inset-x-0 -bottom-[17px] h-[2px] bg-[#57D9FF]" />
              )}
            </button>
          );
        })}
      </nav>

      {/* Right Zone: Search, Status, Clock, Sound, Present */}
      <div className="flex items-center gap-3 shrink-0">
        {/* Search */}
        <div ref={searchBoxRef} className="relative hidden md:block w-52 lg:w-64">
          <div className="flex items-center rounded-lg border border-white/10 bg-[#0B1421] px-2.5 py-1.5 focus-within:border-[#57D9FF]/60 transition-colors">
            <Search className="h-3.5 w-3.5 text-[#8795A7] shrink-0" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onFocus={() => setSearchFocused(true)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSearchFocused(true);
              }}
              placeholder="Search buildings or districts..."
              aria-label="Search city entities"
              className="ml-2 w-full bg-transparent text-xs text-[#F4F8FC] placeholder:text-[#8795A7] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="text-[#8795A7] hover:text-[#F4F8FC] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {searchFocused && searchQuery.trim().length > 0 && (
            <div className="absolute left-0 right-0 top-10 z-40 rounded-lg border border-white/12 bg-[#0B1421] p-1.5 shadow-xl">
              {searchResults.length === 0 ? (
                <p className="px-2.5 py-2 text-xs text-[#8795A7]">
                  No matching structures or districts.
                </p>
              ) : (
                searchResults.map((res) => (
                  <button
                    key={`${res.type}-${res.id}`}
                    type="button"
                    onClick={() => handleSelectResult(res)}
                    className="flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-left hover:bg-[#172331] transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium text-[#F4F8FC]">
                        {res.title}
                      </p>
                      <p className="truncate text-[11px] text-[#8795A7]">{res.meta}</p>
                    </div>
                    <span className="text-[10px] font-mono-tabular text-[#57D9FF] shrink-0">
                      {res.type}
                    </span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        {/* Clean Unboxed Status & Clock */}
        <div className="hidden lg:flex items-center gap-2.5 text-xs text-[#8795A7] border-l border-white/10 pl-3">
          <span
            className={
              demoAlertActive ? 'text-[#FF5B67] font-medium' : 'text-[#42D6A0]'
            }
          >
            {demoAlertActive ? 'Demo Alert Active' : 'Demo Simulation'}
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-tabular text-[#F4F8FC]">{clock}</span>
        </div>

        {/* Sound Mute Control (Off by default) */}
        <button
          type="button"
          onClick={toggleSound}
          aria-label={soundEnabled ? 'Mute UI audio' : 'Enable subtle UI audio'}
          title={soundEnabled ? 'Mute UI Audio' : 'Enable UI Audio'}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-[#0B1421] text-[#8795A7] hover:border-[#57D9FF]/40 hover:text-[#F4F8FC] transition-colors cursor-pointer"
        >
          {soundEnabled ? (
            <Volume2 className="h-4 w-4 text-[#57D9FF]" />
          ) : (
            <VolumeX className="h-4 w-4" />
          )}
        </button>

        {/* Primary CTA: Presentation Mode */}
        <button
          type="button"
          onClick={() => {
            playTone(soundEnabled, 'step');
            enterPresentationMode();
          }}
          className="inline-flex items-center gap-2 rounded-lg bg-[#57D9FF] px-3.5 py-2 text-xs font-semibold text-[#070B12] hover:bg-[#A9EDFF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Maximize2 className="h-3.5 w-3.5" />
          <span>Present</span>
        </button>
      </div>
    </header>
  );
}
