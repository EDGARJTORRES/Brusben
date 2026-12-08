"use client"

import { useState, useEffect, useMemo, useRef, useCallback } from "react"
import {
  GraduationCap, Search, BookOpen, CheckCircle2, Clock,
  ChevronLeft, ChevronRight, RefreshCw, TrendingUp, Award,
  BarChart3, Users, Download, ArrowLeft,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { cn } from "@/lib/utils"
import { toast } from "sonner"

// ── Types ─────────────────────────────────────────────────────────────────────

interface ControlAcademico {
  idUsuario: number
  nombreEstudiante: string
  nombreCurso: string
  totalEvaluaciones: number
  evaluacionesCompletadas: number
  promedioNotas: number
  estadoProgreso: string
}

// ── QR generator ──────────────────────────────────────────────────────────────

function generateQRDataUrl(text: string, size = 160): Promise<string> {
  return new Promise((resolve) => {
    const doGenerate = () => {
      try {
        const w = window as typeof window & {
          qrcode?: (typeNumber: number, errorCorrectionLevel: string) => {
            addData: (s: string) => void
            make: () => void
            createDataURL: (cellSize: number, margin: number) => string
          }
        }
        if (!w.qrcode) { resolve(""); return }
        const qr = w.qrcode(0, "M")
        qr.addData(text)
        qr.make()
        const cellSize = Math.max(2, Math.floor(size / 33))
        resolve(qr.createDataURL(cellSize, 2))
      } catch { resolve("") }
    }

    const w = window as typeof window & { qrcode?: unknown }
    if (w.qrcode) { doGenerate(); return }

    const existing = document.getElementById("qrcode-gen-script")
    if (existing) { existing.addEventListener("load", doGenerate); return }

    const script = document.createElement("script")
    script.id = "qrcode-gen-script"
    script.src = "https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js"
    script.onload = doGenerate
    script.onerror = () => resolve("")
    document.head.appendChild(script)
  })
}

// ── Draw certificate ──────────────────────────────────────────────────────────

function drawCertificate(
  canvas: HTMLCanvasElement,
  bgImage: HTMLImageElement | null,
  qrDataUrl: string,
  data: { nombre: string; curso: string; promedio: string; evaluaciones: string; fecha: string; id: string }
) {
  const W = 1280, H = 905
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext("2d")
  if (!ctx) return

  if (bgImage) {
    ctx.drawImage(bgImage, 0, 0, W, H)
  } else {
    ctx.fillStyle = "#fffdf5"
    ctx.fillRect(0, 0, W, H)
    ctx.strokeStyle = "#C9A227"; ctx.lineWidth = 18
    ctx.strokeRect(20, 20, W - 40, H - 40)
    ctx.strokeStyle = "#E8C84A"; ctx.lineWidth = 4
    ctx.strokeRect(36, 36, W - 72, H - 72)
    ctx.textAlign = "center"
    ctx.font = "bold 96px Georgia, serif"; ctx.fillStyle = "#1a1a1a"
    ctx.fillText("CERTIFICADO", W / 2, 185)
    ctx.font = "bold 54px Georgia, serif"; ctx.fillStyle = "#C9A227"
    ctx.fillText("FINALIZACIÓN", W / 2, 265)
    ctx.font = "28px Georgia, serif"; ctx.fillStyle = "#444"
    ctx.fillText("Brusben E.I.R.L certifica que:", W / 2, 370)
    ctx.strokeStyle = "#C9A227"; ctx.lineWidth = 1.5
    ctx.beginPath(); ctx.moveTo(200, 460); ctx.lineTo(W - 200, 460); ctx.stroke()
    ctx.font = "28px Georgia, serif"; ctx.fillStyle = "#444"
    ctx.fillText("Ha finalizado correctamente la totalidad de las lecciones del", W / 2, 530)
    ctx.fillText("curso de:", W / 2, 568)
    ctx.strokeStyle = "#C9A227"; ctx.lineWidth = 1
    ctx.beginPath(); ctx.moveTo(440, 760); ctx.lineTo(840, 760); ctx.stroke()
    ctx.font = "22px Georgia, serif"; ctx.fillStyle = "#222"
    ctx.fillText("Rodrigo Morazzani", W / 2, 790)
    ctx.fillText("Gerente General", W / 2, 820)
  }

  ctx.textAlign = "center"
  ctx.shadowColor = "rgba(255,255,255,0.95)"; ctx.shadowBlur = 10
  ctx.font = "bold 54px Georgia, serif"; ctx.fillStyle = "#1a1a1a"
  ctx.fillText(data.nombre, W / 2, 440)

  const courseText = `"${data.curso}"`
  ctx.font = ctx.measureText(courseText).width > 800 ? "bold 30px Georgia, serif" : "bold 38px Georgia, serif"
  ctx.fillStyle = "#8B6914"
  ctx.fillText(courseText, W / 2, 560)

  ctx.shadowColor = "transparent"; ctx.shadowBlur = 0
  ctx.font = "20px Georgia, serif"; ctx.fillStyle = "#555"
  ctx.fillText(`Fecha de emisión: ${data.fecha}`, W / 2, 595)
  ctx.font = "14px monospace"; ctx.fillStyle = "#888"
  ctx.fillText(`ID: ${data.id}`, W / 2, 620)

  if (qrDataUrl) {
    const qrImg = new Image()
    qrImg.onload = () => {
      const QS = 148, QX = W - QS - 70, QY = H - QS - 90
      ctx.fillStyle = "#fffdf5"
      ctx.fillRect(QX - 10, QY - 10, QS + 20, QS + 20)
      ctx.strokeStyle = "#C9A227"; ctx.lineWidth = 2.5
      ctx.strokeRect(QX - 10, QY - 10, QS + 20, QS + 20)
      ctx.drawImage(qrImg, QX, QY, QS, QS)
      ctx.font = "12px monospace"; ctx.fillStyle = "#8B6914"; ctx.textAlign = "center"
      ctx.fillText("Verificar certificado", QX + QS / 2, QY + QS + 22)
    }
    qrImg.src = qrDataUrl
  }
}

// ── Certificate View (full page replacement) ──────────────────────────────────

interface CertificateViewProps {
  item: ControlAcademico
  onBack: () => void
}

function CertificateView({ item, onBack }: CertificateViewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading")

  const certData = useMemo(() => ({
    nombre: item.nombreEstudiante,
    curso: item.nombreCurso,
    promedio: item.promedioNotas.toFixed(1),
    evaluaciones: `${item.evaluacionesCompletadas}/${item.totalEvaluaciones}`,
    fecha: new Date().toLocaleDateString("es-PE", { year: "numeric", month: "long", day: "numeric" }),
    id: `BRUSBEN-${item.idUsuario}-${Date.now()}`,
  }), [item])

  const qrText = [
    `Certificado: ${certData.id}`,
    `Estudiante: ${certData.nombre}`,
    `Curso: ${certData.curso}`,
    `Promedio: ${certData.promedio} pts`,
    `Evaluaciones: ${certData.evaluaciones}`,
    `Fecha: ${certData.fecha}`,
    `Institución: Brusben E.I.R.L.`,
  ].join(" | ")

  const build = useCallback(async () => {
    setStatus("loading")
    const canvas = canvasRef.current
    if (!canvas) return

    const qrUrl = await generateQRDataUrl(qrText, 200)

    const bgImage = await new Promise<HTMLImageElement | null>((res) => {
      const img = new Image()
      img.crossOrigin = "anonymous"
      img.onload = () => res(img)
      img.onerror = () => { console.warn("Imagen no encontrada — usando fallback"); res(null) }
      img.src = "/images/formato_certificado2.png"
    })

    drawCertificate(canvas, bgImage, qrUrl, certData)
    setTimeout(() => setStatus("ready"), 450)
  }, [certData, qrText])

  useEffect(() => { build() }, [build])

  const handleDownload = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const link = document.createElement("a")
    link.download = `Certificado_${certData.nombre.replace(/\s+/g, "_")}.png`
    link.href = canvas.toDataURL("image/png", 1.0)
    link.click()
    toast.success("Certificado descargado exitosamente")
  }

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">

      {/* Top bar */}
      <div className="flex items-center justify-between gap-4">
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-sm font-bold text-muted-foreground hover:text-foreground transition-colors group"
        >
          <span className="h-9 w-9 rounded-xl border border-border bg-card flex items-center justify-center group-hover:bg-muted transition-all">
            <ArrowLeft className="h-4 w-4" />
          </span>
          Regresar al listado
        </button>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="h-9 rounded-xl font-bold gap-2"
            onClick={build}
            disabled={status === "loading"}
          >
            <RefreshCw className={cn("h-3.5 w-3.5", status === "loading" && "animate-spin")} />
            Regenerar
          </Button>
          <Button
            onClick={handleDownload}
            disabled={status !== "ready"}
            className="h-9 rounded-xl font-bold gap-2 bg-amber-500 hover:bg-amber-600 text-white border-0 shadow-sm shadow-amber-500/30"
          >
            <Download className="h-4 w-4" />
            Descargar PNG
          </Button>
        </div>
      </div>

      {/* Student info strip */}
      <div className="bg-card rounded-2xl border border-border/40 px-5 py-4 flex flex-wrap items-center gap-4">
        <div className="h-12 w-12 rounded-xl bg-amber-500/10 flex items-center justify-center flex-shrink-0">
          <Award className="h-6 w-6 text-amber-600" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-black text-base text-foreground truncate">{certData.nombre}</p>
          <p className="text-sm text-muted-foreground font-medium truncate">{certData.curso}</p>
        </div>
        <div className="flex items-center gap-3 flex-shrink-0 text-center">
          {[
            { label: "Promedio", value: `${certData.promedio} pts` },
            { label: "Evaluaciones", value: certData.evaluaciones },
            { label: "Fecha", value: certData.fecha },
          ].map((d) => (
            <div key={d.label} className="text-right hidden sm:block">
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground text-center">{d.label}</p>
              <p className="text-sm font-bold text-foreground text-center">{d.value}</p>
            </div>
          ))}
          <Badge className="bg-emerald-500/10 text-emerald-600 border-0 font-black text-xs rounded-full px-3 flex-shrink-0">
            <CheckCircle2 className="h-3 w-3 mr-1 inline" /> Completado
          </Badge>
        </div>
      </div>

      {/* Certificate canvas area */}
      <div className="bg-card rounded-2xl border border-border/40 overflow-hidden">
        {status === "loading" && (
          <div className="flex flex-col items-center justify-center py-24 gap-4 text-muted-foreground">
            <RefreshCw className="h-10 w-10 animate-spin text-amber-500" />
            <div className="text-center">
              <p className="font-bold text-sm text-foreground">Generando certificado...</p>
              <p className="text-xs text-muted-foreground mt-1">Cargando imagen y código QR</p>
            </div>
          </div>
        )}

        {status === "error" && (
          <div className="flex flex-col items-center justify-center py-24 gap-3 text-rose-500">
            <p className="font-bold text-sm">No se pudo generar el certificado</p>
            <button onClick={build} className="text-xs font-bold underline">Reintentar</button>
          </div>
        )}

        <canvas
          ref={canvasRef}
          className={cn(
            "w-full transition-opacity duration-500 block",
            status !== "ready" ? "opacity-0 h-0" : "opacity-100"
          )}
        />
      </div>

      {/* ID footer */}
      <p className="text-center text-[11px] text-muted-foreground font-medium pb-2">
        ID del certificado:{" "}
        <span className="font-mono text-foreground">{certData.id}</span>
      </p>
    </div>
  )
}

