import { formatEuro, type PriceSummary } from "@/domain/pricing";
import { ExternalLink } from "lucide-react";

export function PriceTable({
  summary,
  showLinks = false,
}: {
  summary: PriceSummary;
  showLinks?: boolean;
}) {
  return (
    <div>
      <ul className="divide-y divide-border">
        {summary.lines.map((line) => (
          <li
            key={line.id}
            className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 py-2.5"
          >
            <div className="min-w-0">
              <p className="break-words text-sm font-semibold text-foreground">{line.label}</p>
              <p className="break-words text-xs text-muted-foreground">{line.detail}</p>
              {(showLinks || line.kind === "fitting") && line.url && (
                <a
                  href={line.url}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`Bekijk ${line.label}`}
                  className="no-print inline-flex min-h-8 items-center gap-1 text-xs font-medium text-primary underline-offset-2 hover:underline"
                >
                  <ExternalLink className="size-3.5" />{" "}
                  {line.kind === "fitting" ? "BadkamerXXL" : "Bekijk product"}
                </a>
              )}
            </div>
            <p className="shrink-0 text-sm font-semibold tabular-nums text-foreground">
              {line.amount === null ? (
                <span className="font-normal text-muted-foreground">geen prijs</span>
              ) : (
                formatEuro(line.amount)
              )}
            </p>
          </li>
        ))}
      </ul>
      <div className="mt-2 flex items-baseline justify-between gap-3 border-t-2 border-foreground/70 pt-3">
        <p className="text-sm font-bold text-foreground">Totaal indicatie (incl. btw)</p>
        <p className="text-xl font-bold tabular-nums text-primary" data-testid="price-total">
          {formatEuro(summary.total)}
        </p>
      </div>
      {summary.lines.some((l) => l.kind === "fitting") && (
        <p className="mt-2 text-xs text-muted-foreground">Kraanprijzen: BadkamerXXL, 3 dec 2026</p>
      )}
      <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
        Dit is een prijsindicatie, geen offerte.{" "}
        {summary.unpriced > 0 &&
          `${summary.unpriced} product(en) zonder prijs zijn niet meegeteld.`}
      </p>
    </div>
  );
}
