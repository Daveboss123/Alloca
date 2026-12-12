import { rest } from "../../../../lib/alloca/http.ts";
import { guardRequest, loadService } from "../../../../lib/alloca/runtime.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type Context = { params: Promise<{ path?: string[] }> };

async function route(request: Request, ctx: Context) {
  const { path = [] } = await ctx.params;
  return rest(request, path, loadService, guardRequest);
}

export { route as GET, route as HEAD, route as POST, route as PUT, route as DELETE, route as PATCH };
