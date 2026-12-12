export const dynamic = "force-dynamic";

export function GET() {
  return Response.json({ name: "Alloca", status: "healthy", readiness: "/api/v1/protocol", mcp: "/api/mcp" }, { headers: { "Cache-Control": "no-store" } });
}
