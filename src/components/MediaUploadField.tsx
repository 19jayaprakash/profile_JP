import React, { useRef, useState } from 'react';
import { ExternalLink, FileText, Image as ImageIcon, Loader2, Upload, X } from 'lucide-react';
import { uploadAdminMedia } from '../lib/portfolioService';

export interface MediaPreset {
  label: string;
  url: string;
}

interface MediaUploadFieldProps {
  label: string;
  value: string;
  kind: 'image' | 'pdf';
  onChange: (nextUrl: string) => void;
  maxLength?: number;
  placeholder?: string;
  presets?: MediaPreset[];
  uploadedLibrary?: { fileName: string; url: string; kind: 'image' | 'pdf' }[];
  onUploaded?: (item: { fileName: string; url: string; kind: 'image' | 'pdf' }) => void;
}

const inputClass =
  'w-full px-3.5 py-2.5 rounded-lg border border-neutral-200 dark:border-zinc-800 bg-neutral-50 dark:bg-[#09090B] text-sm text-neutral-950 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-neutral-900 dark:focus:ring-white transition-shadow font-mono';

export function MediaUploadField({
  label,
  value,
  kind,
  onChange,
  maxLength = 1000,
  placeholder,
  presets,
  uploadedLibrary,
  onUploaded,
}: MediaUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewFailed, setPreviewFailed] = useState(false);

  const accept =
    kind === 'pdf'
      ? 'application/pdf,.pdf'
      : 'image/jpeg,image/png,image/webp,image/gif';

  const matchingUploads = (uploadedLibrary || []).filter((item) => item.kind === kind);

  const handleUrlChange = (nextUrl: string) => {
    setPreviewFailed(false);
    if (nextUrl.trim().length > maxLength) {
      setError(`URL exceeds ${maxLength} characters (currently ${nextUrl.trim().length}).`);
    } else {
      setError(null);
    }
    onChange(nextUrl);
  };

  const handleFileChange = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setPreviewFailed(false);
    setUploading(true);
    try {
      const result = await uploadAdminMedia(file, kind);
      if (result.url.length > maxLength) {
        setError(`Uploaded URL exceeds the ${maxLength}-character limit.`);
        return;
      }
      onChange(result.url);
      onUploaded?.({ fileName: result.fileName, url: result.url, kind });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
      if (inputRef.current) {
        inputRef.current.value = '';
      }
    }
  };

  return (
    <div className="space-y-3 rounded-xl border border-neutral-200 dark:border-zinc-800 bg-white dark:bg-[#09090B]/60 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-neutral-500 dark:text-zinc-400 inline-flex items-center gap-1.5">
          {kind === 'pdf' ? (
            <FileText className="w-3.5 h-3.5" />
          ) : (
            <ImageIcon className="w-3.5 h-3.5" />
          )}
          {label}
        </span>

        <div className="flex items-center gap-2">
          <input
            ref={inputRef}
            type="file"
            accept={accept}
            onChange={(e) => void handleFileChange(e.target.files?.[0])}
            className="hidden"
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-neutral-950 text-white dark:bg-white dark:text-neutral-950 hover:opacity-85 disabled:opacity-50 font-mono text-[11px] uppercase tracking-wider cursor-pointer transition-opacity"
          >
            {uploading ? (
              <Loader2 className="w-3 h-3 animate-spin" />
            ) : (
              <Upload className="w-3 h-3" />
            )}
            {uploading ? 'Uploading...' : kind === 'pdf' ? 'Upload PDF' : 'Upload Image'}
          </button>

          {value && (
            <button
              type="button"
              onClick={() => handleUrlChange('')}
              aria-label={`Clear ${label}`}
              className="p-1.5 rounded-full border border-neutral-200 dark:border-zinc-700 text-neutral-500 hover:text-neutral-950 dark:hover:text-white cursor-pointer transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* URL Input */}
      <input
        type="text"
        value={value}
        onChange={(e) => handleUrlChange(e.target.value)}
        placeholder={
          placeholder ||
          (kind === 'pdf'
            ? '/assets/aistudio/resume.pdf or https://...'
            : '/uploads/... or https://...')
        }
        className={inputClass}
      />

      {error && (
        <p role="alert" className="text-xs font-mono text-rose-600 dark:text-rose-400 break-words">
          {error}
        </p>
      )}

      {/* Live Preview */}
      {value && kind === 'image' && (
        <div className="flex items-center gap-4 pt-1">
          {previewFailed ? (
            <div className="px-3 py-2 rounded-lg border border-neutral-200 dark:border-zinc-800 bg-neutral-50 dark:bg-zinc-900 font-mono text-[11px] text-neutral-500 dark:text-zinc-400">
              Preview unavailable — check URL
            </div>
          ) : (
            <div className="w-28 h-16 rounded-lg overflow-hidden border border-neutral-200 dark:border-zinc-800 bg-neutral-100 dark:bg-zinc-900 shrink-0">
              <img
                src={value}
                alt={label}
                onError={() => setPreviewFailed(true)}
                className="w-full h-full object-cover"
              />
            </div>
          )}
          <a
            href={value}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-neutral-500 dark:text-zinc-400 hover:text-neutral-950 dark:hover:text-white"
          >
            Preview Full
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      )}

      {value && kind === 'pdf' && (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-neutral-200 dark:border-zinc-800 bg-neutral-50 dark:bg-[#111113] px-3.5 py-2.5">
          <span className="font-mono text-xs text-neutral-700 dark:text-zinc-300 truncate">
            {value.split('/').pop() || value}
          </span>
          <a
            href={value}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-neutral-950 dark:text-white hover:underline shrink-0"
          >
            Open PDF
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      )}

      {/* Built-in Presets */}
      {presets && presets.length > 0 && kind === 'image' && (
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-neutral-400 dark:text-zinc-500 mr-1">
            Presets:
          </span>
          {presets.map((preset) => (
            <button
              key={preset.url}
              type="button"
              onClick={() => onChange(preset.url)}
              className={`px-2.5 py-1 rounded-full border font-mono text-[10px] uppercase tracking-wider cursor-pointer transition-colors ${
                value === preset.url
                  ? 'bg-neutral-950 text-white border-neutral-950 dark:bg-white dark:text-neutral-950 dark:border-white'
                  : 'border-neutral-200 dark:border-zinc-800 text-neutral-600 dark:text-zinc-400 hover:border-neutral-950 dark:hover:border-white'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
      )}

      {/* Previously Uploaded Files */}
      {matchingUploads.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-neutral-200/70 dark:border-zinc-800/70">
          <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-neutral-400 dark:text-zinc-500 mr-1">
            Uploaded:
          </span>
          {matchingUploads.slice(0, 6).map((item) => (
            <button
              key={item.url}
              type="button"
              onClick={() => onChange(item.url)}
              className={`px-2.5 py-1 rounded-full border font-mono text-[10px] tracking-wider cursor-pointer transition-colors ${
                value === item.url
                  ? 'bg-neutral-950 text-white border-neutral-950 dark:bg-white dark:text-neutral-950 dark:border-white'
                  : 'border-neutral-200 dark:border-zinc-800 text-neutral-600 dark:text-zinc-400 hover:border-neutral-950 dark:hover:border-white'
              }`}
            >
              {item.fileName.slice(0, 12)}…
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
