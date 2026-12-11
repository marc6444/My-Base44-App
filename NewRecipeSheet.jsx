import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import BottomSheet from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { base44 } from "@/api/base44Client";

export default function NewRecipeSheet({ open, onOpenChange }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);

  const create = async () => {
    const name = title.trim();
    if (!name) return;
    setBusy(true);
    try {
      const created = await base44.entities.Recipe.create({ title: name, ingredients: [] });
      await queryClient.invalidateQueries({ queryKey: ["recipes"] });
      setTitle("");
      onOpenChange(false);
      navigate({ to: "/recettes/$recipeId", params: { recipeId: created.id } });
    } finally {
      setBusy(false);
    }
  };

  return (
    <BottomSheet open={open} onOpenChange={onOpenChange} title="Nouveau repas">
      <div className="space-y-3 px-1 pb-2">
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Nom de la recette"
          maxLength={120}
          className="min-h-11 rounded-xl"
          autoFocus
        />
        <Button onClick={create} disabled={busy || !title.trim()} className="min-h-11 w-full rounded-full">
          {busy && <Loader2 className="mr-2 size-4 animate-spin" />}
          Créer
        </Button>
      </div>
    </BottomSheet>
  );
}