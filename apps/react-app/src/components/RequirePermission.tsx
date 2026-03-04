import type { ReactNode } from "react";
import { useIntl } from "react-intl";
import { Navigate } from "react-router-dom";
import { useGetProfileData } from "@/services/client-service";
import { LoadingIndicator } from "@syncfusion/ej2-react-grids";
import { FiLoader } from "react-icons/fi";

interface RequirePermissionProps {
  permission: string;
  children: ReactNode;
  fallbackTo?: string;
}

/**
 * Renders children only when the user has the given permission.
 * Otherwise redirects to fallbackTo (default "/").
 * Uses profile from the query directly (not Redux) so we don't redirect before
 * Header's useEffect has dispatched setProfile. Also waits for isPending to avoid
 * redirect when query is disabled or before data arrives.
 */
export function RequirePermission({
  permission,
  children,
  fallbackTo = "/",
}: RequirePermissionProps) {
  const { data: profileData, isPending } = useGetProfileData();
  const hasPermission =
    Array.isArray(profileData?.permissions) &&
    profileData.permissions.includes(permission);

  if (isPending || !profileData) {
    return (
      <div className="flex items-center justify-center min-h-[200px] text-gray-500">
        <FiLoader className="animate-spin" />
      </div>
    );
  }

  if (!hasPermission) {
    return <Navigate to={fallbackTo} replace />;
  }

  return <>{children}</>;
}
