import type { Metadata } from "next";
import { Explorer } from "@/components/explorer";
export const metadata: Metadata = { title: "Protocol Explorer" };
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params=await searchParams;
  const one=(key:string)=>typeof params[key]==="string" ? params[key] : undefined;
  const query={transaction:one("transaction"),receipt:one("receipt"),permit:one("permit"),drop:one("drop"),view:one("view")};
  return <Explorer key={JSON.stringify(query)} query={query}/>;
}
