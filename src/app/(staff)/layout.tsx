import { requireStaff } from "@/lib/session";
import { getSettings } from "@/lib/settings";
import { AppShell } from "@/components/app-shell";

export const instant = false;

export default async function StaffLayout({ children }: { children: React.ReactNode }) {
  const session = await requireStaff();
  const settings = await getSettings();
  return (
    <AppShell session={session} restaurantName={settings.restaurantName}>
      {children}
    </AppShell>
  );
}
