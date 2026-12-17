import { jsonOk } from "~/lib/api/helpers";
import { storageKind, syncDurable } from "~/lib/server/store";

export async function GET() {
  return jsonOk({
    ok: true,
    mode: syncDurable() ? "sync" : "local",
    storage: storageKind(),
  });
}
