import { useRef, useState } from "react";
import { Camera, ImagePlus, Images, Loader2, X } from "lucide-react";
import { base44 } from "@/api/base44Client";
import PrivateImage from "@/components/task-detail/PrivateImage";
import PhotoLightbox from "@/components/task-detail/PhotoLightbox";
import BottomSheet, { SheetRow } from "@/components/ui/BottomSheet";
import { cn } from "@/lib/utils";

export default function PhotoSection({ images, onChange }) {
  const galleryRef = useRef(null);
  const cameraRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [viewing, setViewing] = useState(null);
  const [sourceOpen, setSourceOpen] = useState(false);

  const handleFiles = async (fileList) => {
    const files = Array.from(fileList ?? []);
    if (!files.length) return;
    setUploading(true);
    try {
      const added = [];
      for (const file of files) {
        const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file });
        added.push({ file_uri, name: file.name });
      }
      await onChange([...images, ...added]);
    } finally {
      setUploading(false);
      if (galleryRef.current) galleryRef.current.value = "";
      if (cameraRef.current) cameraRef.current.value = "";
    }
  };

  const remove = (index) => onChange(images.filter((_, i) => i !== index));

  const pickSource = (input) => {
    setSourceOpen(false);
    input.current?.click();
  };

  return (
    <div>
      {images.length === 0 ? (
        <button
          type="button"
          onClick={() => setSourceOpen(true)}
          disabled={uploading}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-border py-8 text-sm text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary"
        >
          {uploading ? <Loader2 className="size-4 animate-spin" /> : <ImagePlus className="size-4" strokeWidth={1.7} />}
          {uploading ? "Envoi…" : "Ajouter des photos"}
        </button>
      ) : (
        <div className="grid grid-cols-3 gap-2">
          {images.map((image, index) => (
            <div
              key={`${image.file_uri}-${index}`}
              className="group relative aspect-square overflow-hidden rounded-2xl bg-foreground/[0.06]"
            >
              <button
                type="button"
                onClick={() => setViewing(index)}
                aria-label="Agrandir la photo"
                className="block h-full w-full transition-opacity active:opacity-80"
              >
                <PrivateImage fileUri={image.file_uri} alt={image.name} />
              </button>
              <button
                type="button"
                onClick={() => remove(index)}
                aria-label="Supprimer la photo"
                className={cn(
                  "hover-reveal absolute right-1 top-1 grid size-11 place-items-center rounded-full bg-background/85 text-foreground backdrop-blur transition",
                  "opacity-0 group-hover:opacity-100 focus-visible:opacity-100",
                )}
              >
                <X className="size-4" strokeWidth={2} />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() => setSourceOpen(true)}
            disabled={uploading}
            aria-label="Ajouter des photos"
            className="grid aspect-square place-items-center rounded-2xl border border-dashed border-border text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary"
          >
            {uploading ? <Loader2 className="size-5 animate-spin" /> : <ImagePlus className="size-5" strokeWidth={1.6} />}
          </button>
        </div>
      )}

      <input
        ref={galleryRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => handleFiles(e.target.files)}
      />
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => handleFiles(e.target.files)}
      />

      <BottomSheet open={sourceOpen} onOpenChange={setSourceOpen} title="Ajouter une photo">
        <SheetRow icon={Images} label="Choisir dans la galerie" onClick={() => pickSource(galleryRef)} />
        <SheetRow icon={Camera} label="Prendre une photo" onClick={() => pickSource(cameraRef)} />
      </BottomSheet>

      <PhotoLightbox
        image={viewing === null ? null : images[viewing]}
        open={viewing !== null}
        onOpenChange={(open) => {
          if (!open) setViewing(null);
        }}
      />
    </div>
  );
}