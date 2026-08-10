import { useQuery } from "@tanstack/react-query";

export type PublicProfileData = {
  regional_settings?: { timezone?: string };
  currency?: { code?: string; symbol?: string } | string;
} | null;

export function useGetProfileData() {
  return useQuery<PublicProfileData>({
    queryKey: ["public", "profile-data"],
    queryFn: async () => null,
    enabled: false,
  });
}