// ── Skeleton ──────────────────────────────────────────────────────────────────

function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-xl bg-muted", className)} />
}

const ITEMS_PER_PAGE = 12

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function ControlAcademicoPage() {
  const [reporte, setReporte] = useState<ControlAcademico[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [filtroEstado, setFiltroEstado] = useState("TODOS")
  const [filtroCurso, setFiltroCurso] = useState("TODOS")
  const [page, setPage] = useState(1)
  const [certificateItem, setCertificateItem] = useState<ControlAcademico | null>(null)

  const fetchReporte = async () => {
    setLoading(true)
    try {
      const res = await fetch("https://brusben-backend.onrender.com/api/control-academico/reporte")
      if (res.ok) setReporte(await res.json())
      else toast.error("Error al cargar el reporte")
    } catch {
      toast.error("Error de conexión con el servidor")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchReporte() }, [])
  useEffect(() => { setPage(1) }, [search, filtroEstado, filtroCurso])

  const cursos = useMemo(() =>
    Array.from(new Set(reporte.map((r) => r.nombreCurso))).sort(), [reporte])

  const filtered = useMemo(() =>
    reporte.filter((r) => {
      const matchSearch =
        r.nombreEstudiante.toLowerCase().includes(search.toLowerCase()) ||
        r.nombreCurso.toLowerCase().includes(search.toLowerCase())
      const matchEstado = filtroEstado === "TODOS" || r.estadoProgreso === filtroEstado
      const matchCurso = filtroCurso === "TODOS" || r.nombreCurso === filtroCurso
      return matchSearch && matchEstado && matchCurso
    }), [reporte, search, filtroEstado, filtroCurso])

  const totalPages = Math.ceil(filtered.length / ITEMS_PER_PAGE)
  const paginated = filtered.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE)

  const totalEstudiantes = new Set(reporte.map((r) => r.idUsuario)).size
  const completados = reporte.filter((r) => r.estadoProgreso === "COMPLETADO").length
  const enProgreso = reporte.filter((r) => r.estadoProgreso === "EN_PROGRESO").length
  const promedioGeneral = reporte.length > 0
    ? reporte.reduce((a, r) => a + r.promedioNotas, 0) / reporte.length : 0

  const getPageNums = (): number[] => {
    if (totalPages <= 5) return Array.from({ length: totalPages }, (_, i) => i + 1)
    if (page <= 3) return [1, 2, 3, 4, 5]
    if (page >= totalPages - 2) return [totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages]
    return [page - 2, page - 1, page, page + 1, page + 2]
  }

  // ── Si hay certificado seleccionado → mostrar vista de certificado ────────
  if (certificateItem) {
    return (
      <CertificateView
        item={certificateItem}
        onBack={() => setCertificateItem(null)}
      />
    )
  }

  // ── Vista principal ───────────────────────────────────────────────────────
  return (
    <div className="space-y-7 animate-in fade-in slide-in-from-bottom-4 duration-700">

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h4 className="text-2xl font-black tracking-tight text-foreground flex items-center gap-3">
            <GraduationCap className="h-6 w-6 text-primary" />
            Control Académico
          </h4>
          <p className="text-muted-foreground text-sm font-medium mt-1">
            Avance de cada estudiante en sus evaluaciones por curso.
          </p>
        </div>
        <Button variant="outline" size="sm"
          className="h-10 rounded-xl font-bold gap-2 border-border self-start sm:self-auto"
          onClick={fetchReporte} disabled={loading}>
          <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
          Actualizar
        </Button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Estudiantes inscritos", value: loading ? null : totalEstudiantes, icon: Users, color: "bg-blue-500/10 text-blue-600" },
          { label: "Completaron el curso", value: loading ? null : completados, icon: CheckCircle2, color: "bg-emerald-500/10 text-emerald-600" },
          { label: "En progreso", value: loading ? null : enProgreso, icon: Clock, color: "bg-amber-500/10 text-amber-600" },
          { label: "Promedio general", value: loading ? null : promedioGeneral.toFixed(1) + " pts", icon: BarChart3, color: "bg-violet-500/10 text-violet-600" },
        ].map((k) => (
          <div key={k.label} className="bg-card rounded-2xl shadow-sm border-0 p-5 flex items-center gap-4">
            <div className={cn("p-3 rounded-xl flex-shrink-0", k.color)}>
              <k.icon className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">{k.label}</p>
              {k.value === null
                ? <Skeleton className="h-6 w-12 mt-1" />
                : <p className="text-xl font-black text-foreground">{k.value}</p>}
            </div>
          </div>
        ))}
      </div>

      <div className="bg-card rounded-2xl shadow-sm border-0 overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center gap-3 px-5 py-4 border-b border-border/50">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Buscar estudiante o curso..." value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-10 rounded-xl bg-muted/40 border-0 font-medium" />
          </div>
          <Select value={filtroCurso} onValueChange={setFiltroCurso}>
            <SelectTrigger className="h-10 w-56 rounded-xl bg-muted/40 border-0 font-bold">
              <BookOpen className="h-4 w-4 mr-2 text-muted-foreground" />
              <SelectValue placeholder="Todos los cursos" />
            </SelectTrigger>
            <SelectContent className="rounded-xl">
              <SelectItem value="TODOS">Todos los cursos</SelectItem>
              {cursos.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={filtroEstado} onValueChange={setFiltroEstado}>
            <SelectTrigger className="h-10 w-44 rounded-xl bg-muted/40 border-0 font-bold">
              <SelectValue placeholder="Estado" />
            </SelectTrigger>
            <SelectContent className="rounded-xl">
              <SelectItem value="TODOS">Todos</SelectItem>
              <SelectItem value="COMPLETADO">Completados</SelectItem>
              <SelectItem value="EN_PROGRESO">En Progreso</SelectItem>
            </SelectContent>
          </Select>
          <span className="ml-auto inline-flex items-center rounded-full bg-green-500 px-3 py-1 text-xs font-semibold text-white">
            {filtered.length} registros
          </span>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 p-5">
            {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-52" />)}
          </div>
        ) : paginated.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-muted-foreground gap-3">
            <div className="h-16 w-16 rounded-2xl bg-muted flex items-center justify-center">
              <GraduationCap className="h-8 w-8 opacity-30" />
            </div>
            <p className="font-bold text-sm">No se encontraron resultados</p>
            {search && (
              <button onClick={() => setSearch("")} className="text-xs text-primary font-bold hover:underline">
                Limpiar búsqueda
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 p-5">
            {paginated.map((item, i) => (
              <EstudianteCard key={i} item={item}
                onGenerateCertificate={() => setCertificateItem(item)} />
            ))}
          </div>
        )}

        {!loading && filtered.length > ITEMS_PER_PAGE && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-5 py-4 border-t border-border/50 bg-muted/10">
            <p className="text-sm text-muted-foreground font-medium">
              Mostrando{" "}
              <span className="font-bold text-foreground">{(page - 1) * ITEMS_PER_PAGE + 1}</span>
              {" – "}
              <span className="font-bold text-foreground">{Math.min(page * ITEMS_PER_PAGE, filtered.length)}</span>
              {" de "}
              <span className="font-bold text-foreground">{filtered.length}</span>
            </p>
            <div className="flex items-center gap-1.5">
              <button onClick={() => setPage((p) => Math.max(p - 1, 1))} disabled={page === 1}
                className="h-9 px-3 rounded-xl border border-border bg-card text-sm font-bold text-muted-foreground hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed transition-all flex items-center gap-1">
                <ChevronLeft className="h-4 w-4" /> Anterior
              </button>
              {getPageNums().map((n) => (
                <button key={n} onClick={() => setPage(n)}
                  className={cn("h-9 w-9 rounded-xl text-sm font-bold transition-all",
                    page === n ? "bg-primary text-white shadow-md shadow-primary/25"
                      : "border border-border bg-card text-muted-foreground hover:bg-muted")}>
                  {n}
                </button>
              ))}
              <button onClick={() => setPage((p) => Math.min(p + 1, totalPages))} disabled={page === totalPages}
                className="h-9 px-3 rounded-xl border border-border bg-card text-sm font-bold text-muted-foreground hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed transition-all flex items-center gap-1">
                Siguiente <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

// ── Card ──────────────────────────────────────────────────────────────────────

interface EstudianteCardProps {
  item: ControlAcademico
  onGenerateCertificate: () => void
}

function EstudianteCard({ item, onGenerateCertificate }: EstudianteCardProps) {
  const progress = item.totalEvaluaciones > 0
    ? (item.evaluacionesCompletadas / item.totalEvaluaciones) * 100 : 0
  const completado = item.estadoProgreso === "COMPLETADO"
  const notaColor = item.promedioNotas >= 14 ? "text-emerald-600"
    : item.promedioNotas >= 10 ? "text-amber-600"
      : item.promedioNotas > 0 ? "text-rose-500" : "text-muted-foreground"
  const initials = item.nombreEstudiante.split(" ").slice(0, 2).map((p) => p[0]).join("").toUpperCase()

  return (
    <div className="bg-card rounded-2xl border border-border/40 p-5 hover:shadow-md hover:border-border transition-all group flex flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="h-10 w-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-black text-sm flex-shrink-0">
            {initials}
          </div>
          <div className="min-w-0">
            <p className="font-bold text-sm text-foreground truncate group-hover:text-primary transition-colors">
              {item.nombreEstudiante}
            </p>
            <p className="text-[11px] text-muted-foreground truncate font-medium">{item.nombreCurso}</p>
          </div>
        </div>
        <Badge className={cn("text-[10px] font-black border-0 rounded-full px-2.5 flex-shrink-0",
          completado ? "bg-emerald-500/10 text-emerald-600" : "bg-amber-500/10 text-amber-600")}>
          {completado ? <CheckCircle2 className="h-3 w-3 mr-1 inline" /> : <Clock className="h-3 w-3 mr-1 inline" />}
          {completado ? "Completado" : "En Progreso"}
        </Badge>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-muted-foreground flex items-center gap-1.5">
            <BookOpen className="h-3.5 w-3.5" /> Evaluaciones
          </span>
          <span className="font-black text-foreground">{item.evaluacionesCompletadas} / {item.totalEvaluaciones}</span>
        </div>
        <div className="h-2 rounded-full bg-muted overflow-hidden">
          <div className={cn("h-full rounded-full transition-all duration-700", completado ? "bg-emerald-500" : "bg-primary")}
            style={{ width: `${progress}%` }} />
        </div>
        <p className="text-[10px] text-muted-foreground font-medium text-right">{Math.round(progress)}% completado</p>
      </div>

      <div className="flex items-center justify-between pt-1 border-t border-border/40">
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-medium">
          <Award className="h-3.5 w-3.5" /> Promedio de notas
        </div>
        <div className="flex items-center gap-1">
          {item.promedioNotas > 0 ? (
            <>
              <TrendingUp className={cn("h-3.5 w-3.5", notaColor)} />
              <span className={cn("font-black text-base", notaColor)}>{item.promedioNotas.toFixed(1)}</span>
              <span className="text-[10px] text-muted-foreground font-medium">pts</span>
            </>
          ) : (
            <span className="text-xs text-muted-foreground font-medium italic">Sin intentos</span>
          )}
        </div>
      </div>

      {completado && (
        <button onClick={onGenerateCertificate}
          className="w-full mt-1 h-9 rounded-xl text-xs font-black flex items-center justify-center gap-2 transition-all
            bg-gradient-to-r from-amber-500/10 to-yellow-400/10 border border-amber-400/40
            text-amber-700 dark:text-amber-400
            hover:from-amber-500/20 hover:to-yellow-400/20 hover:border-amber-500/60 hover:shadow-sm hover:shadow-amber-500/10 px-4">
          <Award className="h-3.5 w-3.5" />
          Generar Certificado
          <Download className="h-3.5 w-3.5 ml-auto opacity-60" />
        </button>
      )}
    </div>
  )
}