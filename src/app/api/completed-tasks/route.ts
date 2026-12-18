import { NextResponse } from "next/server"
import { initFirebaseAdmin } from "@/lib/firebaseAdmin"

export async function GET(request: Request) {
  try {
    const url = new URL(request.url)
    const pageSize = Math.min(Math.max(Number(url.searchParams.get("limit") || 12), 1), 24)
    const { dbAdmin } = await initFirebaseAdmin()
    if (!dbAdmin) return NextResponse.json({ success: false, message: "Service unavailable" }, { status: 500 })
    const countSnap = await dbAdmin.collection("campaigns").where("status", "==", "Completed").count().get()
    if (url.searchParams.get("countOnly") === "1") {
      return NextResponse.json({ success: true, totalCount: countSnap.data().count }, { headers: { "Cache-Control": "public, max-age=30, stale-while-revalidate=120" } })
    }
    const cursor = url.searchParams.get("cursor")
    let query = dbAdmin.collection("campaigns").where("status", "==", "Completed").orderBy("updatedAt", "desc").limit(pageSize + 1)
    if (cursor) {
      const cursorSnap = await dbAdmin.collection("campaigns").doc(cursor).get()
      if (cursorSnap.exists) query = query.startAfter(cursorSnap)
    }
    const snap = await query.get()
    const docs = snap.docs.slice(0, pageSize)
    return NextResponse.json({
      success: true,
      tasks: docs.map((item) => { const data = item.data() as Record<string, unknown>; return { id: item.id, title: String(data.title || "Completed task"), verifiedLeads: Number(data.verifiedLeads || data.leadsGenerated || data.completedLeads || data.targetLeads || 0), targetLeads: Number(data.targetLeads || data.estimatedLeads || data.leads || 0) } }),
      nextCursor: snap.docs.length > pageSize ? docs[docs.length - 1]?.id || null : null,
      totalCount: countSnap.data().count,
    }, { headers: { "Cache-Control": "public, max-age=30, stale-while-revalidate=120" } })
  } catch (error) {
    console.error("[completed-tasks][GET]", error)
    return NextResponse.json({ success: false, message: "Failed to load completed tasks" }, { status: 500 })
  }
}
