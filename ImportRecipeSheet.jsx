import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2 } from "lucide-react";
import BottomSheet from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { importRecipe } from "@/lib/meal-fns";

export default function ImportRecipeSheet({ open, onOpenChange }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const importFromUrl = useServerFn(importRecipe);
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!url.trim()) return;
    setBusy(true);
    setError("");
    try {
      const result = await importFromUrl({ data: { url: url.trim() } });
      if (result?.error) {
        setError(result.error);
        return;
      }
      await queryClient.invalidateQueries({ queryKey: ["recipes"] });
      setUrl("");
      onOpenChange(false);
      navigate({ to: "/recettes/$recipeId", params: { recipeId: result.recipe.id } });
    } catch {
      setError("L'import n'a pas pu être terminé.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <BottomSheet open={open} onOpenChange={onOpenChange} title="Importer depuis un lien">
      <div className="space-y-3 px-1 pb-2">
        <p className="text-[13px] leading-relaxed text-muted-foreground">
          Collez le lien de la recette : les ingrédients seront extraits et mis dans une liste.
        </p>
        <Input
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://..."
          inputMode="url"
          className="min-h-11 rounded-xl"
        />
        {error && <p className="text-[13px] text-destructive">{error}</p>}
        <Button
          onClick={submit}
          disabled={busy || !url.trim()}
          className="min-h-11 w-full rounded-full"
        >
          {busy && <Loader2 className="mr-2 size-4 animate-spin" />}
          {busy ? "Lecture de la recette…" : "Extraire les ingrédients"}
        </Button>
      </div>
    </BottomSheet>
  );
}