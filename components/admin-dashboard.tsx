import type { ReactNode } from "react";
import { BarChart3, Package, ReceiptText, Repeat2, Users } from "lucide-react";
import type { DashboardData } from "@/lib/admin-dashboard";
import { statusLabels } from "@/lib/order-status";
import styles from "./admin-dashboard.module.css";

const numbers = new Intl.NumberFormat("en-GB");
const euros = new Intl.NumberFormat("en-GB", { style: "currency", currency: "EUR" });
const berlin = new Intl.DateTimeFormat("en-GB", {
  day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Berlin",
});
const money = (cents: number) => euros.format(cents / 100);

/** Adapted from TailAdmin Free MetricCard (2023 TailAdmin, MIT); see docs/licenses. */
function MetricCard({ icon, label, value, note }: {
  icon: ReactNode;
  label: string;
  value: string;
  note: string;
}) {
  return (
    <div className={styles.metric}>
      <span className={styles.icon} aria-hidden="true">{icon}</span>
      <dt>{label}</dt>
      <dd>{value}</dd>
      <dd className={styles.note}>{note}</dd>
    </div>
  );
}

export function DashboardView({ data }: { data: DashboardData }) {
  return (
    <div className={styles.dashboard}>
      <p className={styles.period}>
        {berlin.format(new Date(data.from))} to {berlin.format(new Date(data.through))} · Europe/Berlin
      </p>
      <dl className={styles.metrics} aria-label="Order metrics">
        <MetricCard icon={<BarChart3 />} label="Net order value" value={money(data.netOrderCents)}
          note="Excludes VAT and cancellations; not cash received." />
        <MetricCard icon={<Package />} label="Orders" value={numbers.format(data.orderCount)}
          note="Non-cancelled EUR orders in the period." />
        <MetricCard icon={<ReceiptText />} label="Average order" value={data.averageOrderCents === null ? "—" : money(data.averageOrderCents)}
          note={data.averageOrderCents === null ? "No orders to average." : "Net value per non-cancelled EUR order."} />
        <MetricCard icon={<Users />} label="New buyers" value={numbers.format(data.newBuyers)}
          note="Companies whose first order was in this period." />
        <MetricCard icon={<Repeat2 />} label="Repeat buyers" value={numbers.format(data.repeatBuyers)}
          note="Companies ordering this period with at least two orders by its end." />
      </dl>
      <dl className={styles.snapshot} aria-label="Current operations snapshot">
        <div><dt>Pending orders</dt><dd>{numbers.format(data.pendingOrders)}</dd></div>
        <div><dt>Active products below 6 units</dt><dd>{numbers.format(data.lowStock)}</dd></div>
        <div><dt>Approved B2B companies</dt><dd>{numbers.format(data.approvedCustomers)}</dd></div>
      </dl>
      <section aria-labelledby="admin-recent-orders">
        <h2 id="admin-recent-orders">Recent orders</h2>
        {data.recent.length ? (
          <div className={styles.table} tabIndex={0} role="region" aria-label="Scrollable list of recent orders">
            <table>
              <thead><tr><th scope="col">Order</th><th scope="col">Company</th><th scope="col">Date</th><th scope="col">Status</th><th scope="col">Net</th></tr></thead>
              <tbody>
                {data.recent.map((o) => (
                  <tr key={o.id}>
                    <th scope="row">{o.id.slice(0, 8)}</th>
                    <td>{o.company}</td>
                    <td>{berlin.format(new Date(o.createdAt))}</td>
                    <td><span className={styles.badge} data-status={o.status}>{statusLabels[o.status]}</span></td>
                    <td>{money(o.totalAmountNetto)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className={styles.empty}>No EUR orders in this period.</p>}
      </section>
    </div>
  );
}
