import { NextResponse } from "next/server"
import { initFirebaseAdmin } from "@/lib/firebaseAdmin"
import { requireAdminSession } from "@/lib/admin-session"

export async function GET() {
  try {
    await requireAdminSession()
    const { dbAdmin } = await initFirebaseAdmin()
    if (!dbAdmin) return NextResponse.json({ success: false, message: "Firebase unavailable" }, { status: 500 })
    const snap = await dbAdmin.collection("withdrawalProofs").orderBy("createdAt", "desc").limit(200).get()
    return NextResponse.json({ success: true, proofs: snap.docs.map((item) => ({ id: item.id, ...(item.data() as Record<string, unknown>) })) })
  } catch (error) {
    console.error("[admin][withdrawal-proofs][GET]", error)
    return NextResponse.json({ success: false, message: "Failed to load withdrawal proofs" }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    await requireAdminSession()
    const { admin, dbAdmin } = await initFirebaseAdmin()
    if (!admin || !dbAdmin) return NextResponse.json({ success: false, message: "Firebase unavailable" }, { status: 500 })
    const form = await request.formData()
    const file = form.get("proof")
    const title = String(form.get("title") || "Withdrawal proof").trim()
    if (!(file instanceof File) || !file.type.startsWith("image/")) return NextResponse.json({ success: false, message: "Please upload an image proof" }, { status: 400 })
    const proofRef = dbAdmin.collection("withdrawalProofs").doc()
    const extension = file.name.split(".").pop() || "jpg"
    const storagePath = `withdrawalProofs/${proofRef.id}/proof.${extension}`
    const bucketName = process.env.FIREBASE_STORAGE_BUCKET || process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET
    if (!bucketName) return NextResponse.json({ success: false, message: "Storage bucket is not configured" }, { status: 500 })
    const bucketFile = admin.storage().bucket(bucketName).file(storagePath)
    await bucketFile.save(Buffer.from(await file.arrayBuffer()), { metadata: { contentType: file.type, cacheControl: "public,max-age=3600" } })
    const [imageUrl] = await bucketFile.getSignedUrl({ action: "read", expires: "03-01-2035" })
    await proofRef.set({ id: proofRef.id, title, imageUrl, storagePath, createdAt: admin.firestore.FieldValue.serverTimestamp(), updatedAt: admin.firestore.FieldValue.serverTimestamp() })
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("[admin][withdrawal-proofs][POST]", error)
    return NextResponse.json({ success: false, message: "Failed to upload withdrawal proof" }, { status: 500 })
  }
}
