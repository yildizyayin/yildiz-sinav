import { useEffect, useRef, useState } from 'react';
import type { PublicBook, TapResult } from './LiveBookReader';

/**
 * Keşif Lab (owner, 14 Dec 2026). Our 3D laboratory page runs in a frame of the same origin. It learns the task prompts
 * from here, and every tap on a part comes here; the server grades it (the answers are never in the page).
 */
export function LabFrame({ book, onTap, onAllDone, fill }: { book: PublicBook; onTap: (taskId: string, choiceId: string) => Promise<TapResult>; onAllDone: () => void; fill?: boolean }) {
  const frame = useRef<HTMLIFrameElement | null>(null);
  const [done, setDone] = useState<string[]>([]);
  const xr = book.lab?.scene === '/kesif-lab/uzay-xr.html';
  const tasks = book.pages.map((p) => p.task).filter((t): t is NonNullable<typeof t> => Boolean(t && t.need > 0));
  const send = (m: any) => frame.current?.contentWindow?.postMessage({ src: 'anunex', ...m }, window.location.origin);

  useEffect(() => {
    const on = async (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.source !== frame.current?.contentWindow || e.data?.src !== 'kesif-lab') return;
      const d = e.data;
      if (d.type === 'ready') send({ type: 'tasks', tasks: tasks.map((t) => ({ id: t.id, prompt: t.prompt, hint: (t as any).hint || '', ...(xr ? { options: t.options } : {}) })), done });
      if (d.type === 'pick' && typeof d.taskId === 'string' && typeof d.part === 'string') {
        try {
          const r = await onTap(d.taskId, d.part);
          if (r.done) setDone((x) => (x.includes(d.taskId) ? x : [...x, d.taskId]));
          send({ type: 'result', part: d.part, correct: r.correct, message: r.message, done: r.done });
        } catch (err: any) { send({ type: 'result', part: d.part, correct: false, message: err?.message || 'Bağlantı sorunu; bir daha dene.' }); }
      }
      if (d.type === 'all-done' && (!xr || tasks.every(t => done.includes(t.id)))) onAllDone();
    };
    window.addEventListener('message', on);
    return () => window.removeEventListener('message', on);
  });

  // full screen (owner, 15 Dec 2026): the lab fills the whole cover; its own page shows the hints
  if (fill) return <iframe ref={frame} title={book.cover.title} src={book.lab!.scene} allow={xr ? "fullscreen; camera 'self'" : "fullscreen"} />;
  return <div style={{ display: 'grid', gap: 8 }}>
    <iframe ref={frame} title={book.cover.title} src={book.lab!.scene} allow={xr ? "fullscreen; camera 'self'" : "fullscreen"}
      style={{ width: '100%', height: 'min(78vh, 760px)', minHeight: 460, border: 0, borderRadius: 18, background: '#0b1030' }} />
    <div className="lb-hint">Modeli parmağınla döndür · iki parmakla yakınlaştır · <b>Görev</b> sekmesinde parçaları bul ({done.length}/{tasks.length})</div>
  </div>;
}
