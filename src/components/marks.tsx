import type { SVGProps } from "react";

export function Mark(props: SVGProps<SVGSVGElement>) {
  return <svg viewBox="0 0 30 30" fill="none" aria-hidden="true" {...props}><path d="M12 5H5v20h7m6-20h7v7m0 6v7h-7" stroke="currentColor" strokeWidth="2.2"/><path d="M12 12h6v6h-6z" fill="currentColor"/></svg>;
}

export type GlyphName = "arrow" | "north" | "chevron" | "copy" | "check" | "clock" | "layer" | "slot" | "permit" | "receipt" | "wallet" | "rules" | "terminal" | "search" | "plus" | "menu" | "close" | "release" | "sui";
const lines: Record<GlyphName, string> = {
  arrow: "M3 8h10m-4-4 4 4-4 4", north: "M4 12 12 4m-6 0h6v6", chevron: "m6 4 4 4-4 4", copy: "M5 5h8v8H5zM3 10H2V2h8v1", check: "m3 8 3 3 7-7", clock: "M8 14a6 6 0 1 0 0-12 6 6 0 0 0 0 12Zm0-9v3l2 1", layer: "m2 6 6-4 6 4-6 4-6-4Zm0 3 6 4 6-4", slot: "M5 2H2v12h3m6-12h3v3m0 6v3h-3M6 6h4v4H6z", permit: "M2 4h12v8H2zM5 8h3m2 0h1", receipt: "M4 2h8v12l-2-1-2 1-2-1-2 1zM6 5h4m-4 3h4", wallet: "M13 6V3H2v10h12V6H9v4h5M11 8h1", rules: "M2 4h12M2 8h12M2 12h12M5 2v4m6 0v4m-5 0v4", terminal: "m3 4 4 4-4 4m6 0h4", search: "M7 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm3 0 3 3", plus: "M3 8h10M8 3v10", menu: "M2 4h12M2 8h12M2 12h12", close: "m4 4 8 8m0-8-8 8", release: "M4 6h8v8H4zM6 6V4a2 2 0 0 1 4 0M8 9v2", sui: "M8 2 4.5 7a4 4 0 1 0 7 0L8 2Zm-2 7c0 1 1 2 2 2", 
};

export function Glyph({ name, size = 16, ...props }: SVGProps<SVGSVGElement> & { name: GlyphName; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.15" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}><path d={lines[name]}/></svg>;
}
