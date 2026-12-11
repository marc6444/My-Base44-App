import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { cn } from "@/lib/utils";

export default function PrivateImage({ fileUri, alt, className }) {
  const [url, setUrl] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    setUrl(null);
    setFailed(false);
    base44.integrations.Core.CreateFileSignedUrl({ file_uri: fileUri })
      .then((res) => {
        if (alive) setUrl(res.signed_url);
      })
      .catch(() => {
        if (alive) setFailed(true);
      });
    return () => {
      alive = false;
    };
  }, [fileUri]);

  if (failed) {
    return <div className="grid h-full w-full place-items-center text-[12px] text-muted-foreground">Indisponible</div>;
  }
  if (!url) return <div className="h-full w-full animate-pulse bg-foreground/[0.06]" />;
  return (
    <img
      src={url}
      alt={alt || "Photo de la tâche"}
      className={cn("h-full w-full object-cover", className)}
      loading="lazy"
    />
  );
}