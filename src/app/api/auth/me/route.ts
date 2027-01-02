import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { getDb, getGlobalTroll, getPublishedPartnerThemes, getSiteSettings, touchUserActivity } from "@/lib/db";

export async function GET() {
  const [user, settings, globalTroll, partnerThemes] = await Promise.all([
    getCurrentUser(),
    getSiteSettings(),
    getGlobalTroll(),
    getPublishedPartnerThemes(),
  ]);
  if (user) {
    touchUserActivity(user.id);
  }
  let adminAlertCount = 0;
  if (user?.role === "admin") {
    try {
      const db = await getDb();
      const [flaggedRow, reportsRow] = await Promise.all([
        db.first<{ c: number }>("SELECT COUNT(*) AS c FROM test_results WHERE is_flagged = 1"),
        db.first<{ c: number }>("SELECT COUNT(*) AS c FROM reports WHERE status = 'open'"),
      ]);
      adminAlertCount = Number(flaggedRow?.c ?? 0) + Number(reportsRow?.c ?? 0);
    } catch {
      adminAlertCount = 0;
    }
  }
  return NextResponse.json({ user, settings, globalTroll, partnerThemes, adminAlertCount });
}
