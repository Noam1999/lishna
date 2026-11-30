// Scheduled: reminds users with a study goal who haven't met this week's target (week starts Sunday, Israel time).
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2.45.0";
import { authenticateCronRequest } from "../_shared/cron-auth.ts";

webpush.setVapidDetails(
  Deno.env.get("VAPID_SUBJECT") || "mailto:admin@example.com",
  Deno.env.get("VAPID_PUBLIC_KEY")!,
  Deno.env.get("VAPID_PRIVATE_KEY")!,
);
const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const TARGET: Record<string, number> = { daf_week: 2, amud_day: 7, daf_day: 14 };
const israelHour = () => Number(new Date().toLocaleString("en-US", { timeZone: "Asia/Jerusalem", hour: "2-digit", hourCycle: "h23" }));

Deno.serve(async (req) => {
  const denied = authenticateCronRequest(req);
  if (denied) return denied;
  try {
    const body = await req.json().catch(() => ({}));
    if (!body?.force && israelHour() !== 18) return Response.json({ skipped: "not this hour" });
    const il = new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Jerusalem" }));
    const weekStart = new Date(il); weekStart.setHours(0, 0, 0, 0); weekStart.setDate(il.getDate() - il.getDay());
    const offset = il.getTime() - Date.now();
    const startMs = weekStart.getTime() - offset;

    const { data: goals } = await admin.from("study_goals").select("user_id, masechet_id, pace, completed");
    const pending = new Map<string, number>();
    for (const g of goals || []) {
      const done = Object.values((g.completed || {}) as Record<string, string>).filter((t) => Date.parse(t) >= startMs).length;
      const left = (TARGET[g.pace] ?? 2) - done;
      if (left > 0) pending.set(g.user_id, left);
    }
    if (!pending.size) return Response.json({ sent: 0 });
    const { data: subs } = await admin.from("push_subscriptions").select("id, user_id, endpoint, p256dh, auth").in("user_id", [...pending.keys()]);
    let sent = 0;
    await Promise.allSettled((subs || []).map(async (s) => {
      const left = pending.get(s.user_id)!;
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
          JSON.stringify({ title: "📖 הדף השבועי שלך מחכה!", body: `נשארו לך עוד ${left} עמודים השבוע. בוא נלמד יחד עם החברותא`, url: "/experiential?mode=track" }),
          { TTL: 60 * 60 * 6 });
        sent++;
      } catch (e: any) {
        if (e?.statusCode === 404 || e?.statusCode === 410) await admin.from("push_subscriptions").delete().eq("id", s.id);
      }
    }));
    return Response.json({ sent, pendingUsers: pending.size });
  } catch (e) {
    console.error("study-goal-reminder", e);
    return Response.json({ error: "internal error" }, { status: 500 });
  }
});
