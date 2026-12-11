import { useState } from "react";
import { Palette } from "lucide-react";
import {
  DropdownMenuItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
} from "@/components/ui/dropdown-menu";
import BottomSheet from "@/components/ui/BottomSheet";
import { ColorSwatchRow } from "@/components/lists/MemberColors";
import { firstName } from "@/lib/tasks";
import { useCoarsePointer } from "@/hooks/useCoarsePointer";

export default function ColorSubmenu({ members, colors, onChange }) {
  const coarse = useCoarsePointer();
  const [open, setOpen] = useState(false);

  if (!members?.length) return null;

  if (coarse) {
    return (
      <>
        <DropdownMenuItem onClick={() => setOpen(true)} className="gap-2 py-2.5 text-sm">
          <Palette className="size-4" strokeWidth={1.8} />
          Couleurs
        </DropdownMenuItem>
        <BottomSheet open={open} onOpenChange={setOpen} title="Couleurs">
          <div className="space-y-2 pb-1">
            {members.map((member) => (
              <div key={member.id} className="rounded-2xl border border-border/70 bg-background/40 px-3 py-2.5">
                <p className="mb-1.5 truncate text-[13px] text-muted-foreground">
                  {member.label ?? firstName({ full_name: member.name })}
                </p>
                <ColorSwatchRow member={member} colors={colors} onChange={onChange} coarse />
              </div>
            ))}
          </div>
        </BottomSheet>
      </>
    );
  }

  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger className="gap-2 py-2.5 text-sm">
        <Palette className="size-4" strokeWidth={1.8} />
        Couleurs
      </DropdownMenuSubTrigger>
      <DropdownMenuSubContent className="w-60 rounded-2xl">
        {members.map((member) => (
          <div key={member.id} className="px-2 py-1.5">
            <p className="truncate text-[12px] text-muted-foreground">
              {member.label ?? firstName({ full_name: member.name })}
            </p>
            <div className="mt-1.5">
              <ColorSwatchRow member={member} colors={colors} onChange={onChange} />
            </div>
          </div>
        ))}
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  );
}