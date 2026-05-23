import React, { useState, useEffect } from 'react';
import { createDefaultGlyphs } from './utils/presets';
import { compileFont, loadFontInBrowser } from './utils/fontBuilder';
import { UserGlyph, FontMeta, AiAnalysisResult } from './types';
import GlyphGrid from './components/GlyphGrid';
import GlyphEditor from './components/GlyphEditor';
import DocumentEditor from './components/DocumentEditor';
import AiPanel from './components/AiPanel';
import { Download, Type, Sparkles, Sliders, Grid, Layout, Heading, Save, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function App() {
  const [glyphs, setGlyphs] = useState<UserGlyph[]>([]);
  const [activeView, setActiveView] = useState<'grid' | 'ai' | 'editor'>('ai');
  const [selectedGlyph, setSelectedGlyph] = useState<UserGlyph | null>(null);
  
  // Font general metadata state
  const [fontMeta, setFontMeta] = useState<FontMeta>({
    familyName: 'My Handwriting',
    styleName: 'Regular',
    unitsPerEm: 1000,
    ascent: 800,
    descent: -200,
  });

  const [fontUrl, setFontUrl] = useState('');
  const [styleNotes, setStyleNotes] = useState('Default Casual Pen aesthetic loaded. Start typing or upload sample images to refine!');
  const [slantClass, setSlantClass] = useState<'normal' | 'slanted-left' | 'slanted-right'>('normal');
  const [weightClass, setWeightClass] = useState<'thin' | 'medium' | 'bold'>('medium');
  const [connectionClass, setConnectionClass] = useState<'cursive' | 'separated' | 'mixed'>('mixed');
  const [globalLoading, setGlobalLoading] = useState(false);

  // Initialize with beautiful default causal glyph curves
  useEffect(() => {
    setGlyphs(createDefaultGlyphs());
  }, []);

  // Whenever glyphs or metadata updates, compile font to TTF and load dynamically in browser
  useEffect(() => {
    if (glyphs.length === 0) return;
    try {
      const buffer = compileFont(glyphs, fontMeta);
      const url = loadFontInBrowser(buffer, fontMeta.familyName);
      setFontUrl(url);
    } catch (err) {
      console.error('Core font compilation failed:', err);
    }
  }, [glyphs, fontMeta]);

  // Handler for saving individual glyph edits
  const handleSaveGlyph = (updatedGlyph: UserGlyph) => {
    setGlyphs((prev) =>
      prev.map((g) => (g.char === updatedGlyph.char ? updatedGlyph : g))
    );
  };

  // Handler for image extraction result from Gemini
  const handleAiAnalysisResult = (result: AiAnalysisResult) => {
    setStyleNotes(result.styleNotes);
    setSlantClass(result.slant);
    setWeightClass(result.weight);
    setConnectionClass(result.connections);

    // Apply extracted coordinates back to glyph state matches
    if (result.glyphs && Array.isArray(result.glyphs)) {
      setGlyphs((prev) => {
        return prev.map((existing) => {
          // Find matching char in API results
          const aiMatch = result.glyphs.find((aiGlyph) => aiGlyph.char === existing.char);
          if (aiMatch && aiMatch.path) {
            return {
              ...existing,
              svgPath: aiMatch.path,
            };
          }
          return existing;
        });
      });
    }

    // Advance to Step 2 (Character list) to review what the AI has generated!
    setActiveView('grid');
  };

  // Handler to optimize ALL glyphs at once using Express endpoint
  const handleEnhanceAll = async (instruction: string) => {
    setGlobalLoading(true);
    try {
      const response = await fetch('/api/enhance-glyphs', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          glyphs: glyphs.map((g) => ({ char: g.char, path: g.svgPath })),
          instruction,
        }),
      });

      if (!response.ok) {
        throw new Error('API request failed');
      }

      const resJson = await response.json();
      if (resJson.glyphs && Array.isArray(resJson.glyphs)) {
        setGlyphs((prev) => {
          return prev.map((existing) => {
            const aiMatch = resJson.glyphs.find((g: any) => g.char === existing.char);
            if (aiMatch && aiMatch.path) {
              return {
                ...existing,
                svgPath: aiMatch.path,
              };
            }
            return existing;
          });
        });
      }
      if (resJson.message) {
        setStyleNotes((prev) => `${resJson.message}\n\n${prev}`);
      }
    } catch (err: any) {
      throw new Error(err.message || 'Server error during structural formatting.');
    } finally {
      setGlobalLoading(false);
    }
  };

  const handleAiRefineSingleGlyph = async (char: string, instruction: string) => {
    const singleGlyphMap = glyphs.filter((g) => g.char === char).map((g) => ({ char: g.char, path: g.svgPath }));
    
    const response = await fetch('/api/enhance-glyphs', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        glyphs: singleGlyphMap,
        instruction,
      }),
    });

    if (!response.ok) {
      throw new Error('Single glyph optimization failed');
    }

    const data = await response.json();
    return {
      path: data.glyphs?.[0]?.path || '',
      message: data.message || 'Optimized.'
    };
  };

  // Downloads compiled TTF file
  const handleDownloadFont = () => {
    try {
      const buffer = compileFont(glyphs, fontMeta);
      const blob = new Blob([buffer], { type: 'font/ttf' });
      const dlUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = dlUrl;
      a.download = `${fontMeta.familyName.replace(/\s+/g, '')}-${fontMeta.styleName}.ttf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (err) {
      console.error(err);
      alert('Font generation failed. Make sure all glyph shapes are completed outline beziers.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col font-sans">
      {/* 1. Header navigation and app titles */}
      <header className="sticky top-0 z-40 bg-white border-b border-slate-150/85 px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-3xs">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-slate-900 text-white rounded-xl shadow-xs">
            <Layout className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base font-extrabold tracking-tight text-slate-900">Handwriting Font Creator</h1>
            <p className="text-[11px] text-slate-400 font-medium">Turn physical handwriting doodles into custom digital TrueType vector fonts</p>
          </div>
        </div>

        {/* Current Step Status badge display inside right header */}
        <div className="flex items-center gap-2 bg-slate-50 border border-slate-200/60 px-3.5 py-1.5 rounded-xl">
          <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />
          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">WIZARD FLOW ACTIVE</span>
        </div>
      </header>

      {/* Step Wizard Stepper Banner */}
      <div className="max-w-7xl w-full mx-auto px-4 md:px-6 mt-6">
        <div className="bg-white p-4 rounded-2xl border border-slate-200/60 shadow-3xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-indigo-500 shrink-0" />
            <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest block shrink-0">Workflow Steps</span>
            <div className="h-4 w-[1px] bg-slate-200 hidden md:block" />
          </div>
          
          <div className="grid grid-cols-3 flex-1 max-w-3xl gap-2 md:gap-4">
            {/* Step 1 */}
            <button
              onClick={() => setActiveView('ai')}
              id="step-btn-1"
              className={`flex items-center gap-2.5 p-2 rounded-xl border text-left cursor-pointer transition-all ${
                activeView === 'ai'
                  ? 'bg-slate-900 border-slate-900 text-white shadow-sm scale-[1.01]'
                  : 'bg-slate-50/50 hover:bg-slate-100/80 border-slate-200/50 text-slate-600'
              }`}
            >
              <span className={`w-5 fill-current h-5 rounded-lg text-[10px] font-black flex items-center justify-center transition-colors shrink-0 ${
                activeView === 'ai' ? 'bg-indigo-500 text-white' : 'bg-slate-200 text-slate-500'
              }`}>
                1
              </span>
              <div className="overflow-hidden">
                <span className="block text-[10px] font-bold leading-tight truncate">1. Upload Image</span>
                <span className={`block text-[8px] font-medium leading-tight truncate ${activeView === 'ai' ? 'text-slate-300 font-semibold' : 'text-slate-400'}`}>Scan handwriting</span>
              </div>
            </button>

            {/* Step 2 */}
            <button
              onClick={() => setActiveView('grid')}
              id="step-btn-2"
              className={`flex items-center gap-2.5 p-2 rounded-xl border text-left cursor-pointer transition-all ${
                activeView === 'grid'
                  ? 'bg-slate-900 border-slate-900 text-white shadow-sm scale-[1.01]'
                  : 'bg-slate-50/50 hover:bg-slate-100/80 border-slate-200/50 text-slate-600'
              }`}
            >
              <span className={`w-5 fill-current h-5 rounded-lg text-[10px] font-black flex items-center justify-center transition-colors shrink-0 ${
                activeView === 'grid' ? 'bg-indigo-500 text-white' : 'bg-slate-200 text-slate-500'
              }`}>
                2
              </span>
              <div className="overflow-hidden">
                <span className="block text-[10px] font-bold leading-tight truncate">2. AI Generate</span>
                <span className={`block text-[8px] font-medium leading-tight truncate ${activeView === 'grid' ? 'text-slate-300 font-semibold' : 'text-slate-400'}`}>Verify same style</span>
              </div>
            </button>

            {/* Step 3 */}
            <button
              onClick={() => setActiveView('editor')}
              id="step-btn-3"
              className={`flex items-center gap-2.5 p-2 rounded-xl border text-left cursor-pointer transition-all ${
                activeView === 'editor'
                  ? 'bg-slate-900 border-slate-900 text-white shadow-sm scale-[1.01]'
                  : 'bg-slate-50/50 hover:bg-slate-100/80 border-slate-200/50 text-slate-600'
              }`}
            >
              <span className={`w-5 fill-current h-5 rounded-lg text-[10px] font-black flex items-center justify-center transition-colors shrink-0 ${
                activeView === 'editor' ? 'bg-indigo-500 text-white' : 'bg-slate-200 text-slate-500'
              }`}>
                3
              </span>
              <div className="overflow-hidden">
                <span className="block text-[10px] font-bold leading-tight truncate">3. Lined Test</span>
                <span className={`block text-[8px] font-medium leading-tight truncate ${activeView === 'editor' ? 'text-slate-300 font-semibold' : 'text-slate-400'}`}>Write & Download</span>
              </div>
            </button>
          </div>
        </div>
      </div>

      {/* 2. Main content area layout */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 pb-20">
        
        {/* Left main workpanel (cols 1..8) */}
        <div className="lg:col-span-8 space-y-6">
          <AnimatePresence mode="wait">
            {activeView === 'editor' && (
              <motion.div
                key="view-editor"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.2 }}
              >
                <DocumentEditor fontFamilyName={fontMeta.familyName} fontUrl={fontUrl} />
              </motion.div>
            )}

            {activeView === 'grid' && (
              <motion.div
                key="view-grid"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.2 }}
              >
                <GlyphGrid
                  glyphs={glyphs}
                  onSelectGlyph={setSelectedGlyph}
                  fontFamilyName={fontMeta.familyName}
                  onNextStep={() => setActiveView('editor')}
                />
              </motion.div>
            )}

            {activeView === 'ai' && (
              <motion.div
                key="view-ai"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.2 }}
              >
                <AiPanel
                  onAnalyzeComplete={handleAiAnalysisResult}
                  onEnhanceAll={handleEnhanceAll}
                  loading={globalLoading}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Right configuration panel (cols 9..12) */}
        <div className="lg:col-span-4 space-y-6">
          {/* Metadata rename panel container */}
          <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-2xs space-y-5">
            <div className="flex items-center gap-1.5 text-slate-700 pb-2 border-b border-slate-100">
              <Sliders className="w-4.5 h-4.5 text-slate-500" />
              <h3 className="text-xs font-bold uppercase tracking-wider">Font Family details</h3>
            </div>

            {/* Rename Family */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Family Name (Family)</label>
              <input
                type="text"
                id="font-meta-name-input"
                value={fontMeta.familyName}
                onChange={(e) => setFontMeta((prev) => ({ ...prev, familyName: e.target.value }))}
                placeholder="My Custom Handwriting"
                className="w-full px-3 py-2 text-xs bg-slate-50 hover:bg-slate-100/55 focus:bg-white border border-slate-200 hover:border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-slate-300 font-semibold text-slate-800 transition-all"
              />
            </div>

            {/* Custom attributes display badge board */}
            <div className="space-y-2">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Esthetic Class DNA</span>
              <div className="flex flex-wrap gap-1.5">
                <span className="px-2 py-1 bg-stone-50 text-[10px] font-semibold text-slate-600 rounded-md border border-slate-100">
                  ⚡ Weight: <strong className="text-slate-800 capitalize">{weightClass}</strong>
                </span>
                <span className="px-2 py-1 bg-stone-50 text-[10px] font-semibold text-slate-600 rounded-md border border-slate-100">
                  ✨ Slant: <strong className="text-slate-800 capitalize">{slantClass}</strong>
                </span>
                <span className="px-2 py-1 bg-stone-50 text-[10px] font-semibold text-slate-600 rounded-md border border-slate-100">
                  🔗 Connection: <strong className="text-slate-800 capitalize">{connectionClass}</strong>
                </span>
              </div>
            </div>

            {/* General Style stats */}
            <div className="bg-slate-50/50 p-3 rounded-lg border border-slate-100 flex justify-between text-center divide-x divide-slate-150">
              <div className="flex-1">
                <span className="block text-slate-400 text-[8px] font-bold uppercase">Total glyphs</span>
                <strong className="text-slate-800 text-sm font-extrabold">{glyphs.length}</strong>
              </div>
              <div className="flex-1">
                <span className="block text-slate-400 text-[8px] font-bold uppercase">Ascent Em</span>
                <strong className="text-slate-800 text-sm font-extrabold">{fontMeta.ascent}</strong>
              </div>
              <div className="flex-1">
                <span className="block text-slate-400 text-[8px] font-bold uppercase">Descent Em</span>
                <strong className="text-slate-800 text-sm font-extrabold">{fontMeta.descent}</strong>
              </div>
            </div>

            {/* Giant Download true TTF File */}
            <button
              id="btn-download-font-ttf"
              onClick={handleDownloadFont}
              className="w-full flex items-center justify-center gap-2 py-3 bg-slate-900 hover:bg-slate-950 active:scale-95 text-xs font-bold text-white rounded-xl shadow-xs hover:shadow-md transition-all cursor-pointer"
            >
              <Download className="w-4 h-4 text-green-300" />
              <span>Export TTF Font File</span>
            </button>
          </div>

          {/* AI Typographer advice blog card */}
          <div className="bg-gradient-to-br from-slate-900 to-indigo-950 p-5 rounded-2xl text-white shadow-md border border-slate-800 space-y-3">
            <div className="flex items-center gap-1.5 text-indigo-200">
              <Sparkles className="w-4.5 h-4.5" />
              <h4 className="text-[10px] font-black uppercase tracking-widest text-indigo-300">AI Stylist feedback</h4>
            </div>
            <p className="text-[11px] text-slate-300 leading-relaxed font-semibold whitespace-pre-line bg-slate-900/40 p-3 rounded-xl border border-slate-800">
              {styleNotes}
            </p>
          </div>
        </div>
      </main>

      {/* 3. Interactive Glyph edit drawer */}
      {selectedGlyph && (
        <GlyphEditor
          glyph={selectedGlyph}
          onSave={handleSaveGlyph}
          onClose={() => setSelectedGlyph(null)}
          onAiRefineSingle={handleAiRefineSingleGlyph}
        />
      )}
    </div>
  );
}
