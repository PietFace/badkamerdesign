<!-- LOVABLE:BEGIN -->

> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.

<!-- LOVABLE:END -->

## Project rules (BadkamerSchets)

- UI text is Dutch. Why: the user is a Dutch bathroom designer and shows the app to clients.
- All measurements in the model are centimetres; plan origin is the room's top-left inner corner, x = room length, y = room width; the 3D scene uses the same numbers (x, height, y). Why: one unit everywhere avoids conversion bugs; only exporters convert (DXF → mm).
- `src/domain/` is pure TypeScript (types, geometry, pricing, CSV, design operations): no React, three.js or registry imports; rules there have tests in `src/test/`. Why: unit-testable and reusable by exporters.
- A product type is one file in `src/products/types/` default-exporting a `ProductTypeDef`; the registry picks it up via `import.meta.glob`. Why: adding a product must not touch other files.
- UI reads and writes designs and the catalogue only through `designRepository` / `catalogRepository` from `src/lib/storage`. Why: localStorage will be swapped for Lovable Cloud.
- Export formats implement `Exporter` in `src/export/` and are listed in `src/export/index.ts`. Why: more formats (IFC) will follow.
- Design changes go through `useEditorStore.apply` with pure functions from `src/domain/design-ops.ts`; drags call `checkpoint()` once and then `apply(..., { history: false })`. Why: keeps undo/redo correct.
- Routes that import the product registry or the 3D scene use `ssr: false`. Why: they need WebGL and browser storage.
- Future integrations live in `src/integrations/<name>/` (see the READMEs there). Why: agreed extension points for room scans and AI visuals.
- Bundled tap catalogues expand in pure domain adapters; import markers are owned by the catalogue repository and survive item deletion. Why: repeatable imports without resurrecting deleted items.
- Design fittings reference catalogue variants separately from placed room products, and host shapes suppress their default tap when a fitting-specific scene shape exists. Why: accurate pricing and geometry without introducing zero-sized placed products.
