import React, { useState, useRef } from 'react';
import { UploadCloud, Image, Sparkles, FileSpreadsheet, Eye, HelpCircle, Check, AlertCircle } from 'lucide-react';
import { AiAnalysisResult, UserGlyph } from '../types';

interface AiPanelProps {
  onAnalyzeComplete: (result: AiAnalysisResult) => void;
  onEnhanceAll: (instruction: string) => Promise<void>;
  loading: boolean;
}

export default function AiPanel({ onAnalyzeComplete, onEnhanceAll, loading }: AiPanelProps) {
  const [localLoading, setLocalLoading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [fileName, setFileName] = useState('');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [errorText, setErrorText] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [optimizationLoading, setOptimizationLoading] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      processImageFile(file);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processImageFile(e.target.files[0]);
    }
  };

  const processImageFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setErrorText('Please upload an image file (PNG, JPG, or JPEG)');
      return;
    }
    setErrorText('');
    setFileName(file.name);
    
    // Create preview
    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result) {
        setPreviewUrl(event.target.result as string);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAnalyzeDraftSubmit = async () => {
    if (!previewUrl) return;
    setLocalLoading(true);
    setErrorText('');
    setSuccessMsg('');

    try {
      const response = await fetch('/api/analyze-handwriting', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          imageData: previewUrl,
          mimeType: 'image/png',
        }),
      });

      if (!response.ok) {
        throw new Error(`Extraction failed direct: ${response.statusText}`);
      }

      const result = await response.json();
      if (result.error) {
        throw new Error(result.error);
      }

      setSuccessMsg('Successfully analyzed handwriting and extracted vector glyph coordinates!');
      onAnalyzeComplete(result);
    } catch (err: any) {
      console.error(err);
      setErrorText(err.message || 'Something went wrong analyzing the handwriting sheet.');
    } finally {
      setLocalLoading(false);
    }
  };

  const handleApplyGlobalOptimize = async (instruction: string) => {
    setOptimizationLoading(true);
    setErrorText('');
    setSuccessMsg('');
    try {
      await onEnhanceAll(instruction);
      setSuccessMsg(`Optimized entire font system based on instruction: "${instruction}"!`);
    } catch (err: any) {
      setErrorText(`Global optimization failed: ${err.message || 'Server error'}`);
    } finally {
      setOptimizationLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {/* Upload Column */}
      <div className="space-y-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-2xs space-y-4">
          <div className="flex items-center gap-1.5 text-slate-700">
            <UploadCloud className="w-5 h-5 text-slate-500" />
            <h3 className="text-sm font-bold">1. Upload Handwriting Sample</h3>
          </div>
          <p className="text-xs text-slate-400">
            Take a photo of a piece of paper where you have written alphabet letters (or write them inside a grid sheet) and drag it below. Our server-side Gemini AI extracts coordinates and extrapolates all remaining characters!
          </p>

          {/* Interactive Drag Drop Box */}
          <div
            id="drag-drop-zone"
            onDragEnter={handleDrag}
            onDragOver={handleDrag}
            onDragLeave={handleDrag}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`relative flex flex-col items-center justify-center p-8 border-2 border-dashed rounded-xl cursor-pointer transition-all ${
              dragActive
                ? 'border-slate-800 bg-slate-50'
                : previewUrl
                ? 'border-green-300 bg-green-50/10'
                : 'border-slate-200 hover:border-slate-400 bg-slate-50/50'
            }`}
          >
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept="image/*"
              className="hidden"
            />

            {previewUrl ? (
              <div className="space-y-3 text-center">
                <div className="mx-auto w-12 h-12 rounded-full bg-green-100 border border-green-200 flex items-center justify-center">
                  <Check className="w-6 h-6 text-green-600" />
                </div>
                <div className="text-xs font-semibold text-slate-750 max-w-[200px] truncate mx-auto">
                  {fileName}
                </div>
                <img
                  src={previewUrl}
                  alt="handwriting draft review"
                  className="mx-auto h-24 rounded-lg object-contain border border-slate-200 shadow-2xs"
                />
                <button
                  id="btn-trigger-reupload"
                  onClick={(e) => {
                    e.stopPropagation();
                    setPreviewUrl(null);
                    setFileName('');
                  }}
                  className="text-[10px] text-red-500 hover:underline font-bold cursor-pointer"
                >
                  Remove & Choose Another
                </button>
              </div>
            ) : (
              <div className="text-center space-y-2">
                <div className="mx-auto w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center border border-slate-200">
                  <Image className="w-6 h-6 text-slate-400" />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-700">Drag & drop your file here</p>
                  <p className="text-[10px] text-slate-400 font-medium">Or click to browse from device</p>
                </div>
              </div>
            )}
          </div>

          {/* Trigger button */}
          {previewUrl && (
            <button
              id="btn-submit-ai-analysis"
              onClick={handleAnalyzeDraftSubmit}
              disabled={localLoading}
              className="w-full flex items-center justify-center gap-2 py-2.5 bg-slate-800 hover:bg-slate-900 text-xs font-bold text-white rounded-xl shadow-sm hover:shadow-md disabled:opacity-50 transition-all cursor-pointer"
            >
              {localLoading ? (
                <>
                  <div className="w-4 h-4 rounded-full border-t-2 border-white animate-spin" />
                  <span>Gemini is extracting curves & paths...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Analyze & Extract font coordinates</span>
                </>
              )}
            </button>
          )}

          {/* Guidelines info drawer */}
          <div className="bg-slate-50 border border-slate-100 p-3.5 rounded-lg flex items-start gap-2.5">
            <HelpCircle className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
            <div className="text-[10px] text-slate-500 leading-relaxed space-y-1">
              <p className="font-bold text-slate-700">💡 Stylist Suggestion:</p>
              <p>For pristine outcomes, write a representative sentence cleanly on empty white paper (e.g., "The quick brown fox jumps over the lazy dog A B C D"). Gemini utilizes visual style transfer to construct all punctuation and numerals exactly matching your pen style!</p>
            </div>
          </div>
        </div>
      </div>

      {/* Global AI Style Adjustments Column */}
      <div className="space-y-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-2xs space-y-4">
          <div className="flex items-center gap-1.5 text-slate-700">
            <Sparkles className="w-5 h-5 text-slate-500" />
            <h3 className="text-sm font-bold">2. Self Enhancement (Full-Font AI Engine)</h3>
          </div>
          <p className="text-xs text-slate-400">
            Apply typographic optimization models globally to ALL characters at once. Perfect for smoothing out rough drawing curves, transforming a print style to cursive, or weight modifications.
          </p>

          <div className="grid grid-cols-1 gap-2.5">
            {[
              {
                id: 'all-smooth',
                title: '🪄 Global Outline smoothing',
                desc: 'Optimize vector spacing, streamline bezier handle tangents, and simplify coordinates to feel clean and uniform.',
                inst: 'Improve overall spacing, smooth rough corners in loops, streamline handle vectors uniformly.'
              },
              {
                id: 'all-align',
                title: '📏 Perfect Baseline alignment',
                desc: 'Adjust all glyph boundaries so characters sit nicely on baseline y=800 without jumping heights.',
                inst: 'Align the baseline of all characters accurately to have visual continuity, adjust lowercase letter centers.'
              },
              {
                id: 'all-slant',
                title: '📐 Slant right (Italicize style)',
                desc: 'Apply mathematical coordinate shears so the system exhibits uniform handwriting italic angles.',
                inst: 'Apply natural right-hand slanting/italicization to all character vectors while leaving heights proportional.'
              },
              {
                id: 'all-bold',
                title: '💪 Transform to Bold style',
                desc: 'Expand curves to increase pen weight thickness while leaving loop interiors clear for legibility.',
                inst: 'Increase stroke thickness globally to represent a bold/felt-tip pen style.'
              }
            ].map((opt) => (
              <button
                key={opt.id}
                id={`btn-enhance-all-${opt.id}`}
                disabled={optimizationLoading || loading}
                onClick={() => handleApplyGlobalOptimize(opt.inst)}
                className="text-left p-3 border border-slate-150 hover:border-slate-350 hover:bg-slate-50 rounded-xl transition-all disabled:opacity-50 flex justify-between items-start cursor-pointer group"
              >
                <div className="space-y-0.5">
                  <h4 className="text-xs font-bold text-slate-700 group-hover:text-slate-900 transition-colors">{opt.title}</h4>
                  <p className="text-[10px] text-slate-400 line-clamp-2 leading-relaxed">{opt.desc}</p>
                </div>
              </button>
            ))}
          </div>

          {optimizationLoading && (
            <div id="ai-global-spinner" className="flex items-center gap-2 p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-600 font-medium">
              <div className="w-4 h-4 rounded-full border-t-2 border-slate-800 animate-spin" />
              <span>Gemini is optimizing entire glyph set... This may take up to 10 seconds.</span>
            </div>
          )}
        </div>
      </div>

      {/* Feedback Messages block */}
      {(errorText || successMsg) && (
        <div id="feedback-alert-block" className="col-span-full">
          {errorText && (
            <div className="flex items-center gap-2.5 p-3.5 bg-red-50 border border-red-100 rounded-xl text-xs text-red-700 font-semibold leading-relaxed">
              <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
              <span>{errorText}</span>
            </div>
          )}

          {successMsg && (
            <div className="flex items-center gap-2.5 p-3.5 bg-green-50 border border-green-100 rounded-xl text-xs text-green-700 font-semibold leading-relaxed">
              <Check className="w-4 h-4 text-green-600 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
