'use client';
import { useRef, useState } from 'react';
import { FileText, Loader2, Paperclip, X, Mic, PlayCircle, Image as ImageIcon } from 'lucide-react';
import { mediaUrl, uploadFile } from '@/lib/api';
import type { Media } from '@/lib/types';
import { useToast } from './providers';
import { Button } from './ui';

/** Media is shown as-is for people to watch, listen and read. No transcription, no processing. */
export function MediaView({ items }: { items: Media[] }) {
  if (!items.length) return null;
  return (
    <div className="space-y-4">
      {items.map(m => (
        <figure key={m.id} className="overflow-hidden rounded-2xl border border-line bg-surface">
          {m.kind === 'video' && <video controls preload="metadata" className="aspect-video w-full bg-ink" src={mediaUrl(m.url)} />}
          {m.kind === 'image' && <img src={mediaUrl(m.url)} alt={m.name} className="max-h-[520px] w-full object-contain bg-paper" loading="lazy" />}
          {m.kind === 'audio' && <div className="p-4"><audio controls preload="metadata" className="w-full" src={mediaUrl(m.url)} /></div>}
          {m.kind === 'document' && <a href={mediaUrl(m.url)} target="_blank" rel="noreferrer" className="flex items-center gap-3 p-4 hover:bg-paper"><FileText className="size-8 text-legacy-500" /><span className="font-medium">{m.name}</span><span className="ml-auto text-sm text-brand-700">Open</span></a>}
          {m.kind !== 'document' && <figcaption className="border-t border-line px-4 py-2 text-xs text-muted">{m.name}</figcaption>}
        </figure>
      ))}
    </div>
  );
}

const ICON = { video: PlayCircle, audio: Mic, image: ImageIcon, document: FileText };

export function MediaUploader({ value, onChange }: { value: Media[]; onChange: (m: Media[]) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  async function pick(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    const added: Media[] = [];
    for (const f of Array.from(files).slice(0, 8 - value.length)) {
      try { const r = await uploadFile(f); added.push({ id: r.id, url: r.url, kind: r.kind, name: r.name, size: r.size }); }
      catch (e) { toast('error', `${f.name}: ${(e as Error).message}`); }
    }
    onChange([...value, ...added]); setBusy(false);
    if (input.current) input.current.value = '';
  }
  return (
    <div className="space-y-3">
      {value.map(m => { const I = ICON[m.kind]; return (
        <div key={m.id} className="flex items-center gap-3 rounded-xl border border-line bg-paper px-3 py-2 text-sm">
          <I className="size-4 text-legacy-500" /><span className="flex-1 truncate">{m.name}</span><span className="text-xs capitalize text-faint">{m.kind}</span>
          <button type="button" aria-label={`Remove ${m.name}`} onClick={() => onChange(value.filter(x => x.id !== m.id))} className="text-faint hover:text-danger-500"><X className="size-4" /></button>
        </div>
      ); })}
      <input ref={input} type="file" multiple hidden accept="image/*,video/mp4,video/webm,video/quicktime,audio/*,application/pdf" onChange={e => pick(e.target.files)} />
      <Button type="button" variant="secondary" size="sm" onClick={() => input.current?.click()} disabled={busy || value.length >= 8} icon={busy ? <Loader2 className="size-4 animate-spin" /> : <Paperclip className="size-4" />}>{busy ? 'Uploading…' : 'Attach video, audio, images or PDF'}</Button>
      <p className="text-xs text-muted">Video up to 100 MB, audio 30 MB, images 8 MB, PDF 15 MB. Viewers watch or listen directly; nothing is transcribed.</p>
    </div>
  );
}
