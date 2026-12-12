import type { Metadata } from "next";
import { Storefront } from "@/components/storefront";
export const metadata: Metadata = { title: "Storefront" };
export default function Page() { return <Storefront/>; }
