import instance from "@/lib/axios-instance";
import { useQuery } from "@tanstack/react-query";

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
};


const useGetTimezone = () => {
  return useQuery({
    queryKey: ['timezone'],
    queryFn: () => globalService.getTimezone(),
  })
}

const useGetCountry = () => {
  return useQuery({
    queryKey: ['country'],
    queryFn: () => globalService.getCountry(),
  })
}

