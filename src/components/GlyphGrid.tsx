import React, { useState } from 'react';
import { UserGlyph } from '../types';
import { Search, Edit3, Grid, FileText, Settings, UploadCloud } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface GlyphGridProps {
  glyphs: UserGlyph[];
  onSelectGlyph: (glyph: UserGlyph) => void;
  fontFamilyName: string;
  onNextStep?: () => void;
}

export default function GlyphGrid({ glyphs, onSelectGlyph, fontFamilyName, onNextStep }: GlyphGridProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState<'all' | 'uppercase' | 'lowercase' | 'numbers' | 'punctuation'>('all');

  // Filter logic
  const filteredGlyphs = glyphs.filter((g) => {
    // Search filter
    const matchesSearch = g.char.toLowerCase() === searchTerm.toLowerCase() || 
                           searchTerm === '' || 
                           (g.char.charCodeAt(0).toString() === searchTerm);

    if (!matchesSearch) return false;

    // Tab filter
    if (activeTab === 'all') return true;
    if (activeTab === 'uppercase') return g.char >= 'A' && g.char <= 'Z';
    if (activeTab === 'lowercase') return g.char >= 'a' && g.char <= 'z';
    if (activeTab === 'numbers') return g.char >= '0' && g.char <= '9';
    if (activeTab === 'punctuation') {
      const isAlphaNum = (g.char >= 'A' && g.char <= 'Z') || 
                         (g.char >= 'a' && g.char <= 'z') || 
                         (g.char >= '0' && g.char <= '9');
      return !isAlphaNum && g.char !== ' ';
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Search and Filters Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-100 shadow-xs">
        {/* Tabs */}
        <div className="flex flex-wrap gap-1 bg-slate-50 p-1 rounded-lg border border-slate-100">
          {(['all', 'uppercase', 'lowercase', 'numbers', 'punctuation'] as const).map((tab) => (
            <button
              key={tab}
              id={`tab-filter-${tab}`}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-all capitalize cursor-pointer ${
                activeTab === tab
                  ? 'bg-white text-slate-800 shadow-xs border border-slate-200'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative w-full md:w-72">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            id="glyph-search-input"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search character (e.g. A, j)..."
            className="w-full pl-9 pr-4 py-2 text-xs rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-slate-300 transition-all text-slate-800 font-medium"
          />
        </div>
      </div>

      {/* Grid container with staggered entry */}
      <motion.div 
        layout 
        className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-4"
      >
        <AnimatePresence mode="popLayout">
          {filteredGlyphs.map((glyph) => (
            <motion.div
              layout
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              key={glyph.char}
              id={`glyph-card-${glyph.unicode}`}
              whileHover={{ y: -3, scale: 1.02 }}
              onClick={() => onSelectGlyph(glyph)}
              className="group relative flex flex-col justify-between bg-white rounded-xl border border-slate-100 hover:border-slate-300 p-4 shadow-2xs hover:shadow-sm transition-all duration-250 cursor-pointer overflow-hidden select-none"
            >
              {/* Floating character badge */}
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] text-slate-400 font-medium">U+{glyph.unicode.toString(16).toUpperCase().padStart(4, '0')}</span>
                <span className="text-sm font-bold text-slate-700 bg-slate-50 rounded-md px-1.5 py-0.5 border border-slate-100">
                  {glyph.char === ' ' ? 'Space' : glyph.char}
                </span>
              </div>

              {/* Character Handwriting preview */}
              <div className="my-5 flex justify-center items-center h-24 relative bg-slate-50/50 rounded-lg border border-dashed border-slate-100 group-hover:bg-slate-50 group-hover:border-slate-200 transition-colors duration-250">
                {glyph.svgPath ? (
                  <svg
                    viewBox="0 0 1000 1000"
                    className="w-16 h-16 text-slate-800 fill-current"
                  >
                    <path d={glyph.svgPath} />
                  </svg>
                ) : (
                  <span className="text-slate-300 font-mono text-[10px]">empty</span>
                )}
                
                {/* Horizontal Baseline Guideline inside preview card */}
                <div className="absolute left-0 right-0 top-[80%] border-t border-slate-200/40 pointer-events-none" />
                <div className="absolute left-[30px] right-[30px] bottom-1 flex justify-between text-[8px] font-mono text-slate-300 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity">
                  <span>W:{glyph.width}</span>
                </div>
              </div>

              {/* Bottom control labels */}
              <div className="flex items-center justify-between text-[10px] text-slate-400 font-medium">
                <span>Advance: {glyph.width}</span>
                <Edit3 className="w-3.5 h-3.5 text-slate-300 group-hover:text-slate-600 transition-colors" />
              </div>

              {/* Edit backdrop overlay accent */}
              <div className="absolute top-0 left-0 w-1 h-full bg-slate-800 scale-y-0 group-hover:scale-y-100 origin-bottom transition-transform duration-250" />
            </motion.div>
          ))}
        </AnimatePresence>

        {filteredGlyphs.length === 0 && (
          <div className="col-span-full py-16 text-center text-slate-400 bg-slate-50 border border-dashed border-slate-200 rounded-2xl">
            <p className="text-sm font-semibold mb-1">No matching glyphs found</p>
            <p className="text-xs text-slate-400">Try searching for other characters or clear filters.</p>
          </div>
        )}
      </motion.div>

      {/* Direct Progress Guide Link Button */}
      {onNextStep && (
        <div className="bg-white border border-slate-100 p-5 rounded-2xl shadow-xs flex flex-col md:flex-row items-center justify-between gap-4 mt-6">
          <div className="space-y-1 text-center md:text-left">
            <h4 className="text-xs font-bold text-slate-800">Ready to test your characters?</h4>
            <p className="text-[10px] text-slate-400">Every single letter drawn here compiles into a valid TTF you can preview on a real paper simulation.</p>
          </div>
          <button
            id="grid-proceed-next-step"
            onClick={onNextStep}
            className="flex items-center gap-2 px-5 py-2.5 bg-slate-900 hover:bg-slate-950 text-xs font-bold text-white rounded-xl shadow-xs active:scale-95 transition-all cursor-pointer"
          >
            <span>Proceed to Step 3: Notebook Testing →</span>
          </button>
        </div>
      )}
    </div>
  );
}
