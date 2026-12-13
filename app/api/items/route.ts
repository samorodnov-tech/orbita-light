import { db } from "@/lib/db";
import { schema, price } from "@/lib/design";
import { z } from "zod";
export async function POST(req: Request) {
  if (
    req.headers.get("content-type") !== "application/json" ||
    req.headers.get("sec-fetch-site") === "cross-site"
  )
    return new Response(null, { status: 403 });
  const data = schema.safeParse(await req.json().catch(() => null));
  if (!data.success) return new Response(null, { status: 400 });
  try {
    const design = await db.design.create({
      data: { settings: data.data, price: price(data.data) },
    });
    return Response.json(design, { status: 201 });
  } catch {
    return new Response(null, { status: 503 });
  }
}
export async function GET(req: Request) {
  const id = z.uuid().safeParse(new URL(req.url).searchParams.get("id"));
  if (!id.success) return new Response(null, { status: 400 });
  try {
    const design = await db.design.findUnique({ where: { id: id.data } });
    return design ? Response.json(design) : new Response(null, { status: 404 });
  } catch {
    return new Response(null, { status: 503 });
  }
}
