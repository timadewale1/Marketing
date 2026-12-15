import { NextResponse } from "next/server"
import { initFirebaseAdmin } from "@/lib/firebaseAdmin"
import { requireAdminSession } from "@/lib/admin-session"

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    await requireAdminSession()
    const { admin, dbAdmin } = await initFirebaseAdmin()
    if (!admin || !dbAdmin) return NextResponse.json({ success: false, message: "Firebase unavailable" }, { status: 500 })
    const { id } = await context.params
    const ref = dbAdmin.collection("withdrawalProofs").doc(id)
    const snap = await ref.get()
    if (!snap.exists) return NextResponse.json({ success: false, message: "Proof not found" }, { status: 404 })
    const path = String(snap.data()?.storagePath || "")
    const bucketName = process.env.FIREBASE_STORAGE_BUCKET || process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET
    if (path && bucketName) await admin.storage().bucket(bucketName).file(path).delete().catch(() => undefined)
    await ref.delete()
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("[admin][withdrawal-proofs][DELETE]", error)
    return NextResponse.json({ success: false, message: "Failed to remove withdrawal proof" }, { status: 500 })
  }
}
