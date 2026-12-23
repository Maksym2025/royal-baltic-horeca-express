import type { OrderStatus } from "./order-status";

export const dashboardRanges = ["7", "30", "90"] as const;
export type DashboardRange = (typeof dashboardRanges)[number];

export type DashboardData = {
  from: string;
  through: string;
  netOrderCents: number;
  orderCount: number;
  averageOrderCents: number | null;
  newBuyers: number;
  repeatBuyers: number;
  pendingOrders: number;
  lowStock: number;
  approvedCustomers: number;
  recent: {
    id: string;
    company: string;
    createdAt: string;
    status: OrderStatus;
    totalAmountNetto: number;
  }[];
};
