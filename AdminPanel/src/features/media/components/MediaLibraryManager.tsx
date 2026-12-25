'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Image as ImageIcon,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react';
import { env } from '@/shared/config/env';
import { apiRequest } from '@/shared/lib/apiClient';
import { cn } from '@/shared/lib/cn';

interface MediaItem {
  id: number;
  filename: string;
  originalName: string;
  url: string;
  mimeType: string;
  sizeBytes: number;
  folder: string;
  altText: string | null;
  createdAt: string;
}

const FOLDERS = ['all', 'general', 'properties', 'banners', 'blog', 'agents'] as const;

export function MediaLibraryManager() {
  const [items, setItems] = useState<MediaItem[]>([]);
  const [folder, setFolder] = useState<string>('all');
  const [uploadFolder, setUploadFolder] = useState<string>('properties');
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadMedia = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const list = await apiRequest<MediaItem[]>(`/media?folder=${encodeURIComponent(folder)}`, {
        method: 'GET',
        cache: 'no-store',
      });
      setItems(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load media library');
    } finally {
      setIsLoading(false);
    }
  }, [folder]);

  useEffect(() => {
    void loadMedia();
  }, [loadMedia]);

  const notify = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback((prev) => (prev === msg ? null : prev)), 3500);
  };

  const handleUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setIsUploading(true);
    setError(null);
    try {
      const formData = new FormData();
      Array.from(files).forEach((f) => formData.append('files', f));
      formData.append('folder', uploadFolder);
      const token =
        typeof window !== 'undefined' ? window.localStorage.getItem('mtm_admin_token') : null;
      const res = await fetch(`${env.apiUrl.replace(/\/$/, '')}/media/upload`, {
        method: 'POST',
        credentials: 'include',
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        body: formData,
      });
      const json = (await res.json()) as { success: boolean; error?: { message: string } };
      if (!res.ok || !json.success) {
        throw new Error(json.error?.message || 'Upload failed');
      }
      notify(`Uploaded ${files.length} file(s).`);
      await loadMedia();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setIsUploading(false);
    }
  };

  const handleDelete = async (item: MediaItem) => {
    setError(null);
    try {
      await apiRequest(`/media/${item.id}`, { method: 'DELETE' });
      setItems((prev) => prev.filter((m) => m.id !== item.id));
      notify(`Deleted "${item.originalName}".`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete blocked or failed');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#142B45]/10 text-[#142B45]">
            <ImageIcon className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
              Media Library ({items.length})
            </h1>
            <p className="text-xs text-slate-500 sm:text-sm">
              Upload, organize, copy reusable asset URLs, and safely protect images linked to published listings.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={uploadFolder}
            onChange={(e) => setUploadFolder(e.target.value)}
            className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium capitalize"
          >
            {FOLDERS.filter((f) => f !== 'all').map((f) => (
              <option key={f} value={f}>
                Folder: {f}
              </option>
            ))}
          </select>
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#142B45] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0D1D30]">
            <Upload className="h-4 w-4 text-[#C5A46D]" />
            {isUploading ? 'Uploading...' : 'Upload Images'}
            <input
              type="file"
              multiple
              accept="image/*"
              className="hidden"
              onChange={(e) => void handleUpload(e.target.files)}
            />
          </label>
          <button
            type="button"
            onClick={() => void loadMedia()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700"
          >
            <RefreshCw className={cn('h-3.5 w-3.5', isLoading && 'animate-spin')} />
          </button>
        </div>
      </div>

      {feedback && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4" />
          <span>{feedback}</span>
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
          {error}
        </div>
      )}

      <div className="flex flex-wrap gap-1.5 rounded-2xl border border-slate-200 bg-white p-3">
        {FOLDERS.map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFolder(f)}
            className={cn(
              'rounded-lg px-3 py-1.5 text-xs font-medium capitalize',
              folder === f ? 'bg-[#142B45] text-white' : 'bg-slate-100 text-slate-600',
            )}
          >
            {f}
          </button>
        ))}
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-xs text-slate-500">
          No uploaded media files in this folder yet. Click &ldquo;Upload Images&rdquo; to add property photos, banners, or floor plans.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {items.map((item) => (
            <div
              key={item.id}
              className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs"
            >
              <img
                src={item.url}
                alt={item.altText || item.originalName}
                className="h-40 w-full bg-slate-100 object-cover"
              />
              <div className="space-y-2 p-3 text-xs">
                <p className="truncate font-semibold text-slate-900" title={item.originalName}>
                  {item.originalName}
                </p>
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 capitalize">{item.folder}</span>
                  <span>{Math.max(1, Math.round(item.sizeBytes / 1024))} KB</span>
                </div>
                <div className="flex items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard?.writeText(item.url);
                      notify('Copied media URL to clipboard.');
                    }}
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Copy className="h-3 w-3" /> Copy URL
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(item)}
                    className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
