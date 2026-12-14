import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession, homeFor } from "@/lib/session";
import { listLoginStaff } from "@/lib/staff";
import { getSettings } from "@/lib/settings";
import { LoginForm } from "@/components/login-form";
import { SiteFooter } from "@/components/site-footer";
import { Card } from "@/components/ui";
import { CURRENT_VERSION } from "@/lib/changelog";

export const metadata: Metadata = { title: "Masuk" };
export const instant = false;

export default async function LoginPage() {
  const session = await getSession();
  if (session) redirect(homeFor(session.role));

  const [staff, settings] = await Promise.all([listLoginStaff(), getSettings()]);

  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_460px]">
      <section className="relative hidden flex-col justify-between overflow-hidden bg-ink p-10 text-white lg:flex">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-24 -top-24 size-[420px] rounded-full bg-brand/25 blur-3xl"
        />
        <div className="flex items-center gap-3">
          <span aria-hidden className="grid size-10 place-items-center rounded-xl bg-brand text-base font-bold">
            KR
          </span>
          <span className="text-base font-semibold">{settings.restaurantName}</span>
        </div>
        <div className="max-w-md">
          <h1 className="display text-4xl leading-[1.1] text-white">
            Satu alur dari meja ke dapur ke struk.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-white/70">
            Kasir mencatat pesanan, dapur menerima tiket di layar, tamu memesan sendiri lewat QR
            meja, dan pemilik melihat angka hari ini tanpa menghitung kertas.
          </p>
          <ul className="mt-8 space-y-3 text-sm text-white/80">
            {["Pesanan per meja dan takeaway", "Kitchen display per stasiun", "Self-order QR + panggil pelayan", "Struk & tiket dapur 80 mm"].map(
              (feature) => (
                <li key={feature} className="flex items-center gap-2">
                  <span aria-hidden className="size-1.5 rounded-full bg-brand" />
                  {feature}
                </li>
              ),
            )}
          </ul>
        </div>
        <p className="text-xs text-white/40">Kasir Resto · dibuat untuk satu outlet yang sibuk.</p>
      </section>

      <section className="flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-sm">
          <div className="mb-6 lg:hidden">
            <span aria-hidden className="grid size-10 place-items-center rounded-xl bg-brand text-base font-bold text-white">
              KR
            </span>
          </div>
          <h2 className="display text-[26px] text-ink">Masuk sebagai staf</h2>
          <p className="mb-6 mt-1 text-sm text-muted">
            Pilih nama, lalu masukkan PIN. Sesi berlaku 12 jam.
          </p>
          <Card className="p-5">
            {staff.length === 0 ? (
              <p className="text-sm text-muted">
                Belum ada staf aktif. Jalankan <code className="rounded bg-paper px-1">npm run db:seed</code>{" "}
                untuk membuat akun demo.
              </p>
            ) : (
              <LoginForm staff={staff} />
            )}
          </Card>
          <SiteFooter version={CURRENT_VERSION} />
        </div>
      </section>
    </div>
  );
}
