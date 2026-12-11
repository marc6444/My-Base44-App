import { CalendarDays } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

function nextDay(dateStr) {
  const date = new Date(`${dateStr}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
}

function formatDate(dateStr) {
  const date = new Date(`${dateStr}T00:00:00Z`);
  return date.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
}

// Opens Google Calendar's event screen with the task's title and date already filled in;
// the calendar itself is chosen inside Google Calendar.
function composeUrl(date, title) {
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: (title || "").trim() || "Tâche",
    dates: `${date.replace(/-/g, "")}/${nextDay(date).replace(/-/g, "")}`,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export default function DueDateChoiceDialog({ open, onOpenChange, date, title }) {
  const openGoogleCalendar = () => {
    window.open(composeUrl(date, title), "_blank", "noopener,noreferrer");
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md rounded-3xl">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl font-normal">
            {date ? `Échéance du ${formatDate(date)}` : "Échéance"}
          </DialogTitle>
          <DialogDescription>
            Gardez simplement la date dans la tâche, ou continuez dans Google Calendar pour créer l'événement et choisir
            le calendrier.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-2">
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="min-h-11 rounded-2xl bg-primary px-4 text-sm font-medium text-primary-foreground transition-opacity active:opacity-85"
          >
            Juste la date
          </button>
          <button
            type="button"
            onClick={openGoogleCalendar}
            className="flex min-h-11 items-center justify-center gap-2 rounded-2xl border border-border px-4 text-sm text-foreground transition-colors hover:border-foreground/25 active:bg-foreground/[0.05]"
          >
            <CalendarDays className="size-4" strokeWidth={1.7} />
            Continuer dans Google Calendar
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}