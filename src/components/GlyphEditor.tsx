import React, { useState, useRef, useEffect } from 'react';
import { UserGlyph, Point } from '../types';
import { combineStrokeOutlines } from '../utils/strokeConverter';
import { X, Trash2, Undo2, Check, PenTool, Sparkles, Sliders, RefreshCw, Layers } from 'lucide-react';

interface GlyphEditorProps {
  glyph: UserGlyph;
  onSave: (updatedGlyph: UserGlyph) => void;
  onClose: () => void;
  onAiRefineSingle: (char: string, instruction: string) => Promise<{ path: string; message: string }>;
}

export default function GlyphEditor({ glyph, onSave, onClose, onAiRefineSingle }: GlyphEditorProps) {
  // Config states
  const [activeTab, setActiveTab] = useState<'draw' | 'path'>('draw');
  const [svgPathString, setSvgPathString] = useState(glyph.svgPath);
  
  // Glyph Metrics
  const [width, setWidth] = useState(glyph.width);
  const [lsb, setLsb] = useState(glyph.lsb);
  const [rsb, setRsb] = useState(glyph.rsb);

  // Brush settings
  const [brushThickness, setBrushThickness] = useState(40);
  
  // Drawing states
  const [strokes, setStrokes] = useState<Point[][]>([]);
  const [currentStroke, setCurrentStroke] = useState<Point[]>([]);
  const [isDrawing, setIsDrawing] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiNotes, setAiNotes] = useState('');

  const svgRef = useRef<SVGSVGElement | null>(null);

  // Synchronize path string when glyph changes
  useEffect(() => {
    setSvgPathString(glyph.svgPath);
    setWidth(glyph.width);
    setLsb(glyph.lsb);
    setRsb(glyph.rsb);
    setStrokes([]);
  }, [glyph]);

  const handleMouseDown = (e: React.MouseEvent<SVGSVGElement>) => {
    if (activeTab !== 'draw') return;
    setIsDrawing(true);
    const pt = getSvgCoords(e);
    if (pt) {
      setCurrentStroke([pt]);
    }
  };

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!isDrawing || activeTab !== 'draw') return;
    const pt = getSvgCoords(e);
    if (pt) {
      setCurrentStroke((prev) => [...prev, pt]);
    }
  };

  const handleMouseUp = () => {
    if (!isDrawing || activeTab !== 'draw') return;
    setIsDrawing(false);
    if (currentStroke.length > 1) {
      setStrokes((prev) => [...prev, currentStroke]);
    }
    setCurrentStroke([]);
  };

  const handleMouseLeave = () => {
    if (isDrawing) {
      handleMouseUp();
    }
  };

  const getSvgCoords = (e: React.MouseEvent<SVGSVGElement>): Point | null => {
    if (!svgRef.current) return null;
    const rect = svgRef.current.getBoundingClientRect();
    // Translate client mouse location to 1000x1000 SVG viewbox coordinates
    const scaleX = 1000 / rect.width;
    const scaleY = 1000 / rect.height;
    return {
      x: Math.round((e.clientX - rect.left) * scaleX),
      y: Math.round((e.clientY - rect.top) * scaleY)
    };
  };

  // Convert hand strokes to solid vector outlines
  const applyDrawnStrokes = () => {
    if (strokes.length === 0) return;
    const outlinePath = combineStrokeOutlines(strokes, brushThickness);
    if (outlinePath) {
      setSvgPathString(outlinePath);
    }
  };

  const clearDrawing = () => {
    setStrokes([]);
    setCurrentStroke([]);
  };

  const undoLastStroke = () => {
    setStrokes((prev) => prev.slice(0, -1));
  };

  const resetToOriginal = () => {
    setSvgPathString(glyph.svgPath);
    setStrokes([]);
  };

  // Handler for saving glyph adjustments back
  const handleSaveClick = () => {
    onSave({
      ...glyph,
      svgPath: svgPathString,
      width,
      lsb,
      rsb
    });
    onClose();
  };

  // AI Glyph optimization functions
  const handleAiAction = async (instruction: string) => {
    setAiLoading(true);
    setAiNotes('');
    try {
      const res = await onAiRefineSingle(glyph.char, instruction);
      if (res.path) {
        setSvgPathString(res.path);
        setAiNotes(res.message);
      }
    } catch (err: any) {
      setAiNotes(`AI optimization failed: ${err.message || 'Server error'}`);
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs transition-opacity duration-300">
      <div 
        id="glyph-editor-modal"
        className="relative w-full max-w-5xl bg-white rounded-2xl shadow-xl border border-slate-100 flex flex-col md:flex-row overflow-hidden max-h-[90vh]"
      >
        {/* Left Side: interactive editor workspace */}
        <div className="flex-1 p-6 flex flex-col bg-slate-50/50 justify-between items-center border-b md:border-b-0 md:border-r border-slate-100">
          <div className="w-full flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <span className="text-2xl font-black text-slate-800 bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-lg border border-slate-200 transition-all font-sans">
                {glyph.char === ' ' ? 'Space' : glyph.char}
              </span>
              <div>
                <h3 className="text-sm font-semibold text-slate-800">Glyph Studio workbench</h3>
                <p className="text-[10px] text-slate-400 font-mono">Unicode Code: U+{glyph.unicode.toString(16).toUpperCase().padStart(4, '0')}</p>
              </div>
            </div>

            {/* Drawing/Path Code Mode Tabs */}
            <div className="flex bg-slate-100 p-1 rounded-lg border border-slate-200/50">
              <button
                id="btn-tab-draw"
                onClick={() => setActiveTab('draw')}
                className={`flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-md transition-all cursor-pointer ${
                  activeTab === 'draw' ? 'bg-white text-slate-800 shadow-xs' : 'text-slate-500'
                }`}
              >
                <PenTool className="w-3.5 h-3.5" />
                Draw Script
              </button>
              <button
                id="btn-tab-path"
                onClick={() => setActiveTab('path')}
                className={`flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-md transition-all cursor-pointer ${
                  activeTab === 'path' ? 'bg-white text-slate-800 shadow-xs' : 'text-slate-500'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                Paths
              </button>
            </div>
          </div>

          {/* Core Vector Editor Workspace */}
          <div className="relative w-full aspect-square max-w-[400px] md:max-w-[440px] bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs shrink-0 select-none">
            {/* SVG Interactive Draw & View Area */}
            <svg
              ref={svgRef}
              viewBox="0 0 1000 1000"
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onMouseLeave={handleMouseLeave}
              className={`w-full h-full ${activeTab === 'draw' ? 'cursor-crosshair' : 'cursor-default'}`}
            >
              {/* Grid Guides inside visual canvas */}
              {/* x-axis guides for margins (left side bearing: lsb, right side bearing: 1000 - rsb) */}
              <line x1={lsb} y1="0" x2={lsb} y2="1000" stroke="#f1a80a" strokeWidth="2" strokeDasharray="4 4" />
              <line x1={1000 - rsb} y1="0" x2={1000 - rsb} y2="1000" stroke="#f1a80a" strokeWidth="2" strokeDasharray="4 4" />

              {/* horizontal line typographic guidelines */}
              {/* Ascent guide line (y=150) */}
              <line x1="0" y1="150" x2="1000" y2="150" stroke="#3b82f6" strokeWidth="1" strokeDasharray="3 3" />
              <text x="15" y="140" fill="#3b82f6" className="text-[20px] font-mono select-none font-semibold">Ascent / Cap Height</text>

              {/* lowercase body x-height (y=450) */}
              <line x1="0" y1="450" x2="1000" y2="450" stroke="#10b981" strokeWidth="1" strokeDasharray="3 3" />
              <text x="15" y="440" fill="#10b981" className="text-[20px] font-mono select-none font-semibold">X-Height</text>

              {/* Baseline guideline (y=800) */}
              <line x1="0" y1="800" x2="1000" y2="800" stroke="#ef4444" strokeWidth="2" />
              <text x="15" y="790" fill="#ef4444" className="text-[20px] font-mono select-none font-black uppercase">Baseline</text>

              {/* Descender guide line (y=980) */}
              <line x1="0" y1="980" x2="1000" y2="980" stroke="#6366f1" strokeWidth="1" strokeDasharray="3 3" />
              <text x="15" y="970" fill="#6366f1" className="text-[20px] font-mono select-none font-semibold">Descent Boundary</text>

              {/* Center crosshair */}
              <line x1="500" y1="0" x2="500" y2="1000" stroke="#e2e8f0" strokeWidth="1" strokeDasharray="1 5" />
              <line x1="0" y1="500" x2="1000" y2="500" stroke="#e2e8f0" strokeWidth="1" strokeDasharray="1 5" />

              {/* Draw established filled SVG Path */}
              {svgPathString && (
                <path
                  d={svgPathString}
                  className="fill-slate-800 opacity-60 pointer-events-none"
                />
              )}

              {/* Draw currently recording mouse pencil strokes */}
              {strokes.map((stroke, index) => (
                <path
                  key={index}
                  d={`M ${stroke.map((p) => `${p.x} ${p.y}`).join(' L ')}`}
                  fill="none"
                  stroke="#475569"
                  strokeWidth={brushThickness}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="opacity-40"
                />
              ))}

              {currentStroke.length > 1 && (
                <path
                  d={`M ${currentStroke.map((p) => `${p.x} ${p.y}`).join(' L ')}`}
                  fill="none"
                  stroke="#ef4444"
                  strokeWidth={brushThickness}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="opacity-60"
                />
              )}
            </svg>

            {/* In-Canvas Overlay Status indicator */}
            {activeTab === 'draw' && strokes.length > 0 && (
              <div className="absolute bottom-3 right-3 flex items-center gap-1.5 bg-slate-900/90 text-white rounded-md px-2.5 py-1 text-[11px] font-semibold border border-slate-700 shadow-lg">
                <span>{strokes.length} raw stroke(s)</span>
                <button
                  id="btn-apply-drawing-strokes"
                  onClick={applyDrawnStrokes}
                  className="ml-2 px-1.5 py-0.5 bg-green-500 hover:bg-green-600 rounded text-[9px] uppercase cursor-pointer"
                >
                  Outline Pen
                </button>
              </div>
            )}
          </div>

          {/* Quick Actions Toolbox underneath workbench canvas */}
          <div className="w-full flex justify-between items-center mt-3 gap-2">
            {activeTab === 'draw' ? (
              <div className="flex items-center gap-2">
                <button
                  id="btn-editor-undo"
                  disabled={strokes.length === 0}
                  onClick={undoLastStroke}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-slate-600 hover:text-slate-800 bg-white hover:bg-slate-100 rounded-lg border border-slate-200 disabled:opacity-40 disabled:cursor-not-allowed font-medium cursor-pointer"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                  Undo
                </button>
                <button
                  id="btn-editor-clear"
                  disabled={strokes.length === 0}
                  onClick={clearDrawing}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-red-600 hover:text-red-700 bg-red-50 hover:bg-red-100 rounded-lg border border-red-200 disabled:opacity-40 disabled:cursor-not-allowed font-medium cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Clear Drawing
                </button>
              </div>
            ) : (
              <span className="text-[10px] text-slate-400 font-mono">Raw curves outline coordinates (filled vector path format)</span>
            )}

            <button
              id="btn-editor-reset"
              onClick={resetToOriginal}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg border border-slate-200 font-medium cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Reset To Original
            </button>
          </div>
        </div>

        {/* Right Side: Metrics config + AI Assistant drawer */}
        <div className="w-full md:w-[380px] p-6 flex flex-col justify-between overflow-y-auto max-h-[90vh]">
          {/* Header Close button */}
          <button 
            id="btn-close-glyph-editor"
            onClick={onClose}
            className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 bg-slate-50 hover:bg-slate-100 rounded-full p-1.5 border border-slate-200/50 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="space-y-6">
            {/* Tab 1: Layout Metrics sliders */}
            <div className="space-y-4">
              <div className="flex items-center gap-1.5 text-slate-700 border-b border-slate-100 pb-2">
                <Sliders className="w-4 h-4 text-slate-500" />
                <h4 className="text-xs font-bold uppercase tracking-wider">Metrics spacing (Spacing)</h4>
              </div>

              {/* Slider 1: Advance cell width */}
              <div className="space-y-1">
                <div className="flex justify-between text-xs font-medium text-slate-600">
                  <span>Advance Width</span>
                  <span className="font-mono">{width} units</span>
                </div>
                <input
                  type="range"
                  id="metric-slider-width"
                  min="200"
                  max="1000"
                  step="10"
                  value={width}
                  onChange={(e) => setWidth(Number(e.target.value))}
                  className="w-full h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-slate-800"
                />
              </div>

              {/* Slider 2: Left Side Margin */}
              <div className="space-y-1">
                <div className="flex justify-between text-xs font-medium text-slate-600">
                  <span>Left Side Bearing (Margin)</span>
                  <span className="font-mono">{lsb} units</span>
                </div>
                <input
                  type="range"
                  id="metric-slider-lsb"
                  min="0"
                  max="200"
                  step="5"
                  value={lsb}
                  onChange={(e) => setLsb(Number(e.target.value))}
                  className="w-full h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-slate-800"
                />
              </div>

              {/* Slider 3: Right Side Margin */}
              <div className="space-y-1">
                <div className="flex justify-between text-xs font-medium text-slate-600">
                  <span>Right Side Bearing (Margin)</span>
                  <span className="font-mono">{rsb} units</span>
                </div>
                <input
                  type="range"
                  id="metric-slider-rsb"
                  min="0"
                  max="200"
                  step="5"
                  value={rsb}
                  onChange={(e) => setRsb(Number(e.target.value))}
                  className="w-full h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-slate-800"
                />
              </div>

              {activeTab === 'draw' && (
                <div className="bg-slate-50/50 p-3 rounded-lg border border-slate-100 space-y-2">
                  <div className="flex justify-between text-[11px] font-semibold text-slate-500">
                    <span>Draw Pen Brush Thickness</span>
                    <span className="font-mono">{brushThickness} px</span>
                  </div>
                  <input
                    type="range"
                    id="pencil-brush-thickness"
                    min="15"
                    max="80"
                    step="5"
                    value={brushThickness}
                    onChange={(e) => setBrushThickness(Number(e.target.value))}
                    className="w-full h-1 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-slate-800"
                  />
                </div>
              )}
            </div>

            {/* Dynamic input code box */}
            {activeTab === 'path' && (
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">SVG Path Outline Code (d)</label>
                <textarea
                  id="manual-svg-path-code-editor"
                  value={svgPathString}
                  onChange={(e) => setSvgPathString(e.target.value)}
                  className="w-full h-24 p-3 bg-slate-900 text-slate-200 font-mono text-[10px] rounded-lg border border-slate-800 focus:outline-hidden resize-none"
                  placeholder="M 100 800 L 150 200 ..."
                />
              </div>
            )}

            {/* Tab 2: AI Glyph Enhancer Panel */}
            <div className="space-y-3 pt-4 border-t border-slate-100">
              <div className="flex items-center gap-1.5 text-slate-700 border-b border-slate-100 pb-2">
                <Sparkles className="w-4 h-4 text-slate-500" />
                <h4 className="text-xs font-bold uppercase tracking-wider">AI Single Glyph optimizer</h4>
              </div>
              <p className="text-[10px] text-slate-400 font-medium">Use server-side Gemini to analyze and transform just this letter. Perfect for cleanup or style tweaks!</p>

              <div className="grid grid-cols-2 gap-2">
                <button
                  id="btn-ai-enhance-smooth"
                  disabled={aiLoading}
                  onClick={() => handleAiAction("Optimize spacing, smooth vertices and curve handles seamlessly, align nicely inside bounds")}
                  className="px-2.5 py-1.5 text-left text-xs text-slate-700 hover:bg-slate-100 border border-slate-200 rounded-lg font-semibold hover:border-slate-300 disabled:opacity-50 transition-colors cursor-pointer"
                >
                  🪄 AI Smooth
                </button>
                <button
                  id="btn-ai-enhance-cursive"
                  disabled={aiLoading}
                  onClick={() => handleAiAction("Transform this symbol to stand as cursive interconnected handwriting loops")}
                  className="px-2.5 py-1.5 text-left text-xs text-slate-700 hover:bg-slate-100 border border-slate-200 rounded-lg font-semibold hover:border-slate-300 disabled:opacity-50 transition-colors cursor-pointer"
                >
                  🖋️ Connect Cursive
                </button>
                <button
                  id="btn-ai-enhance-bolder"
                  disabled={aiLoading}
                  onClick={() => handleAiAction("Make this letter outline bolder (thicker strokes) while keeping identical baseline bounds")}
                  className="px-2.5 py-1.5 text-left text-xs text-slate-700 hover:bg-slate-100 border border-slate-200 rounded-lg font-semibold hover:border-slate-300 disabled:opacity-50 transition-colors cursor-pointer"
                >
                  💪 Bold Outlines
                </button>
                <button
                  id="btn-ai-enhance-slant"
                  disabled={aiLoading}
                  onClick={() => handleAiAction("Slant this character slightly to the right to create a hand-written italic effect relative to the baseline y=800")}
                  className="px-2.5 py-1.5 text-left text-xs text-slate-700 hover:bg-slate-100 border border-slate-200 rounded-lg font-semibold hover:border-slate-300 disabled:opacity-50 transition-colors cursor-pointer"
                >
                  🚀 Slant Right (Italic)
                </button>
              </div>

              {aiLoading && (
                <div id="ai-single-spinner" className="flex items-center gap-2 p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-600 font-medium">
                  <div className="w-4 h-4 rounded-full border-t-2 border-slate-800 animate-spin" />
                  <span>Gemini is optimizing coordinates...</span>
                </div>
              )}

              {aiNotes && (
                <div id="ai-single-feedback" className="p-3 bg-blue-50/60 border border-blue-100 text-[10px] text-blue-700 font-medium rounded-xl leading-relaxed">
                  {aiNotes}
                </div>
              )}
            </div>
          </div>

          {/* Bottom Save & Apply buttons */}
          <div className="flex gap-3 pt-6 border-t border-slate-100">
            <button
              id="btn-save-workbench"
              onClick={handleSaveClick}
              className="flex-1 py-2.5 bg-slate-800 hover:bg-slate-900 active:scale-95 text-xs text-white rounded-xl font-bold flex items-center justify-center gap-1.5 shadow-sm hover:shadow-md cursor-pointer transition-all"
            >
              <Check className="w-4 h-4" />
              Apply changes
            </button>
            <button
              id="btn-cancel-workbench"
              onClick={onClose}
              className="px-4 py-2.5 text-xs text-slate-600 hover:text-slate-800 bg-slate-50 hover:bg-slate-100 rounded-xl font-bold border border-slate-200 cursor-pointer transition-all"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
