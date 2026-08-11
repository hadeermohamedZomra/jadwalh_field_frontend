import { useQuery } from "@tanstack/react-query";
import axios from "axios";
import { getApiBase } from "@/lib/api-base";

export interface Country {
  id: number;
  name: string;
  code: string;
  phone_code: string;
}

async function fetchCountries(): Promise<Country[]> {
  const url = `${getApiBase()}/system/member/countries`;
  const { data } = await axios.get<Country[] | { data: Country[] }>(url);
  return Array.isArray(data) ? data : (data?.data ?? []);
}

export function useCountries() {
  return useQuery({
    queryKey: ["public", "countries"],
    queryFn: fetchCountries,
    staleTime: 60 * 60 * 1000,
  });
}
