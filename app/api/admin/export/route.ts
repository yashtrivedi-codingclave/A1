import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

type Row = Record<string, string | number | boolean | Date | null | undefined>;

function csvCell(value: Row[string]) {
  let text = value instanceof Date ? value.toISOString() : String(value ?? "");
  // Prevent spreadsheet formula execution in customer/admin supplied fields.
  if (/^[\u0000-\u0020]*[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

function toCsv(headers: string[], rows: Row[]) {
  return [headers, ...rows.map((row) => headers.map((header) => row[header] ?? ""))]
    .map((row) => row.map((cell) => csvCell(cell as Row[string])).join(","))
    .join("\r\n");
}

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const url = new URL(request.url);
  const type = url.searchParams.get("type");
  const q = url.searchParams.get("q")?.trim();
  const status = url.searchParams.get("status");
  let headers: string[];
  let rows: Row[];

  if (type === "leads") {
    const where = {
      ...(status && ["NEW", "CONTACTED", "CLOSED"].includes(status)
        ? { status: status as "NEW" | "CONTACTED" | "CLOSED" }
        : {}),
      ...(q ? { OR: [
        { name: { contains: q, mode: "insensitive" as const } },
        { email: { contains: q, mode: "insensitive" as const } },
        { message: { contains: q, mode: "insensitive" as const } },
      ] } : {}),
    };
    const data = await prisma.lead.findMany({ where, orderBy: { createdAt: "desc" }, take: 10_000 });
    headers = ["id", "createdAt", "type", "status", "name", "email", "phone", "message", "notes"];
    rows = data.map((lead) => ({ ...lead, createdAt: lead.createdAt }));
  } else if (type === "subscribers") {
    const where = {
      ...(status === "active" ? { unsubscribedAt: null } : status === "unsubscribed" ? { unsubscribedAt: { not: null } } : {}),
      ...(q ? { email: { contains: q, mode: "insensitive" as const } } : {}),
    };
    const data = await prisma.subscriber.findMany({ where, orderBy: { createdAt: "desc" }, take: 50_000 });
    headers = ["id", "email", "status", "source", "consent", "createdAt", "unsubscribedAt"];
    rows = data.map((subscriber) => ({
      id: subscriber.id,
      email: subscriber.email,
      status: subscriber.unsubscribedAt ? "unsubscribed" : "subscribed",
      source: subscriber.source,
      consent: subscriber.consent,
      createdAt: subscriber.createdAt,
      unsubscribedAt: subscriber.unsubscribedAt,
    }));
  } else if (type === "reservations") {
    const where = status && ["PENDING", "FULFILLED", "CANCELLED", "EXPIRED"].includes(status)
      ? { status: status as "PENDING" | "FULFILLED" | "CANCELLED" | "EXPIRED" }
      : {};
    const data = await prisma.reservation.findMany({
      where,
      include: { product: { select: { title: true } } },
      orderBy: { createdAt: "desc" },
      take: 10_000,
    });
    headers = ["id", "createdAt", "expiresAt", "status", "product", "name", "email", "phone", "notes"];
    rows = data.map((reservation) => ({
      id: reservation.id,
      createdAt: reservation.createdAt,
      expiresAt: reservation.expiresAt,
      status: reservation.status,
      product: reservation.product.title,
      name: reservation.name,
      email: reservation.email,
      phone: reservation.phone,
      notes: reservation.notes,
    }));
  } else if (type === "products") {
    const data = await prisma.product.findMany({
      where: {
        deletedAt: null,
        ...(q ? { OR: [
          { productCode: { contains: q, mode: "insensitive" as const } },
          { title: { contains: q, mode: "insensitive" as const } },
          { brand: { contains: q, mode: "insensitive" as const } },
        ] } : {}),
      },
      include: { category: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
      take: 10_000,
    });
    headers = ["id", "productCode", "title", "slug", "status", "qty", "category", "brand", "condition", "retailPrice", "a1Price", "isClearance", "isFeatured", "updatedAt"];
    rows = data.map((product) => ({
      id: product.id,
      productCode: product.productCode,
      title: product.title,
      slug: product.slug,
      status: product.status,
      qty: product.qty,
      category: product.category.name,
      brand: product.brand,
      condition: product.condition,
      retailPrice: Number(product.retailPrice).toFixed(2),
      a1Price: Number(product.a1Price).toFixed(2),
      isClearance: product.isClearance,
      isFeatured: product.isFeatured,
      updatedAt: product.updatedAt,
    }));
  } else {
    return NextResponse.json({ error: "Choose leads, reservations, subscribers, or products." }, { status: 400 });
  }

  const date = new Date().toISOString().slice(0, 10);
  return new NextResponse(`\uFEFF${toCsv(headers, rows)}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${type}-${date}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
