# Badkamerdesign

Build "BadkamerSchets": a fast bathroom sketch tool for a Dutch bathroom designer. Goal: in 5–10 minutes make a BASIC bathroom design (2D floor plan + 3D view + price indication) to show a client, BEFORE she spends hours in Palette CAD. All UI text in Dutch. Desktop + tablet (touch) friendly.

## Core features (MVP)
1. **Projects list** (start screen): list of saved designs per client (klantnaam, adres, datum), "Nieuw ontwerp", duplicate, delete. Store in localStorage for now, BUT behind a storage interface (`src/lib/storage/` with a `DesignRepository` interface + `LocalStorageRepository`) so we can swap in Lovable Cloud/Supabase later without touching UI.
2. **Room setup**: rectangular room, length × width × height in cm (defaults 250×200×260). Place door(s) and window(s) on a wall: wall choice, offset from corner, width, (window: sill height + height). Door swing shown in 2D.
3. **2D floor plan editor** (SVG, top-down, to scale, grid 5 cm snap): drag & drop products from a side panel into the room; drag to move, rotate 90°, snap to walls, delete. Show dimension lines (product width, distance to nearest walls). Show a warning outline when products overlap or block the door swing.
4. **3D view** (react-three-fiber + drei, OrbitControls): same room live-synced with the 2D plan: floor, walls (front/camera-facing walls auto-hidden or semi-transparent so you can look in), door/window openings, products as clean parametric shapes with correct dimensions and finishes. Toggle: split view (2D | 3D) or fullscreen 3D. Button "Afbeelding opslaan" to export a PNG of the 3D view.
5. **Product types** (parametric, width/depth/height adjustable within sensible ranges): hangtoilet, staand toilet, wastafelmeubel (60/80/100/120, enkel/dubbel), losse wastafel, spiegel/spiegelkast (on wall, with height), inloopdouche (glass wall + floor area, width 90–140), douchecabine (kwartrond/vierkant), ligbad, vrijstaand bad, designradiator, hoge kast, nis. Each rendered as a tasteful simplified 3D model (rounded boxes, glass with transparency, chrome/black matt taps).
6. **Finishes**: floor tile and wall tile (colour picker + presets: wit glans, betonlook grijs, antraciet, warm beige, houtlook, terrazzo), tile size (30×60, 60×60, 60×120, 7.5×15 metro) shown as a grout-line texture in 3D; tile height on walls (full / 120 cm). Sanitair finish: wit, mat zwart; meubel finish: wit, eiken, antraciet; kraan finish: chroom, mat zwart, goud.
7. **Eigen productlijst (catalogus)**: separate page where she manages her own product list: naam, type (one of the product types), merk, afmetingen, prijs (incl. btw), URL (e.g. badkamerxxl.nl product link), optional notes. Import/export as CSV. When placing a product in a design she can link it to a catalogue item (dimensions then come from the item). Seed with ~10 example items clearly marked as voorbeeld.
8. **Prijsindicatie**: sidebar listing linked products + optional tile cost (€/m² × computed floor and wall area) + optional labour line (vast bedrag); total. Clearly labelled "indicatie".
9. **Delen**: "Klantweergave" — clean read-only presentation page (3D view, 2D plan with dimensions, product list, prijsindicatie) that can be printed to PDF via browser print (print stylesheet).
10. **Export for Palette CAD test**: "Exporteer DXF" of the 2D floor plan (walls, door/window openings, product outlines as closed polylines on separate layers per product type, units in mm, origin at room corner) + "Exporteer JSON" (full design). This is to test whether Palette CAD can import our plan.

## Architecture (important – we will extend this later)
- One central **design model** (TypeScript types in `src/domain/`): Room, Opening, PlacedProduct, Finish, CatalogItem, Design. Pure functions for geometry (collision, snapping, areas) in `src/domain/geometry.ts`, unit-testable, no React in it.
- A **product type registry** (`src/products/registry.ts`): each product type = { id, label, defaults, size ranges, render2D (SVG), render3D (R3F component) }. Adding a new product = adding one file. Leave room for a future `modelUrl` (GLB from manufacturer) that replaces the parametric shape when present.
- **Exporters** as plugins in `src/export/` (dxf.ts, json.ts, png.ts) with a common interface, so IFC/other formats can be added later.
- State: zustand store with undo/redo (Ctrl+Z / Ctrl+Y and buttons).
- Leave clearly marked extension points (empty folders with a README.md) for: `src/integrations/room-scan/` (future: import room from LiDAR scan apps like Polycam/Magicplan), `src/integrations/ai-visual/` (future: AI mood image from a site photo).

## Design
Calm, professional, light theme. Neutral warm-grey/white UI with one accent colour (deep teal). Large touch targets. Left: product palette; centre: canvas; right: properties of the selected item. Keep it fast and uncluttered — speed of making a design is the whole point.

Start with a sample design pre-loaded ("Voorbeeld – badkamer 250×200") with an inloopdouche, hangtoilet, wastafelmeubel 80 and spiegel so the 2D and 3D views are immediately demonstrable.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://badkamerdesign.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/c28af077-2e04-462e-a052-eaf22020005d).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
