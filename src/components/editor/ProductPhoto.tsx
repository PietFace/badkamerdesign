import { ImageOff } from "lucide-react";
import photos from "@/data/product-photos.json";
import type { CatalogItem } from "@/domain/types";
import { assetUrl } from "@/lib/asset-url";
import { cn } from "@/lib/utils";

const map = photos.map as Record<string, number>;

/** Position of the item's photo in the sprite sheets (public/fotos), if there is one. */
export function photoIndex(item: Pick<CatalogItem, "url">): number | null {
  const slug = item.url?.split("/").pop();
  return slug != null && map[slug] != null ? map[slug]! : null;
}

/** Square product photo from the BadkamerXXL shop, cut from a sprite sheet. */
export function ProductPhoto({
  item,
  className,
}: {
  item: Pick<CatalogItem, "url">;
  className?: string;
}) {
  const i = photoIndex(item);
  if (i == null)
    return (
      <span
        className={cn("flex items-center justify-center bg-muted text-muted-foreground", className)}
      >
        <ImageOff className="size-5" aria-label="Geen foto" />
      </span>
    );
  const sheet = Math.floor(i / photos.perSheet);
  const k = i % photos.perSheet;
  const rows = photos.perSheet / photos.cols;
  const col = k % photos.cols;
  const row = Math.floor(k / photos.cols);
  return (
    <span
      role="img"
      aria-label="Productfoto"
      className={cn("block bg-white bg-no-repeat", className)}
      style={{
        backgroundImage: `url(${assetUrl(`fotos/${sheet}.jpg`)})`,
        backgroundSize: `${photos.cols * 100}% ${rows * 100}%`,
        backgroundPosition: `${(col / (photos.cols - 1)) * 100}% ${(row / (rows - 1)) * 100}%`,
      }}
    />
  );
}
