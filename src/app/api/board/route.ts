import { apiSession } from "@/lib/session";
import { getBoard } from "@/lib/orders";

export async function GET() {
  const { session, error } = await apiSession(["CASHIER", "OWNER"]);
  if (!session) return error;
  return Response.json(await getBoard());
}
