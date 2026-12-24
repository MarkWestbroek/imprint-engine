import { prikkerTickApi } from "@imprint/plugin-prikker";
import { admin } from "@/lib/admin";

/**
 * The prikker's clock: called by cron on the VPS (`deploy.sh prikker agendaas`)
 * with the site's INGEST_TOKEN. Removes agendazen and appointment pages whose
 * retention period is over.
 */
export const dynamic = "force-dynamic";

export async function POST(req: Request): Promise<Response> {
  return prikkerTickApi(admin, req);
}
