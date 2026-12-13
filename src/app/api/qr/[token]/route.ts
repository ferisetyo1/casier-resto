import QRCode from "qrcode";
import { tableByToken } from "@/lib/menu";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  const { token } = await params;
  const table = await tableByToken(token);
  if (!table) return new Response("Not found", { status: 404 });

  const origin = new URL(request.url).origin;
  const target = new URL(`/${token}`, origin).toString();
  const svg = await QRCode.toString(target, {
    type: "svg",
    margin: 1,
    width: 240,
    errorCorrectionLevel: "M",
  });

  return new Response(svg, {
    headers: {
      "content-type": "image/svg+xml; charset=utf-8",
      "cache-control": "public, max-age=3600",
    },
  });
}
