import { describe, expect, it } from "vitest";
import { lookFromItem, variantFromItem } from "@/domain/product-look";
import { XXL_ITEMS } from "@/domain/xxl-catalog";
import wastafelmeubel from "@/products/types/wastafelmeubel";
import { sizeFromCatalog } from "@/products/registry";

const find = (s: string) => XXL_ITEMS.find((i) => i.naam.includes(s))!;

describe("badmeubel uit catalogus", () => {
  it("leest kleur, ronding en wasbak uit de naam", () => {
    const item = find("Kurve badmeubel 145cm - ronding links - Big Large wastafel Rechts Talc");
    const look = lookFromItem(item)!;
    expect(look.ronding).toBe("links");
    expect(look.wasbak).toBe("rechts");
    expect(look.front).toBeTruthy();
    expect(look.sink).toBeTruthy();
    expect(look.serie).toBe("kurve");
    expect(look.kraangaten).toBe(0);
  });
  it("kiest dubbel bij een dubbele wastafel en houdt brede meubels breed", () => {
    const item = find("Kurve-Dlux badmeubel 200cm");
    expect(variantFromItem(item, "enkel")).toBe("dubbel");
    expect(sizeFromCatalog(wastafelmeubel, item).width).toBe(200);
  });
});
