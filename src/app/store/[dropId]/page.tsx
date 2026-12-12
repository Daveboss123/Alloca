import type { Metadata } from "next";
import { Storefront } from "@/components/storefront";
export const metadata: Metadata = { title: "Drop details" };
export default async function Page({ params }: { params: Promise<{ dropId: string }> }) { return <Storefront id={(await params).dropId}/>; }
