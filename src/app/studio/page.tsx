import type { Metadata } from "next";
import { Studio } from "@/components/studio";
export const metadata: Metadata = { title: "Merchant Studio" };
export default function Page() { return <Studio/>; }
