import { prisma } from "../../config/prisma.js";

function startOfToday(): Date {
  const now = new Date();
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );
}

function endOfToday(): Date {
  const start = startOfToday();
  return new Date(start.getTime() + 24 * 60 * 60 * 1000);
}

export async function getDashboardStats() {
  const todayStart = startOfToday();
  const todayEnd = endOfToday();

  const [
    totalOrders,
    pendingOrders,
    paidRevenue,
    salesRevenue,
    totalCustomers,
    activeProducts,
    lowStockResult,
    appointmentsToday,
    upcomingAppointments,
    unreadMessages,
    recentOrders,
    recentAppointments,
    topProductGroups,
  ] = await Promise.all([
    prisma.order.count(),
    prisma.order.count({ where: { status: "PENDING" } }),
    prisma.order.aggregate({
      _sum: { total: true },
      where: { paymentStatus: "PAID", status: { notIn: ["CANCELLED", "REFUNDED"] } },
    }),
    prisma.order.aggregate({
      _sum: { total: true },
      where: { status: { notIn: ["CANCELLED", "REFUNDED"] } },
    }),
    // Shoppers are guests, so "customers" = distinct emails that have ordered.
    prisma.$queryRaw<{ count: number }[]>`
      SELECT COUNT(DISTINCT "customerEmail")::int AS count FROM orders
    `,
    prisma.product.count({ where: { status: "ACTIVE" } }),
    prisma.$queryRaw<{ count: number }[]>`
      SELECT COUNT(*)::int AS count
      FROM products
      WHERE status = 'ACTIVE' AND stock <= "lowStockThreshold"
    `,
    prisma.appointment.count({
      where: { date: { gte: todayStart, lt: todayEnd } },
    }),
    prisma.appointment.count({
      where: {
        date: { gte: todayStart },
        status: { in: ["REQUESTED", "CONFIRMED"] },
      },
    }),
    prisma.contactMessage.count({ where: { status: "NEW" } }),
    prisma.order.findMany({
      orderBy: { createdAt: "desc" },
      take: 5,
      select: {
        id: true,
        orderNumber: true,
        status: true,
        paymentStatus: true,
        total: true,
        createdAt: true,
        customerName: true,
        customerEmail: true,
      },
    }),
    prisma.appointment.findMany({
      orderBy: [{ date: "asc" }, { time: "asc" }],
      take: 5,
      where: { date: { gte: todayStart }, status: { in: ["REQUESTED", "CONFIRMED"] } },
      include: {
        service: { select: { name: true } },
        doctor: { select: { name: true } },
      },
    }),
    prisma.orderItem.groupBy({
      by: ["productId"],
      _sum: { qty: true },
      where: { productId: { not: null } },
      orderBy: { _sum: { qty: "desc" } },
      take: 5,
    }),
  ]);

  const lowStockProducts = lowStockResult[0]?.count ?? 0;

  const topProductIds = topProductGroups
    .map((group) => group.productId)
    .filter((id): id is string => Boolean(id));

  const topProducts = topProductIds.length
    ? await prisma.product.findMany({
        where: { id: { in: topProductIds } },
        select: { id: true, name: true, sku: true, price: true, stock: true },
      })
    : [];

  const topProductsWithSales = topProductGroups
    .map((group) => {
      const product = topProducts.find((item) => item.id === group.productId);
      return product
        ? { ...product, sold: group._sum.qty ?? 0 }
        : null;
    })
    .filter(Boolean);

  return {
    revenue: {
      paid: Number(paidRevenue._sum.total ?? 0),
      totalSales: Number(salesRevenue._sum.total ?? 0),
    },
    orders: { total: totalOrders, pending: pendingOrders },
    customers: totalCustomers[0]?.count ?? 0,
    products: { active: activeProducts, lowStock: lowStockProducts },
    appointments: {
      today: appointmentsToday,
      upcoming: upcomingAppointments,
    },
    engagement: {
      unreadMessages,
    },
    recentOrders,
    recentAppointments,
    topProducts: topProductsWithSales,
  };
}
