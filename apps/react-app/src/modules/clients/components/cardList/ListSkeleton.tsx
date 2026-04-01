import { ClientCardSkeleton } from "./ClientCardSkeleton";

const CARD_COUNT = 9;

/**
 * Full-page skeleton for the clients list: stats row, filter toolbar, and grid of client cards.
 * Matches the layout of ClientsPage when data is loaded.
 */
export function ListSkeleton() {
  return (
    <div className="relative flex flex-col gap-6 min-h-0 isolate">
      <div className="relative grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 min-[2500px]:grid-cols-4 gap-4">
        {Array.from({ length: CARD_COUNT }, (_, i) => (
          <ClientCardSkeleton key={i} />
        ))}
      </div>
    </div>
  );
}
