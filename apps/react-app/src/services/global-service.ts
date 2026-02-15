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

  const query = useQuery({
    queryKey: ["enums"],
    queryFn: () => globalService.getEnums(),
    staleTime: Infinity,
  });

  useEffect(() => {
    if (!query.data?.enums) return;

    const updatedData: Record<string, Array<{ label: string; value: string }>> = {};
    for (const key in query.data.enums) {
      if (Object.hasOwnProperty.call(query.data.enums, key)) {
        updatedData[key] = Object.entries(query.data.enums[key]).map(
          ([label, value]) => ({
            label,
            value: String(value),
          }),
        );
      }
    }

    dispatch(setEnums(updatedData));
  }, [dispatch, query.data]);

  return query;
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
