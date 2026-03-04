import { useSelector } from 'react-redux';
import { getPermissions } from '@/store/profile.slice';

/**
 * Returns whether the current user has the given permission.
 * Uses profile.permissions from Redux (set from profile/me response).
 */
export function useHasPermission(permission: string): boolean {
  const permissions = useSelector(getPermissions);
  return Array.isArray(permissions) && permissions.includes(permission);
}
