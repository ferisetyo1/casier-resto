import { createOrder, sendToKitchen } from "@/lib/orders";
import { tableByToken } from "@/lib/menu";
import { DomainError } from "@/lib/errors";

type Body = {
  name?: unknown;
  clientRef?: unknown;
  items?: unknown;
};

export async function POST(
  request: Request,
  { params }: { params: Promise<{ qrToken: string }> },
) {
  const { qrToken } = await params;
  const table = await tableByToken(qrToken);
  if (!table) return Response.json({ error: "Meja tidak ditemukan" }, { status: 404 });

  let body: Body;
  try {
    body = (await request.json()) as Body;
  } catch {
    return Response.json({ error: "Body tidak valid" }, { status: 400 });
  }

  const rawItems = Array.isArray(body.items) ? body.items : [];
  if (rawItems.length === 0) {
    return Response.json({ error: "Pilih minimal satu menu" }, { status: 400 });
  }
  if (rawItems.length > 40) {
    return Response.json({ error: "Terlalu banyak item" }, { status: 400 });
  }

  const items = rawItems.map((row) => {
    const item = row as Record<string, unknown>;
    return {
      menuItemId: String(item.menuItemId ?? ""),
      qty: Number(item.qty) || 0,
      optionId: item.optionId ? String(item.optionId) : null,
      note: typeof item.note === "string" ? item.note : null,
    };
  });
  if (items.some((item) => !item.menuItemId)) {
    return Response.json({ error: "Item tidak valid" }, { status: 400 });
  }

  const clientRef =
    (typeof body.clientRef === "string" ? body.clientRef : null) ??
    request.headers.get("idempotency-key");

  try {
    const order = await createOrder({
      tableId: table.id,
      type: "DINE_IN",
      source: "SELF",
      clientRef,
      customerName: typeof body.name === "string" ? body.name : null,
      items,
    });
    // A guest order must reach the kitchen immediately; the cashier never sees a draft.
    if (order.status === "OPEN") {
      await sendToKitchen(order.id, null).catch(() => undefined);
    }
    return Response.json({ orderId: order.id, code: order.code }, { status: 201 });
  } catch (error) {
    if (error instanceof DomainError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    return Response.json({ error: "Pesanan gagal dibuat" }, { status: 500 });
  }
}
