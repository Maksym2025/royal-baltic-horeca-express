import { and, desc, eq, gte, lt, sql } from "drizzle-orm";
import { z } from "zod";
import { orders, restaurants } from "@/db/schema";
import { dashboardRanges, type DashboardData } from "@/lib/admin-dashboard";
import { ApiError, database } from "./db";

export function getDashboardRange(url: URL) {
  const values = url.searchParams.getAll("days");
  const period = z.enum(dashboardRanges).safeParse(values[0] ?? "30");
  if (values.length > 1 || !period.success) {
    throw new ApiError(400, "Choose a period of 7, 30 or 90 days.");
  }
  return period.data;
}

/** One Berlin-calendar window; both source queries use the exact same bounds. */
export function dashboardMetricsQuery(days: number, asOf: string) {
  return sql`
    WITH bounds AS (
      SELECT (((${asOf}::timestamptz AT TIME ZONE 'Europe/Berlin')::date
         - (${days}::integer - 1))::timestamp AT TIME ZONE 'Europe/Berlin') AS start_at,
         ${asOf}::timestamptz AS end_at
    ), period_orders AS (
      SELECT o.restaurant_id, o.total_amount_netto
      FROM orders o CROSS JOIN bounds b
      WHERE o.created_at >= b.start_at AND o.created_at < b.end_at
        AND o.status <> 'cancelled' AND o.currency = 'eur'
    ), buyer_history AS (
      SELECT o.restaurant_id, min(o.created_at) AS first_at, count(*) AS orders_count
      FROM (SELECT DISTINCT restaurant_id FROM period_orders) p
      JOIN orders o USING (restaurant_id) CROSS JOIN bounds b
      WHERE o.created_at < b.end_at AND o.status <> 'cancelled' AND o.currency = 'eur'
      GROUP BY o.restaurant_id
    )
    SELECT b.start_at::text AS "from", b.end_at::text AS "through",
      (SELECT coalesce(sum(total_amount_netto), 0) FROM period_orders)::text AS "netOrderCents",
      (SELECT count(*) FROM period_orders)::text AS "orderCount",
      (SELECT round(avg(total_amount_netto)) FROM period_orders)::text AS "averageOrderCents",
      (SELECT count(*) FROM buyer_history WHERE first_at >= b.start_at)::text AS "newBuyers",
      (SELECT count(*) FROM buyer_history WHERE orders_count >= 2)::text AS "repeatBuyers",
      (SELECT count(*) FROM orders WHERE status = 'pending')::text AS "pendingOrders",
      (SELECT count(*) FROM products WHERE active AND stock < 6)::text AS "lowStock",
      (SELECT count(*) FROM restaurants WHERE verified AND approval_status = 'APPROVED')::text AS "approvedCustomers"
    FROM bounds b`;
}

export async function readAdminDashboard(url: URL): Promise<DashboardData> {
  const days = Number(getDashboardRange(url));
  const db = database();
  const result = await db.execute(dashboardMetricsQuery(days, new Date().toISOString()));
  const row = result.rows[0];
  const from = new Date(String(row.from));
  const through = new Date(String(row.through));
  // Do not serialize delivery addresses, customer emails or payment details.
  const recent = await db
    .select({
      id: orders.id,
      company: restaurants.name,
      createdAt: orders.createdAt,
      status: orders.status,
      totalAmountNetto: orders.totalAmountNetto,
    })
    .from(orders)
    .innerJoin(restaurants, eq(orders.restaurantId, restaurants.id))
    .where(and(gte(orders.createdAt, from), lt(orders.createdAt, through), eq(orders.currency, "eur")))
    .orderBy(desc(orders.createdAt), desc(orders.id))
    .limit(10);
  return {
    from: from.toISOString(),
    through: through.toISOString(),
    netOrderCents: Number(row.netOrderCents),
    orderCount: Number(row.orderCount),
    averageOrderCents: row.averageOrderCents === null ? null : Number(row.averageOrderCents),
    newBuyers: Number(row.newBuyers),
    repeatBuyers: Number(row.repeatBuyers),
    pendingOrders: Number(row.pendingOrders),
    lowStock: Number(row.lowStock),
    approvedCustomers: Number(row.approvedCustomers),
    recent: recent.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() })),
  };
}
