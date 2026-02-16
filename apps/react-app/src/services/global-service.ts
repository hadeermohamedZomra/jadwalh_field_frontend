import instance from "@/lib/axios-instance";
import { setEnums } from "@/store/enums.slice";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { useDispatch } from "react-redux";

export const globalService = {
  getTimezone: async () => {
    const { data } = await instance.get<{ data: { timezone: string } }>(
      "exampleTenant/client/timezone",
    );
    return data.data;
  },

  getCountry: async () => {
    const { data } = await instance.get<{ data: { country: string } }>(
      "exampleTenant/client/countries",
    );
    return data.data;
  },

  /** GET {{url}}/system/client/enums */
  getEnums: async () => {
    const { data } = await instance.get<{ data: { enums: any } }>(
      "system/client/enums",
    );
    return data.data;
  },
};

export const useGetEnums = () => {
  const dispatch = useDispatch();

  const { data: enumsData } = useQuery({
    queryKey: ["enums"],
    queryFn: () => globalService.getEnums(),
    staleTime: Infinity,
  });

  useEffect(() => {
    if (!enumsData) return;

    const updatedData: Record<string, Array<{ label: string; value: string }>> = {};
    for (const key in enumsData) {
      if (Object.hasOwnProperty.call(enumsData, key)) {
        updatedData[key] = Object.entries(enumsData[key as keyof typeof enumsData]).map(
          ([label, value]) => ({
            label,
            value: String(value),
          }),
        );
      }
    }

    console.log(updatedData, "updatedData");

    dispatch(setEnums(updatedData));
  }, [dispatch, enumsData]);

  return enumsData;
};

export const useGetTimezone = () => {
  return useQuery({
    queryKey: ["timezone"],
    queryFn: () => globalService.getTimezone(),
  });
};


export const useGetCountry = () => {
  return useQuery({
    queryKey: ["country"],
    queryFn: () => globalService.getCountry(),
  });
};
