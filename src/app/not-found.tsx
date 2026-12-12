import type { Metadata } from "next";
import Link from "next/link";
import { Brand, SiteFooter } from "@/components/chrome";
import { Glyph } from "@/components/marks";

export const metadata: Metadata = {
  title: "Page not found",
  description: "That route is not part of this release of the Alloca protocol explorer.",
};

export default function NotFound() {
  return (
    <>
      <div className="shell not-found">
        <Brand />
        <main id="main">
          <p className="eyebrow">404 / ROUTE NOT FOUND</p>
          <h1>That page isn’t in the register.</h1>
          <p>The link may point to an old drop or a path outside this release. Every reservation still has a traceable route.</p>
          <div className="hero-buttons">
            <Link className="button button--blue" href="/">Back to Alloca <Glyph name="north" size={13} /></Link>
            <Link className="button" href="/explorer">Open Protocol Explorer</Link>
          </div>
        </main>
      </div>
      <SiteFooter />
    </>
  );
}
