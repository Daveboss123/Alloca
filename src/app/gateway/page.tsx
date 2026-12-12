import type { Metadata } from "next";
import { Gateway } from "@/components/gateway";
export const metadata: Metadata = { title: "Agent Gateway" };
export default function Page() { return <Gateway/>; }
