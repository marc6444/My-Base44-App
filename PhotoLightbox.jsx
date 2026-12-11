import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import PrivateImage from "@/components/task-detail/PrivateImage";

export default function PhotoLightbox({ image, open, onOpenChange }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl border-0 bg-background p-2 sm:p-3">
        <DialogTitle className="sr-only">{image?.name || "Photo de la tâche"}</DialogTitle>
        <div className="h-[72vh] w-full overflow-hidden rounded-xl bg-foreground/[0.05]">
          {image && <PrivateImage fileUri={image.file_uri} alt={image.name} className="object-contain" />}
        </div>
      </DialogContent>
    </Dialog>
  );
}