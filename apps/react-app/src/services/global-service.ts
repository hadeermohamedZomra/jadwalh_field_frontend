import instance from "@/lib/axios-instance";
import { setEnums } from "@/store/enums.slice";
import type { Timezone } from "./types";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { getLangState } from "@/store/lang.slice";

function getAuthApiBase(): string {
  const base = import.meta.env.VITE_API_URL ?? "";
  return base.replace(/\/$/, "");
}

export const globalService = {
  async getTimezones(): Promise<Timezone[]> {
    const url = `${getAuthApiBase()}/system/member/timezones`;
    const { data } = await instance.get<Timezone[] | { data: Timezone[] }>(url);
    return Array.isArray(data) ? data : (data?.data ?? []);
  },

  /** GET {{url}}/system/member/enums */
  getEnums: async () => {
    const url = `${getAuthApiBase()}/system/member/enums`;
    const { data } = await instance.get<{ data: { enums: any } }>(url);
    return data.data;
  },
};

export const useGetEnums = () => {
  const dispatch = useDispatch();
  const { lang } = useSelector(getLangState);

  const { data: enumsData } = useQuery({
    queryKey: ["enums", lang],
    queryFn: () => globalService.getEnums(),
    staleTime: Infinity,
  });

  useEffect(() => {
    if (!enumsData) return;

    const updatedData: Record<
      string,
      Array<{ label: string; value: string }>
    > = {};
    for (const key in enumsData) {
      if (Object.hasOwnProperty.call(enumsData, key)) {
        updatedData[key] = Object.entries(
          enumsData[key as keyof typeof enumsData],
        ).map(([label, value]) => ({
          label,
          value: String(value),
        }));
      }
    }

    dispatch(setEnums(updatedData));
  }, [dispatch, enumsData]);

  return enumsData;
};

export const useGetTimezone = () => {
  return useQuery({
    queryKey: ["timezone"],
    queryFn: () => globalService.getTimezones(),
  });
};
