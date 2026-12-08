"use client"

import { useState, useEffect, useMemo, useRef, useCallback } from "react"

import { 
  PlayCircle, 
  Search, 
  ArrowLeft,
  BookOpen, 
  RefreshCw,
  Sparkles,
  Download,
  Award,
  CheckCircle2
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { cn } from "@/lib/utils"
import { useRouter } from "next/navigation"
import { useAuth } from "@/lib/auth-context"
import { toast } from "sonner"

interface ControlAcademico {
  idUsuario: number
  idCurso: number
  nombreEstudiante: string
  nombreCurso: string
  totalEvaluaciones: number
  evaluacionesCompletadas: number
  promedioNotas: number
  estadoProgreso: string
  certificadoDisponible: boolean
}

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




export default function StudentCoursesPage() {
  const router = useRouter()
  const { user } = useAuth()
  const [courses, setCourses] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid")
  const [activeTab, setActiveTab] = useState("progress")
  const [searchQuery, setSearchQuery] = useState("")
  const [certificateItem, setCertificateItem] =
  useState<ControlAcademico | null>(null)
  const mostrarCertificado = async (course: any) => {
    try {
      const response = await fetch(
        `https://brusben-backend.onrender.com/api/pagos/certificado/${user?.id}/${course.idCurso}`
      )

      if (!response.ok) {
        throw new Error("No se pudo obtener la información académica")
      }

      const data: ControlAcademico = await response.json()

      console.log("Certificado:", data)

      if (!data.certificadoDisponible) {
        toast.error("El certificado aún no está disponible")
        return
      }

      setCertificateItem(data)

    } catch (error) {
      console.error(error)
      toast.error("Error al generar certificado")
    }
  }
  useEffect(() => {
    if (user?.id) {
      fetchMyCourses()
    }
  }, [user])

  const fetchMyCourses = async () => {
    setIsLoading(true)
    try {
      const res = await fetch(`https://brusben-backend.onrender.com/api/pagos/usuario/${user?.id}`)
      if (res.ok) {
        setCourses(await res.json())
      }
    } catch {
      toast.error("Error al cargar tus cursos")
    } finally {
      setIsLoading(false)
    }
  }

  const filteredCourses = useMemo(() => {
    return courses.filter(course => {
      const matchesSearch = course.titulo.toLowerCase().includes(searchQuery.toLowerCase())
      
      if (activeTab === "all") return matchesSearch
      if (activeTab === "completed") return matchesSearch && course.status === "Completado"
      if (activeTab === "progress") return matchesSearch && course.status !== "Completado"
      
      return matchesSearch
    })
  }, [courses, activeTab, searchQuery])
  
  if (certificateItem) {
    return (
      <CertificateView
        item={certificateItem}
        onBack={() => setCertificateItem(null)}
      />
    )
  }

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h4 className="text-2xl font-black tracking-tight text-foreground flex items-center gap-3">
              <BookOpen className="h-6 w-6 text-primary" />
              Mis Cursos
          </h4>
          <p className="text-muted-foreground mt-1 font-medium text-sm">Continúa tu aprendizaje y desarrolla nuevas habilidades estratégicas.</p>
        </div>
        <div className="flex gap-4">
            <Button 
            variant="outline" 
            className="gap-2 h-11 px-6 rounded-xl border-slate-200 hover:bg-slate-50 transition-all duration-200 font-bold"
            onClick={() => router.push("/mis-clases/catalogo")}
          >
            <Sparkles className="h-4 w-4 text-amber-500" />
            Explorar Catálogo
          </Button>
        </div>
      </div>

        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between py-2">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full md:w-auto">
            <TabsList className="bg-card p-1 rounded-xl h-12 border-1 border-gray-200">
              <TabsTrigger value="all" className="px-6 font-bold">TODOS</TabsTrigger>
              <TabsTrigger value="progress" className="px-6 font-bold">EN PROGRESO</TabsTrigger>
              <TabsTrigger value="completed" className="px-6 font-bold">COMPLETADOS</TabsTrigger>
            </TabsList>
          </Tabs>
          
          <div className="flex items-center gap-4">
            <div className="relative w-full md:w-80 group">
              <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400 group-focus-within:text-primary transition-colors bg-card" />
              <Input 
                placeholder="Buscar entre mis clases..." 
                className="pl-12 h-12 w-full bg-card border-1 border-gray-200 focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-primary/10 transition-all rounded-xl text-sm" 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>
        </div>

      <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 2xl:grid-cols-4 pb-20">
        {isLoading ? (
           <div className="col-span-full py-20 text-center animate-pulse">
              <BookOpen className="h-12 w-12 mx-auto mb-4 text-slate-200" />
              <p className="font-bold text-slate-400">Verificando tus inscripciones...</p>
           </div>
        ) : filteredCourses.length === 0 ? (
          <div className="col-span-full py-20 text-center">
             <div className="h-24 w-24 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <BookOpen className="h-10 w-10 text-slate-300" />
             </div>
             <h3 className="text-xl font-bold text-slate-800">No hay cursos coincidentes</h3>
             <p className="text-slate-500 mt-2 mb-8">{searchQuery ? "No encontramos cursos con ese nombre." : "No tienes cursos en esta categoría."}</p>
             {courses.length === 0 && (
               <Button className="rounded-2xl" onClick={() => router.push("/mis-clases/catalogo")}>
                  Ir al Catálogo
               </Button>
             )}
          </div>
        ) : filteredCourses.map((course) => (
          <Card 
            key={course.idPago || course.idCurso} 
            className="p-0 overflow-hidden border border-border/40 hover:shadow-xl hover:-translate-y-1 transition-all duration-500 group rounded-[2rem] bg-card cursor-pointer flex flex-col h-full"
            onClick={() => router.push(`/mis-clases/clase/${course.idCurso}`)}
          >
            
            {/* Imagen con overlay */}
            <div className="relative h-36 overflow-hidden bg-muted">
              <img 
                src={"/cursos/" + course.imgCurso} 
                alt={course.titulo}
                className="w-full h-full object-cover transition-transform duration-700 ease-in-out group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-slate-900/20 to-transparent" />
              
              {/* Badge de estado */}
              <div className="absolute top-4 right-4">
                <Badge 
                  className={cn(
                    "rounded-full px-3 py-1.5 border-0 font-black text-[10px] shadow-lg flex items-center gap-1.5 backdrop-blur-sm tracking-wider uppercase",
                    course.status === "Completado"
                      ? "bg-emerald-500/90 text-white"
                      : "bg-blue-500/90 text-white"
                  )}
                >
                  {course.status === "Completado" && <CheckCircle2 className="h-3 w-3" />}
                  {course.status?.toUpperCase() || "EN PROGRESO"}
                </Badge>
              </div>


              {/* Título sobre la imagen */}
              <div className="absolute bottom-0 left-0 right-0 p-6">
                <h3 className="text-lg font-black text-white leading-tight line-clamp-2 drop-shadow-lg">
                  {course.titulo}
                </h3>
              </div>
            </div>

            {/* Contenido */}
            <CardContent className="px-6 py-5 flex-1 flex flex-col gap-4">
              
              {/* Badge categoría movido al contenido */}
              <div className="flex items-center">
                <Badge 
                  style={{ backgroundColor: course.catColor || "#6366f1" }}
                  className="text-white text-[10px] font-black border-0 px-3 py-1 shadow-md uppercase tracking-wider"
                >
                  {course.categoria || course.catNombre || "General"}
                </Badge>
              </div>
              
              {/* Docente igual que catálogo */}
              <div className="flex items-center gap-3 p-3 bg-muted/40 rounded-2xl border border-border/40">
                <div className="h-9 w-9 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                  <span className="text-xs font-black text-primary">
                    {course.docenteNombre?.substring(0, 1) || "D"}
                  </span>
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] text-muted-foreground font-black uppercase tracking-widest leading-none mb-1">Docente</p>
                  <p className="text-sm font-bold text-foreground truncate leading-none">{course.docenteNombre || "No asignado"}</p>
                </div>
              </div>

              {/* Barra de progreso */}
              <div className="space-y-2 mt-auto">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Progreso</span>
                  <span className="text-xs font-black text-foreground">{course.progreso || 0}%</span>
                </div>
                <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div 
                    className={cn(
                      "h-full rounded-full transition-all duration-1000 ease-out",
                      course.progreso === 100 
                        ? "bg-gradient-to-r from-emerald-500 to-emerald-400" 
                        : "bg-gradient-to-r from-primary to-blue-400"
                    )}
                    style={{ width: `${course.progreso || 0}%` }}
                  />
                </div>
              </div>
            </CardContent>

            {/* Footer con botón */}
            <CardFooter className="px-6 pb-6 pt-0">
              <div className="w-full flex gap-2">
                
                {/* Botón Curso */}
                <Button
                  className={cn(
                    "flex-1 rounded-2xl h-11 font-black shadow-lg transition-all duration-300 gap-2 flex items-center justify-center group/btn active:scale-95",
                    course.status === "Completado"
                      ? "bg-primary text-white hover:bg-primary/90 shadow-primary/20"
                      : "bg-primary text-white hover:bg-primary/90 shadow-primary/20"
                  )}
                  onClick={(e) => {
                    e.stopPropagation()
                    router.push(`/mis-clases/clase/${course.idCurso}`)
                  }}
                >
                  <PlayCircle className="h-4 w-4 group-hover/btn:translate-x-0.5 transition-transform" />
                  Ver Curso
                </Button>

                {/* Botón Certificado */}
                {course.status === "Completado" && (
                  <Button
                    variant="outline"
                    className="flex-1 rounded-2xl h-11 font-black gap-2 border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                    onClick={(e) => {
                      e.stopPropagation()

                      // aquí luego abriremos el certificado
                     mostrarCertificado(course)
                    }}
                  >
                    <Award className="h-4 w-4" />
                    Certificado
                  </Button>
                )}
                
              </div>
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  )
}
