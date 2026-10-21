import { useState } from "react";
import { Film, VideoOff } from "lucide-react";
import { GlassPanel, GlassTabs } from "../ui/Glass";

function MediaItem({ item }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <div className="glass-soft grid aspect-video place-items-center rounded-xl p-4 text-center">
        <div>
          <VideoOff className="mx-auto mb-2 text-faint" size={22} />
          <p className="text-sm font-medium">Media not available</p>
          <p className="mt-1 text-xs text-muted">Copy the file to <code className="notranslate text-[11px]">public{item.src}</code></p>
        </div>
      </div>
    );
  }
  if (item.type === "image") {
    return <img src={item.src} alt={item.title} className="aspect-video w-full rounded-xl object-cover" onError={() => setFailed(true)} />;
  }
  return (
    <video key={item.src} className="aspect-video w-full rounded-xl bg-black object-cover" autoPlay muted loop playsInline controls preload="metadata" onError={() => setFailed(true)}>
      <source src={encodeURI(item.src)} type="video/mp4" onError={() => setFailed(true)} />
    </video>
  );
}

export default function MediaPanel({ media, title, onClose }) {
  const [idx, setIdx] = useState(0);
  const item = media[Math.min(idx, media.length - 1)];
  return (
    <GlassPanel title={`${title} media`} icon={Film} onClose={onClose}>
      {media.length > 1 && (
        <GlassTabs className="mb-3 flex w-full overflow-x-auto" value={idx} onChange={setIdx} tabs={media.map((m, i) => ({ value: i, label: m.title }))} />
      )}
      <MediaItem item={item} />
      <p className="mt-2 text-xs text-muted">{item.title}</p>
    </GlassPanel>
  );
}
