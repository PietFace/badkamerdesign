import { LocalStorageCatalogRepository, LocalStorageRepository } from "./local-storage";
import type { CatalogRepository, DesignRepository } from "./types";

export type { CatalogRepository, DesignRepository } from "./types";

/**
 * The one place that picks the storage backend. To move to Lovable Cloud,
 * implement both interfaces there and swap these two lines.
 */
export const designRepository: DesignRepository = new LocalStorageRepository();
export const catalogRepository: CatalogRepository = new LocalStorageCatalogRepository();
