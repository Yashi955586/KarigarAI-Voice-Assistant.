import { ArrowUpRight, Trash2, FolderOpen } from "lucide-react";
import type { SavedKitEntry } from "../types.ts";

interface SavedKitsViewProps {
  entries: SavedKitEntry[];
  onLoadEntry: (entry: SavedKitEntry) => void;
  onDeleteEntry: (id: string) => void;
  onCreateNew: () => void;
}

export function SavedKitsView({
  entries,
  onLoadEntry,
  onDeleteEntry,
  onCreateNew,
}: SavedKitsViewProps) {
  if (entries.length === 0) {
    return (
      <div className="rounded-2xl border border-[#E5DEC9] bg-white p-10 text-center">
        <FolderOpen className="mx-auto h-10 w-10 text-[#C85223]" />
        <h2 className="mt-4 font-display text-2xl font-semibold text-[#113C2E]">
          No saved marketing kits yet
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-[#565C58]">
          Every marketing kit you generate in the studio is saved here automatically for quick
          re-editing, poster exports, and copying.
        </p>
        <button
          type="button"
          onClick={onCreateNew}
          className="mt-6 rounded-lg bg-[#C85223] px-5 py-2.5 text-sm font-semibold text-[#FAF7F2] hover:bg-[#AD441B] transition-colors cursor-pointer"
        >
          Create Your First Kit
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-[#E5DEC9] bg-white p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5DEC9] pb-5">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#113C2E]">
            Saved Marketing Kits
          </h2>
          <p className="mt-1 text-xs text-[#565C58]">
            Stored locally in your browser · {entries.length}{" "}
            {entries.length === 1 ? "kit" : "kits"}
          </p>
        </div>
        <button
          type="button"
          onClick={onCreateNew}
          className="rounded-lg bg-[#113C2E] px-4 py-2 text-xs font-semibold text-[#FAF7F2] hover:bg-[#1A5240] transition-colors cursor-pointer"
        >
          New Product Kit
        </button>
      </div>

      <div className="mt-4 divide-y divide-[#E5DEC9]">
        {entries.map((entry) => (
          <div
            key={entry.id}
            className="flex flex-col justify-between gap-4 py-4 sm:flex-row sm:items-center"
          >
            <div className="flex items-center gap-4 min-w-0">
              <img
                src={entry.imageDataUrl}
                alt={entry.product.productName}
                className="h-16 w-16 rounded-lg border border-[#E5DEC9] bg-[#FAF7F2] object-cover shrink-0"
              />
              <div className="min-w-0">
                <h3 className="truncate font-display text-lg font-semibold text-[#1C201E]">
                  {entry.kit.productTitle}
                </h3>
                <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#565C58]">
                  <span>{entry.product.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{entry.product.location}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono font-medium text-[#113C2E] tabular-nums">
                    ₹{entry.product.price}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onLoadEntry(entry)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5DEC9] bg-[#FAF7F2] px-3.5 py-2 text-xs font-semibold text-[#113C2E] hover:border-[#C85223] hover:text-[#C85223] transition-colors cursor-pointer"
              >
                <span>Open in Studio</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onDeleteEntry(entry.id)}
                aria-label={`Delete ${entry.product.productName}`}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E5DEC9] text-[#565C58] hover:border-red-300 hover:text-red-700 transition-colors cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
