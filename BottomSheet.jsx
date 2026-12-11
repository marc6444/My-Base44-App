import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { cn } from "@/lib/utils";

export default function BottomSheet({ open, onOpenChange, title, children }) {
  return (
    <Drawer open={open} onOpenChange={onOpenChange} shouldScaleBackground={false}>
      <DrawerContent className="rounded-t-3xl border-border bg-card pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))]">
        <DrawerHeader className="pb-2 text-left">
          <DrawerTitle className="font-heading text-lg font-normal tracking-tight">{title}</DrawerTitle>
        </DrawerHeader>
        <div className="scroll-contain max-h-[70vh] overflow-y-auto px-3 pb-2">{children}</div>
      </DrawerContent>
    </Drawer>
  );
}

export function SheetRow({ icon: Icon, label, active, destructive, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex min-h-11 w-full items-center gap-3 rounded-2xl px-3 text-left text-[15px] transition-colors active:bg-foreground/[0.08]",
        destructive ? "text-destructive" : "text-foreground",
        active && "bg-foreground/[0.05]",
      )}
    >
      {Icon && <Icon className="size-4 shrink-0" strokeWidth={1.8} />}
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {children}
    </button>
  );
}