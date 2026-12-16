import React, { useRef, useState } from 'react';
import { Image as ImageIcon, Loader2, Trash2, Upload } from 'lucide-react';
import { uploadMediaFile } from '../lib/firebase';

interface MediaUploaderProps {
  label: string;
  value: string;
  onChange: (url: string) => void;
  folder: string;
  aspectClass?: string;
  maxDim?: number;
  helperText?: string;
}

export const MediaUploader: React.FC<MediaUploaderProps> = ({
  label,
  value,
  onChange,
  folder,
  aspectClass = 'h-32 w-full',
  maxDim = 900,
  helperText,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setImgError(false);
    setStatusMsg('');

    try {
      const res = await uploadMediaFile(file, folder, { maxDim, quality: 0.8 });
      onChange(res.url);
      setStatusMsg(res.via === 'storage' ? 'Uploaded to Firebase Storage' : 'Optimized and ready');
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label className="text-xs font-medium text-neutral-700">{label}</label>
        {statusMsg && <span className="text-[11px] text-neutral-500">{statusMsg}</span>}
      </div>

      <div className="flex flex-col sm:flex-row gap-3 items-start">
        <div
          className={`${aspectClass} sm:w-36 shrink-0 rounded-lg border border-neutral-200 bg-neutral-100 overflow-hidden flex items-center justify-center relative`}
        >
          {value && !imgError ? (
            <img
              src={value}
              alt={label}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="flex flex-col items-center justify-center text-neutral-400 p-2 text-center">
              <ImageIcon className="w-5 h-5 mb-1" />
              <span className="text-[11px]">No media</span>
            </div>
          )}
        </div>

        <div className="flex-1 w-full space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={uploading}
              className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-lg border border-neutral-300 bg-white text-neutral-900 hover:bg-neutral-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              {uploading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Upload className="w-3.5 h-3.5" />
              )}
              <span>{uploading ? 'Processing...' : 'Upload Image'}</span>
            </button>

            {value && (
              <button
                type="button"
                onClick={() => {
                  onChange('');
                  setImgError(false);
                  setStatusMsg('');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-neutral-200 text-neutral-600 hover:text-red-600 hover:border-red-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Remove</span>
              </button>
            )}
          </div>

          <input
            type="url"
            value={value}
            onChange={(e) => {
              setImgError(false);
              onChange(e.target.value);
            }}
            placeholder="Or paste an image URL (https://...)"
            className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-200 bg-white text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:border-neutral-900"
          />
          {helperText && <p className="text-[11px] text-neutral-500">{helperText}</p>}
        </div>
      </div>
    </div>
  );
};
