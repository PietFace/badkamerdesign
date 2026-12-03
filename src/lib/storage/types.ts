import type { CatalogItem, Design } from "@/domain/types";

/**
 * Storage boundary for designs. The UI only talks to this interface, so the
 * localStorage implementation can be replaced by Lovable Cloud later.
 */
export interface DesignRepository {
  list(): Promise<Design[]>;
  get(id: string): Promise<Design | null>;
  save(design: Design): Promise<void>;
  remove(id: string): Promise<void>;
}

export interface CatalogRepository {
  list(): Promise<CatalogItem[]>;
  saveAll(items: CatalogItem[]): Promise<void>;
}
