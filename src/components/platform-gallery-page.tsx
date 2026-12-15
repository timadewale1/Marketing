"use client"

import { useEffect, useState } from "react"
import { ChevronLeft, ChevronRight, Image as ImageIcon, MessageSquareHeart } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { readSessionPageCache, writeSessionPageCache } from "@/lib/session-page-cache"

type Item = { id: string; imageUrl?: string; title?: string; authorName?: string; role?: string; rating?: number; comment?: string; verifiedLeads?: number; targetLeads?: number; createdAtMs?: number }

export default function PlatformGalleryPage({ mode }: { mode: "proofs" | "reviews" | "completed" }) {
  const key = `platform-${mode}-page-1`
  const [items, setItems] = useState<Item[]>(() => readSessionPageCache<Item[]>(key) || [])
  const [cursor, setCursor] = useState<string | null>(null)
  const [totalCount, setTotalCount] = useState(0)
  const [history, setHistory] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const load = async (nextCursor: string | null = null) => {
    setLoading(true)
    try {
      const endpoint = mode === "proofs" ? `/api/withdrawal-proofs?limit=12${nextCursor ? `&cursor=${encodeURIComponent(nextCursor)}` : ""}` : mode === "reviews" ? `/api/reviews?mode=feed&limit=12${nextCursor ? `&cursor=${encodeURIComponent(nextCursor)}` : ""}` : `/api/completed-tasks?limit=12${nextCursor ? `&cursor=${encodeURIComponent(nextCursor)}` : ""}`
      const result = await fetch(endpoint, { cache: "no-store" }).then((res) => res.json())
      if (!result.success) throw new Error(result.message || "Unable to load")
      setItems(result.proofs || result.reviews || result.tasks || [])
      setTotalCount(Number(result.totalCount || 0))
      setCursor(result.nextCursor || null)
      if (!nextCursor) writeSessionPageCache(key, result.proofs || result.reviews || [])
    } catch (error) { console.error(error) } finally { setLoading(false) }
  }
  useEffect(() => { void load() }, [])
  const title = mode === "proofs" ? "Withdrawal Proofs" : mode === "reviews" ? "Platform Reviews" : "Completed Tasks Proof"
  const description = mode === "proofs" ? "See completed withdrawal proofs shared on the platform." : mode === "reviews" ? "See what people are saying about their Pamba experience." : "See tasks that have been completed successfully on Pamba."
  return <main className="min-h-screen bg-gradient-to-br from-stone-100 via-amber-50 to-stone-200 px-4 py-8 md:px-8"><div className="mx-auto max-w-6xl"><div className="mb-6"><p className="text-xs font-semibold uppercase tracking-[0.3em] text-amber-700">Pamba community</p><h1 className="mt-2 text-3xl font-bold text-stone-900">{title}</h1><p className="mt-2 text-stone-600">{description}</p><p className="mt-4 inline-flex rounded-full bg-white px-4 py-2 text-sm font-semibold text-stone-700 shadow-sm">Total: {totalCount}</p></div>{loading && !items.length ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{[1,2,3].map((n) => <div key={n} className="h-64 animate-pulse rounded-3xl bg-white/70" />)}</div> : !items.length ? <Card><CardContent className="p-10 text-center text-stone-500">Nothing has been published here yet.</CardContent></Card> : <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{items.map((item) => mode === "proofs" ? <Card key={item.id} className="overflow-hidden"><img src={item.imageUrl} alt={item.title || "Withdrawal proof"} className="aspect-[4/3] w-full object-cover" /><CardContent className="p-4"><p className="font-semibold text-stone-900">{item.title || "Withdrawal proof"}</p></CardContent></Card> : mode === "completed" ? <Card key={item.id}><CardContent className="p-5"><p className="font-semibold text-stone-900">{item.title}</p><p className="mt-3 text-2xl font-bold text-emerald-700">{item.verifiedLeads || 0}/{item.targetLeads || item.verifiedLeads || 0}</p><p className="text-xs uppercase tracking-widest text-stone-500">completed leads</p></CardContent></Card> : <Card key={item.id}><CardContent className="p-5"><div className="flex items-center gap-1 text-amber-500">{Array.from({ length: Math.max(1, Math.min(5, Number(item.rating || 0))) }).map((_, i) => <span key={i}>★</span>)}</div><p className="mt-3 leading-6 text-stone-700">{item.comment || "No comment provided."}</p><p className="mt-4 text-sm font-semibold text-stone-900">{item.authorName || "Pamba user"}</p><p className="text-xs uppercase tracking-widest text-stone-500">{item.role || "Community member"}</p></CardContent></Card>)}</div>}<div className="mt-8 flex justify-center gap-3"><Button variant="outline" disabled={!history.length || loading} onClick={() => { const previous = history[history.length - 1] || null; setHistory((h) => h.slice(0, -1)); void load(previous) }}><ChevronLeft className="mr-2 h-4 w-4" />Previous</Button><Button disabled={!cursor || loading} onClick={() => { if (cursor) { setHistory((h) => [...h, cursor]); void load(cursor) } }}>Next<ChevronRight className="ml-2 h-4 w-4" /></Button></div></div></main>
}
