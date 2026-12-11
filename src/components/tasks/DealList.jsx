import DealBadge from "@/components/tasks/DealBadge";

// "2,99 $" → 2.99, so the cheapest store comes first in the list.
const priceOf = (price) => {
  const value = Number(String(price ?? "").replace(/[^\d,.]/g, "").replace(",", "."));
  return Number.isFinite(value) ? value : Infinity;
};

// The deals of one ingredient: every store that has it this week, cheapest first.
export default function DealList({ deals }) {
  if (!deals?.length) return null;

  const sorted = [...deals].sort((a, b) => priceOf(a.price) - priceOf(b.price));

  return (
    <div className="mt-1 flex gap-1.5 overflow-x-auto pb-0.5">
      {sorted.map((deal, index) => (
        <DealBadge key={`${deal.store}-${index}`} deal={deal} />
      ))}
    </div>
  );
}