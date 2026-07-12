import { Suspense } from "react";
import { AppointmentsPage } from "../../modules/appointments/AppointmentsPage";

export default function AppointmentsRoute() {
  return (
    <Suspense fallback={<div className="p-4 text-gray-500">Loading...</div>}>
      <AppointmentsPage />
    </Suspense>
  );
}