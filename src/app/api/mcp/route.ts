import { mcp } from "../../../lib/alloca/mcp.ts";
import { guardRequest, loadService } from "../../../lib/alloca/runtime.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function route(req: Request) { return mcp(req, loadService, guardRequest); }

export { route as GET, route as POST, route as DELETE, route as HEAD, route as PUT, route as PATCH };
