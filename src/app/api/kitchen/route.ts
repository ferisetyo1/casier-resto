import { apiSession } from "@/lib/session";
import { getKitchenQueue } from "@/lib/orders";
import type { Station } from "@/generated/prisma/enums";

export async function GET(request: Request) {
  const { session, error } = await apiSession(["KITCHEN", "CASHIER", "OWNER"]);
  if (!session) return error;

  const station = new URL(request.url).searchParams.get("station");
  if (station && station !== "KITCHEN" && station !== "BAR") {
    return Response.json({ error: "station harus KITCHEN atau BAR" }, { status: 400 });
  }
  const orders = await getKitchenQueue((station as Station | null) ?? undefined);
  return Response.json({ orders });
}
