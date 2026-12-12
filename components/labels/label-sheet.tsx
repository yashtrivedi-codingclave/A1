import type { CSSProperties } from "react";
import { DEFAULT_BACKGROUND, DEFAULT_TEXT_COLOR, expandLabels, isHexColor, formatMoney, paginate, type LabelRow, type LabelStyle, type SheetConfig } from "@/lib/labels/layout";

export const STORE_LABEL_NAME = "A1 Liquidation & Bargain Outlet";

const ellipsis: CSSProperties = { whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" };

/** One 2" x 1" label (gray + black by default, colours are set in the admin) with only the store name, Dep, Retail Price and A1LB Price. */
export function LabelCard({ row, style, config }: { row: LabelRow; style: LabelStyle; config: Pick<SheetConfig, "labelWidth" | "labelHeight"> }) {
  return (
    <div
      data-testid="label"
      style={{
        width: `${config.labelWidth}in`,
        height: `${config.labelHeight}in`,
        boxSizing: "border-box",
        padding: "0.06in 0.07in",
        background: isHexColor(style.background) ? style.background : DEFAULT_BACKGROUND,
        color: isHexColor(style.textColor) ? style.textColor : DEFAULT_TEXT_COLOR,
        borderRadius: "0.06in",
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        fontFamily: "Arial, Helvetica, sans-serif",
        lineHeight: 1.1,
        outline: style.showOutline ? "0.5px dashed #777" : "none",
        outlineOffset: "-0.5px",
        printColorAdjust: "exact",
        WebkitPrintColorAdjust: "exact",
      }}
    >
      <div style={{ ...ellipsis, fontSize: "7.5pt", fontWeight: 800 }}>{STORE_LABEL_NAME}</div>
      <div style={{ ...ellipsis, fontSize: "10pt", fontWeight: 600 }}>Dep: {row.dep}</div>
      <div style={{ ...ellipsis, fontSize: "10pt", fontWeight: 600 }}>
        Retail Price: <span style={{ fontWeight: 800 }}>{formatMoney(row.retail)}</span>
      </div>
      <div style={{ ...ellipsis, fontWeight: 900, display: "flex", alignItems: "baseline", gap: "0.05in" }}>
        <span style={{ fontSize: "9pt" }}>A1LB Price:</span>
        <span style={{ fontSize: "16pt" }}>{formatMoney(row.price)}</span>
      </div>
    </div>
  );
}

/** One physical sheet (US Letter). Slots are positioned with CSS grid in inches. */
export function LabelSheet({ slots, config, style }: { slots: Array<LabelRow | null>; config: SheetConfig; style: LabelStyle }) {
  return (
    <div
      data-testid="label-sheet"
      className="label-sheet"
      style={{
        width: `${config.pageWidth}in`,
        // A hair under the paper height prevents Chrome from adding a blank page after each sheet.
        height: `${config.pageHeight - 0.01}in`,
        boxSizing: "border-box",
        paddingTop: `${config.marginTop}in`,
        paddingLeft: `${config.marginLeft}in`,
        display: "grid",
        gridTemplateColumns: `repeat(${config.columns}, ${config.labelWidth}in)`,
        gridAutoRows: `${config.labelHeight}in`,
        columnGap: `${config.gapX}in`,
        rowGap: `${config.gapY}in`,
        alignContent: "start",
        background: "#fff",
        overflow: "hidden",
      }}
    >
      {slots.map((slot, index) =>
        slot ? <LabelCard key={index} row={slot} style={style} config={config} /> : <div key={index} aria-hidden />,
      )}
    </div>
  );
}

/** All sheets for a job, with page breaks between them (used by the print page). */
export function LabelSheets({ rows, config, style, startPosition = 1 }: { rows: LabelRow[]; config: SheetConfig; style: LabelStyle; startPosition?: number }) {
  const pages = paginate(expandLabels(rows), config, startPosition);
  return (
    <>
      {pages.map((slots, index) => (
        <div key={index} style={{ breakAfter: index === pages.length - 1 ? "auto" : "page", pageBreakAfter: index === pages.length - 1 ? "auto" : "always" }}>
          <LabelSheet slots={slots} config={config} style={style} />
        </div>
      ))}
    </>
  );
}
