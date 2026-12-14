import { requireStaff } from "@/lib/session";
import { getSettings } from "@/lib/settings";
import { CURRENT_VERSION } from "@/lib/changelog";
import { AppShell } from "@/components/app-shell";

export const instant = false;

export default async function StaffLayout({ children }: { children: React.ReactNode }) {
  const session = await requireStaff();
  const settings = await getSettings();
  return (
    <AppShell session={session} restaurantName={settings.restaurantName} version={CURRENT_VERSION}>
      {children}
    </AppShell>
  );
}
