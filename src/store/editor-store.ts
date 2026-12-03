import { create } from "zustand";
import type { Design } from "@/domain/types";

export type Selection = { kind: "product" | "opening"; id: string } | null;
export type ViewMode = "2d" | "split" | "3d";

const HISTORY_LIMIT = 100;
const COALESCE_MS = 1200;

interface ApplyOptions {
  /** false = do not add an undo step (used while dragging, after `checkpoint`). */
  history?: boolean;
  /** Consecutive edits with the same key within a short time share one undo step. */
  coalesce?: string;
}

interface EditorState {
  design: Design | null;
  past: Design[];
  future: Design[];
  selection: Selection;
  view: ViewMode;
  lastKey: string | null;
  lastTime: number;
  load(design: Design): void;
  apply(fn: (design: Design) => Design, options?: ApplyOptions): void;
  /** Stores the current state as an undo step before a drag starts. */
  checkpoint(): void;
  undo(): void;
  redo(): void;
  select(selection: Selection): void;
  setView(view: ViewMode): void;
}

export const useEditorStore = create<EditorState>((set, get) => ({
  design: null,
  past: [],
  future: [],
  selection: null,
  view: "split",
  lastKey: null,
  lastTime: 0,

  load: (design) =>
    set({ design, past: [], future: [], selection: null, lastKey: null, lastTime: 0 }),

  apply: (fn, options) => {
    const { design, past, lastKey, lastTime } = get();
    if (!design) return;
    const next = fn(design);
    if (next === design) return;
    if (options?.history === false) {
      set({ design: next });
      return;
    }
    const now = Date.now();
    const key = options?.coalesce ?? null;
    const merge = key !== null && key === lastKey && now - lastTime < COALESCE_MS;
    set({
      design: next,
      past: merge ? past : [...past, design].slice(-HISTORY_LIMIT),
      future: [],
      lastKey: key,
      lastTime: now,
    });
  },

  checkpoint: () => {
    const { design, past } = get();
    if (!design) return;
    set({ past: [...past, design].slice(-HISTORY_LIMIT), future: [], lastKey: null });
  },

  undo: () => {
    const { design, past, future, selection } = get();
    const previous = past.at(-1);
    if (!design || !previous) return;
    set({
      design: previous,
      past: past.slice(0, -1),
      future: [design, ...future],
      selection: keepSelection(previous, selection),
      lastKey: null,
    });
  },

  redo: () => {
    const { design, past, future, selection } = get();
    const next = future[0];
    if (!design || !next) return;
    set({
      design: next,
      past: [...past, design],
      future: future.slice(1),
      selection: keepSelection(next, selection),
      lastKey: null,
    });
  },

  select: (selection) => set({ selection }),
  setView: (view) => set({ view }),
}));

function keepSelection(design: Design, selection: Selection): Selection {
  if (!selection) return null;
  const list = selection.kind === "product" ? design.products : design.openings;
  return list.some((x) => x.id === selection.id) ? selection : null;
}
