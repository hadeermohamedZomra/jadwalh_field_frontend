import { Suspense } from "react";
import { QuotesPage } from "../../modules/quotes/QuotesPage";

export default function QuotesRoute() {
  return (
    <Suspense fallback={<div className="p-4 text-gray-500">Loading...</div>}>
      <QuotesPage />
    </Suspense>
  );
}