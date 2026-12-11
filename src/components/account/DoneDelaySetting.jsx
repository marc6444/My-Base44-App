import { toast } from "sonner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";

const OPTIONS = [
  { value: 5, label: "5 minutes" },
  { value: 15, label: "15 minutes" },
  { value: 30, label: "30 minutes" },
  { value: 45, label: "45 minutes" },
  { value: 60, label: "1 heure" },
  { value: 120, label: "2 heures" },
  { value: 480, label: "8 heures" },
  { value: 1440, label: "24 heures" },
];

export default function DoneDelaySetting() {
  const { user, refresh } = useAuth();
  const current = Number(user?.done_delay_minutes ?? 45);

  const save = async (next) => {
    try {
      await base44.auth.updateMe({ done_delay_minutes: next });
      await refresh();
    } catch {
      toast.error("Le réglage n'a pas pu être enregistré.");
    }
  };

  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-card/60 px-4 py-3 backdrop-blur-sm">
      <div className="min-w-0">
        <p className="text-[15px] text-foreground">Tâches terminées</p>
        <p className="mt-0.5 text-[12px] leading-relaxed text-muted-foreground/70">
          Combien de temps elles restent affichées après avoir été cochées
        </p>
      </div>
      <Select value={String(current)} onValueChange={(value) => save(Number(value))}>
        <SelectTrigger className="min-h-11 w-[124px] shrink-0 rounded-full text-[13px]" aria-label="Délai d'affichage">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {OPTIONS.map((option) => (
            <SelectItem key={option.value} value={String(option.value)}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}