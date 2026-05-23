import React, { useState } from 'react';
import { FileText, AlignLeft, AlignCenter, AlignRight, Underline, Palette, Sparkles } from 'lucide-react';

interface DocumentEditorProps {
  fontFamilyName: string;
  fontUrl: string; // The active font BLOB url
}

export default function DocumentEditor({ fontFamilyName, fontUrl }: DocumentEditorProps) {
  const [fontSize, setFontSize] = useState(24);
  const [lineHeight, setLineHeight] = useState(1.5);
  const [letterSpacing, setLetterSpacing] = useState(1); // represented in px
  const [textAlign, setTextAlign] = useState<'left' | 'center' | 'right' | 'justify'>('left');
  const [paperStyle, setPaperStyle] = useState<'lined' | 'dotted' | 'blank' | 'grid'>('lined');
  const [penColor, setPenColor] = useState('#1e293b'); // default charcoal slate-800
  const [text, setText] = useState(
    `Dearest Handwriting Lover,\n\nThis is a live preview test page for your creative handwritten font. As you upload your writing or tweak curves in the editor, your shifts will immediately compile here!\n\nCheck out how well the kerning and connections work by typing anything you wish on this interactive lined school workbook page.\n\n"The quick brown fox jumps over the lazy dog!"\n0123456789 + - =`
  );

  const sampleTexts = {
    pangram1: "The quick brown fox jumps over the lazy dog.",
    pangram2: "Pack my box with five dozen liquor jugs.",
    journal: `May 23rd, 2026\n\nToday I crafted a digital font of my own handwriting. It is absolutely amazing! The letters feel warm and authentic, and they connect seamlessly. I can download this font file and install it directly on my laptop to write letters in MS Word or export clean diaries in PDF format.`,
    alphabet: "ABCDEFGHIJKLMNOPQRSTUVWXYZ\nabcdefghijklmnopqrstuvwxyz\n0123456789\n! ? . , - + ="
  };

  const handleApplySample = (key: keyof typeof sampleTexts) => {
    setText(sampleTexts[key]);
  };

  // Inline theme backgrounds for school paper effect
  const getPaperBackgroundClass = () => {
    switch (paperStyle) {
      case 'lined':
        return 'bg-lined-sheet';
      case 'dotted':
        return 'bg-dotted-sheet';
      case 'grid':
        return 'bg-grid-sheet';
      case 'blank':
      default:
        return 'bg-white';
    }
  };

  return (
    <div className="space-y-6">
      {/* Dynamic inline styles for notebook backgrounds */}
      <style>{`
        .bg-lined-sheet {
          background-color: #fafaf9;
          background-image: linear-gradient(#e2e8f0 1px, transparent 1px);
          background-size: 100% 2.2rem;
          line-height: 2.2rem;
        }
        .bg-dotted-sheet {
          background-color: #fafaf9;
          background-image: radial-gradient(#cbd5e1 1px, transparent 1px);
          background-size: 1.5rem 1.5rem;
        }
        .bg-grid-sheet {
          background-color: #fafaf9;
          background-image: linear-gradient(#e2e8f0 1px, transparent 1px), linear-gradient(90deg, #e2e8f0 1px, transparent 1px);
          background-size: 2rem 2rem;
        }
      `}</style>

      {/* Editor control panel */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 bg-white p-4 rounded-xl border border-slate-100 shadow-xs">
        {/* Font size & heights */}
        <div className="space-y-3">
          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Sizing & Layout</label>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <span className="text-[10px] font-medium text-slate-500 block mb-1">Font Size: {fontSize}px</span>
              <input
                type="range"
                id="word-editor-size"
                min="14"
                max="60"
                value={fontSize}
                onChange={(e) => setFontSize(Number(e.target.value))}
                className="w-full h-1 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-slate-800"
              />
            </div>
            <div>
              <span className="text-[10px] font-medium text-slate-500 block mb-1">Letter Spacing: {letterSpacing}px</span>
              <input
                type="range"
                id="word-editor-spacing"
                min="-4"
                max="10"
                value={letterSpacing}
                onChange={(e) => setLetterSpacing(Number(e.target.value))}
                className="w-full h-1 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-slate-800"
              />
            </div>
          </div>
        </div>

        {/* Paper & Ink color selection */}
        <div className="space-y-3">
          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Paper Style & Color</label>
          <div className="flex gap-2">
            {/* Paper style dropdown */}
            <select
              id="word-editor-paper-bg"
              value={paperStyle}
              onChange={(e) => setPaperStyle(e.target.value as any)}
              className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5 focus:outline-hidden font-medium text-slate-700 cursor-pointer"
            >
              <option value="lined">Lined Paper</option>
              <option value="dotted">Dotted Sheet</option>
              <option value="grid">Graph Grid</option>
              <option value="blank">Plain Blank</option>
            </select>

            {/* Ink options */}
            <div className="flex items-center gap-1.5 border border-slate-200 bg-slate-50 rounded-lg p-1">
              {[
                { color: '#1e293b', label: 'Slate black' },
                { color: '#1d4ed8', label: 'Ink blue' },
                { color: '#b91c1c', label: 'Pencil red' },
                { color: '#15803d', label: 'Felt green' }
              ].map((c) => (
                <button
                  key={c.color}
                  id={`ink-btn-${c.color.replace('#', '')}`}
                  onClick={() => setPenColor(c.color)}
                  title={c.label}
                  className={`w-4 h-4 rounded-full border cursor-pointer transition-all ${
                    penColor === c.color ? 'ring-2 ring-slate-400 border-white scale-110' : 'border-slate-300'
                  }`}
                  style={{ backgroundColor: c.color }}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Alignment & Utilities */}
        <div className="space-y-3">
          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Text Alignment</label>
          <div className="flex gap-1 bg-slate-50 p-0.5 rounded-lg border border-slate-200/60 w-fit">
            {(['left', 'center', 'right', 'justify'] as const).map((align) => (
              <button
                key={align}
                id={`align-btn-${align}`}
                onClick={() => setTextAlign(align)}
                className={`p-1.5 rounded-md cursor-pointer transition-all ${
                  textAlign === align ? 'bg-white text-slate-800 shadow-xs border border-slate-200/60' : 'text-slate-400 hover:text-slate-700'
                }`}
              >
                {align === 'left' && <AlignLeft className="w-4 h-4" />}
                {align === 'center' && <AlignCenter className="w-4 h-4" />}
                {align === 'right' && <AlignRight className="w-4 h-4" />}
                {align === 'justify' && <FileText className="w-4 h-4" />}
              </button>
            ))}
          </div>
        </div>

        {/* Quick Samples templates */}
        <div className="space-y-3">
          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Pangram Templates</label>
          <div className="flex flex-wrap gap-1">
            <button
              id="btn-sample-pangram1"
              onClick={() => handleApplySample('pangram1')}
              className="text-[10px] font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded px-2 py-1 cursor-pointer transition-colors"
            >
              Fox Pangram
            </button>
            <button
              id="btn-sample-pangram2"
              onClick={() => handleApplySample('pangram2')}
              className="text-[10px] font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded px-2 py-1 cursor-pointer transition-colors"
            >
              Box Pangram
            </button>
            <button
              id="btn-sample-journal"
              onClick={() => handleApplySample('journal')}
              className="text-[10px] font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded px-2 py-1 cursor-pointer transition-colors"
            >
              Diary Log
            </button>
            <button
              id="btn-sample-alphabet"
              onClick={() => handleApplySample('alphabet')}
              className="text-[10px] font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded px-2 py-1 cursor-pointer transition-colors"
            >
              Full GlyphSet
            </button>
          </div>
        </div>
      </div>

      {/* Simulated notebook writing paper */}
      <div className="relative shadow-md rounded-2xl border border-slate-200/80 overflow-hidden bg-stone-50 min-h-[460px] flex flex-col">
        {/* Left red school-paper vertical margin binder line */}
        <div className="absolute top-0 bottom-0 left-12 w-0.5 bg-red-400/40 pointer-events-none" />

        {/* Textarea for actual typing */}
        <textarea
          id="handwriting-document-textarea"
          value={text}
          onChange={(e) => setText(e.target.value)}
          style={{
            fontFamily: `"${fontFamilyName}", sans-serif`,
            fontSize: `${fontSize}px`,
            lineHeight: lineHeight,
            letterSpacing: `${letterSpacing}px`,
            textAlign: textAlign,
            color: penColor,
          }}
          className={`flex-1 w-full p-16 pl-16 focus:outline-hidden resize-none overflow-y-auto ${getPaperBackgroundClass()} transition-all`}
          placeholder="Start writing to test your handcrafted font..."
        />
        
        {/* Active Font Status Indicator */}
        <div className="absolute bottom-4 right-4 flex items-center gap-1.5 bg-slate-800 text-white rounded-full px-3 py-1 font-mono text-[9px] font-bold border border-slate-700 shadow-lg">
          <div className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
          <span>ACTIVE FAMILY: {fontFamilyName}</span>
        </div>
      </div>
    </div>
  );
}
