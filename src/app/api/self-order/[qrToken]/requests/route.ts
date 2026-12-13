import { tableByToken } from "@/lib/menu";
import { createServiceRequest, listOpenServiceRequests } from "@/lib/service-requests";
import { DomainError } from "@/lib/errors";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ qrToken: string }> },
) {
  const { qrToken } = await params;
  const table = await tableByToken(qrToken);
  if (!table) return Response.json({ error: "Meja tidak ditemukan" }, { status: 404 });

  let type: unknown;
  try {
    ({ type } = (await request.json()) as { type?: unknown });
  } catch {
    return Response.json({ error: "Body tidak valid" }, { status: 400 });
  }
  if (type !== "CALL" && type !== "BILL") {
    return Response.json({ error: "Tipe permintaan tidak dikenal" }, { status: 400 });
  }

  try {
    const created = await createServiceRequest(table.id, type);
    return Response.json({ id: created.id }, { status: 201 });
  } catch (error) {
    if (error instanceof DomainError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    return Response.json({ error: "Permintaan gagal dibuat" }, { status: 500 });
  }
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ qrToken: string }> },
) {
  const { qrToken } = await params;
  const table = await tableByToken(qrToken);
  if (!table) return Response.json({ error: "Meja tidak ditemukan" }, { status: 404 });
  const open = await listOpenServiceRequests();
  return Response.json({ requests: open.filter((row) => row.tableId === table.id) });
}
