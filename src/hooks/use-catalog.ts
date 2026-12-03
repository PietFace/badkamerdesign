import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { CatalogItem } from "@/domain/types";
import { catalogRepository } from "@/lib/storage";

const KEY = ["catalog"] as const;
const EMPTY: CatalogItem[] = [];

export function useCatalog(): { items: CatalogItem[]; loaded: boolean } {
  const { data } = useQuery({ queryKey: KEY, queryFn: () => catalogRepository.list() });
  return { items: data ?? EMPTY, loaded: data !== undefined };
}

export function useSaveCatalog() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (items: CatalogItem[]) => {
      await catalogRepository.saveAll(items);
      return items;
    },
    onSuccess: (items) => client.setQueryData(KEY, items),
  });
}
