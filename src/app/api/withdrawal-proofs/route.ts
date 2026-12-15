import { NextResponse } from "next/server"
import { initFirebaseAdmin } from "@/lib/firebaseAdmin"

function millis(value: unknown) {
  if (value && typeof value === "object" && "seconds" in value) return Number((value as { seconds?: number }).seconds || 0) * 1000
  return value instanceof Date ? value.getTime() : 0
}

export async function GET(request: Request) {
  try {
    const url = new URL(request.url)
    const pageSize = Math.min(Math.max(Number(url.searchParams.get("limit") || 12), 1), 24)
    const cursor = url.searchParams.get("cursor")
    const { dbAdmin } = await initFirebaseAdmin()
    if (!dbAdmin) return NextResponse.json({ success: false, message: "Service unavailable" }, { status: 500 })
    const countSnap = await dbAdmin.collection("withdrawalProofs").count().get()
    let query = dbAdmin.collection("withdrawalProofs").orderBy("createdAt", "desc").limit(pageSize + 1)
    if (cursor) {
      const cursorSnap = await dbAdmin.collection("withdrawalProofs").doc(cursor).get()
      if (cursorSnap.exists) query = query.startAfter(cursorSnap)
    }
    const snap = await query.get()
    const docs = snap.docs.slice(0, pageSize)
    return NextResponse.json({
      success: true,
      proofs: docs.map((item) => ({ id: item.id, ...(item.data() as Record<string, unknown>), createdAtMs: millis(item.data().createdAt) })),
      nextCursor: snap.docs.length > pageSize ? docs[docs.length - 1]?.id || null : null,
      totalCount: countSnap.data().count,
    }, { headers: { "Cache-Control": "public, max-age=30, stale-while-revalidate=120" } })
  } catch (error) {
    console.error("[withdrawal-proofs][GET]", error)
    return NextResponse.json({ success: false, message: "Failed to load withdrawal proofs" }, { status: 500 })
  }
}
