import { createFileRoute } from "@tanstack/react-router";
import StoreManager from "@/components/stores/StoreManager";

export const Route = createFileRoute("/_authed/magasins")({
  head: () => ({ meta: [{ title: "Magasins" }] }),
  component: MagasinsPage,
});

function MagasinsPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-5">
      <div className="pt-4">
        <p className="text-[12px] uppercase tracking-[0.16em] text-muted-foreground/70">Épicerie</p>
        <h1 className="mt-1 font-heading text-[28px] leading-tight tracking-tight text-foreground">Magasins</h1>
        <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
          Les supermarchés comparés pour vos rabais. Touchez un magasin pour ranger ses sections dans l'ordre où
          vous les trouvez. Le cercle choisit votre magasin habituel.
        </p>
      </div>

      <div className="mt-5">
        <StoreManager />
      </div>
    </div>
  );
}