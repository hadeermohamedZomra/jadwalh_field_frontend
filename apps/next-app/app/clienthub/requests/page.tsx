import { Suspense } from "react";
import { RequestsPage } from "../../modules/requests/RequestsPage";

export default function RequestsRoute() {
  return (
    <Suspense fallback={<div className="p-4 text-gray-500">Loading...</div>}>
      <RequestsPage />
    </Suspense>
  );
}