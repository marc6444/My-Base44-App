import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { CalendarDays, Check } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import BottomSheet, { SheetRow } from "@/components/ui/BottomSheet";
import { getCalendars, setSpaceCalendar } from "@/lib/server-fns";
import { useCoarsePointer } from "@/hooks/useCoarsePointer";
import { cn } from "@/lib/utils";

export default function CalendarPanel({ space, onChanged }) {
  const loadCalendars = useServerFn(getCalendars);
  const chooseCalendar = useServerFn(setSpaceCalendar);
  const [state, setState] = useState({ loading: true, connected: false, calendars: [], restricted: false });
  const [open, setOpen] = useState(false);
  const [savingId, setSavingId] = useState(null);
  const coarse = useCoarsePointer();

  const current = space?.calendar ?? null;

  useEffect(() => {
    loadCalendars()
      .then((res) =>
        setState({
          loading: false,
          connected: res.connected,
          calendars: res.calendars ?? [],
          restricted: !!res.restricted,
        }),
      )
      .catch(() => setState({ loading: false, connected: false, calendars: [] }));
  }, [loadCalendars]);

  const pick = async (calendar) => {
    setSavingId(calendar.id);
    await chooseCalendar({ data: { calendarId: calendar.id, calendarName: calendar.name } });
    setSavingId(null);
    setOpen(false);
    onChanged?.();
  };

  if (state.restricted) return null;

  const trigger = (
    <button
      type="button"
      onClick={() => setOpen(true)}
      className={cn(
        "flex min-h-11 max-w-[42vw] items-center gap-1.5 rounded-full border px-3.5 text-[13px] transition-colors active:bg-foreground/[0.06]",
        current
          ? "border-primary/30 bg-primary/[0.06] text-foreground hover:border-primary/50"
          : "border-border text-muted-foreground hover:border-foreground/25 hover:text-foreground",
      )}
    >
      <CalendarDays className="size-3.5 shrink-0" strokeWidth={1.8} />
      <span className="truncate">{current ? current.name : "Calendrier"}</span>
    </button>
  );

  const body = (
    <>
      {state.loading ? (
        <div className="py-6 text-center">
          <div className="mx-auto size-4 animate-pulse rounded-full bg-primary/40" />
        </div>
      ) : !state.connected ? (
        <p className="text-sm text-muted-foreground">Google Calendar n'est pas encore connecté.</p>
      ) : state.calendars.length === 0 ? (
        <p className="text-sm text-muted-foreground">Aucun calendrier modifiable trouvé.</p>
      ) : (
        <div className="space-y-1.5">
          {state.calendars.map((calendar) => {
            const active = current?.id === calendar.id;
            return (
              <button
                key={calendar.id}
                type="button"
                disabled={savingId === calendar.id}
                onClick={() => pick(calendar)}
                className={cn(
                  "flex min-h-11 w-full items-center gap-2 rounded-2xl border px-3.5 py-2.5 text-left text-sm transition-colors",
                  active
                    ? "border-primary bg-primary/[0.06] text-foreground"
                    : "border-border text-foreground hover:border-foreground/25",
                )}
              >
                <span className="min-w-0 flex-1 truncate">{calendar.name}</span>
                {active && <Check className="size-4 shrink-0 text-primary" strokeWidth={2.4} />}
              </button>
            );
          })}
        </div>
      )}

      <p className="text-[12px] leading-relaxed text-muted-foreground/80">
        Les échéances deviennent des événements sur la journée entière dans le calendrier choisi, avec un rappel la veille.
      </p>
    </>
  );

  if (coarse) {
    return (
      <>
        {trigger}
        <BottomSheet open={open} onOpenChange={setOpen} title="Calendrier partagé">
          <div className="space-y-3 pb-1">{body}</div>
        </BottomSheet>
      </>
    );
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-w-sm rounded-3xl">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl font-normal tracking-tight">Calendrier partagé</DialogTitle>
        </DialogHeader>
        {body}
      </DialogContent>
    </Dialog>
  );
}