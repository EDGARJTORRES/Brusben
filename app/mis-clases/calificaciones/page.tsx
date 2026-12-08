"use client"

import React, { useEffect, useState } from "react"
import { useAuth } from "@/lib/auth-context"
import { toast } from "sonner"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Award,
  BookOpen,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  GraduationCap,
  TrendingUp,
} from "lucide-react"
import { cn } from "@/lib/utils"

/* ── Tipos ─────────────────────────────────────────── */
type EvaluacionCol = {
  idEvaluacion: number
  titulo?: string
  key: string
}

type CursoCalificaciones = {
  idCurso: number
  titulo?: string
  evaluaciones: EvaluacionCol[]
  notas: Record<string, number | null>
}

type CursoResumen = {
  idCurso: number
  titulo?: string
  totalEvaluaciones: number
}

/* ── Helper color nota ──────────────────────────────── */
function notaColor(nota: number | null) {
  if (nota === null) return "bg-slate-100 text-slate-500 border border-slate-200"
  if (nota >= 14) return "bg-emerald-500 text-white"
  if (nota >= 11) return "bg-amber-400 text-white"
  return "bg-rose-500 text-white"
}

function notaLabel(nota: number | null) {
  if (nota === null) return "—"
  return Number(nota).toFixed(2)
}

/* ── Fila de curso expandible ───────────────────────── */
function CursoCard({
  resumen,
  idUsuario,
}: {
  resumen: CursoResumen
  idUsuario: number
}) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [data, setData] = useState<CursoCalificaciones | null>(null)

  const toggle = async () => {
    if (open) { setOpen(false); return }
    setOpen(true)
    if (data) return // ya cargado
    setLoading(true)
    try {
      const res = await fetch(
        `https://brusben-backend.onrender.com/api/calificaciones/estudiante/${idUsuario}/curso/${resumen.idCurso}`
      )
      if (!res.ok) throw new Error("Error al cargar notas")
      setData(await res.json())
    } catch (e: any) {
      toast.error(e?.message || "Error al cargar notas")
      setOpen(false)
    } finally {
      setLoading(false)
    }
  }

  const promedio = React.useMemo(() => {
    if (!data) return null

    const vals = Object.values(data.notas).map((n) =>
      n === null || n === undefined ? 0 : Number(n)
    )

    if (!vals.length) return null

    return vals.reduce((a, b) => a + b, 0) / vals.length
  }, [data])

  const completadas = data
    ? Object.values(data.notas).filter((n) => n !== null).length
    : 0

  return (
    <Card
      className={cn(
        "overflow-hidden transition-all duration-300 border border-border/50",
        open ? "shadow-lg" : "shadow-sm hover:shadow-md"
      )}
    >
      {/* Cabecera clickeable */}
      <button
        className="w-full text-left"
        onClick={toggle}
      >
        <CardHeader className="py-4 px-6">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <div className="rounded-xl bg-primary/10 p-3 shrink-0">
                <BookOpen className="h-5 w-5 text-primary" />
              </div>
              <div className="min-w-0">
                <CardTitle className="text-base font-black truncate">
                  {resumen.titulo || `Curso ${resumen.idCurso}`}
                </CardTitle>
                <p className="text-xs text-muted-foreground mt-0.5 font-medium">
                  {resumen.totalEvaluaciones} evaluación
                  {resumen.totalEvaluaciones !== 1 ? "es" : ""}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              {data && promedio !== null && (
                <div className="hidden sm:flex flex-col items-end">
                  <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">
                    Promedio
                  </span>
                  <span
                    className={cn(
                      "text-sm font-black px-2 py-0.5 rounded-lg",
                      promedio >= 14
                        ? "text-emerald-600 bg-emerald-50"
                        : promedio >= 11
                        ? "text-amber-600 bg-amber-50"
                        : "text-rose-600 bg-rose-50"
                    )}
                  >
                    {promedio.toFixed(2)} / 20
                  </span>
                </div>
              )}

              {data && (
                <Badge variant="secondary" className="gap-1.5 px-3 py-1">
                  <ClipboardCheck className="h-3 w-3" />
                  {completadas}/{resumen.totalEvaluaciones}
                </Badge>
              )}

              <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center">
                {open ? (
                  <ChevronUp className="h-4 w-4 text-muted-foreground" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-muted-foreground" />
                )}
              </div>
            </div>
          </div>
        </CardHeader>
      </button>

      {/* Tabla de notas */}
      {open && (
        <CardContent className="p-0 border-t border-border/50">
          {loading ? (
            <div className="flex items-center justify-center py-10 gap-3 text-muted-foreground">
              <div className="h-5 w-5 rounded-full border-2 border-primary border-t-transparent animate-spin" />
              <span className="text-sm font-medium">Cargando notas...</span>
            </div>
          ) : data && data.evaluaciones.length > 0 ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/40">
                    <TableHead className="font-black text-xs uppercase tracking-wider pl-6">
                      Evaluación
                    </TableHead>
                    <TableHead className="text-right font-black text-xs uppercase tracking-wider pr-6">
                      Nota
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.evaluaciones.map((ev) => {
                    const nota = data.notas?.[ev.key] ?? null
                    return (
                      <TableRow key={ev.key} className="hover:bg-muted/20">
                        <TableCell className="pl-6 py-3">
                          <div className="flex items-center gap-2">
                            <div className="h-2 w-2 rounded-full bg-primary/30 shrink-0" />
                            <span className="text-sm font-medium">
                              {ev.titulo || `Evaluación ${ev.idEvaluacion}`}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="text-right pr-6 py-3">
                          <Badge
                            className={cn(
                              "text-[11px] font-black px-3 py-1 min-w-[60px] justify-center",
                              nota === null
                                ? "bg-slate-100 text-slate-500 border border-slate-200 hover:bg-slate-100"
                                : nota >= 14
                                ? "bg-emerald-500 text-white hover:bg-emerald-600"
                                : nota >= 11
                                ? "bg-amber-400 text-white hover:bg-amber-500"
                                : "bg-rose-500 text-white hover:bg-rose-600"
                            )}
                          >
                            {nota === null ? "Sin intento" : Number(nota).toFixed(2)}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>

              {/* Resumen del curso */}
              {promedio !== null && (
                <div className="flex items-center justify-between px-6 py-3 bg-muted/30 border-t border-border/40">
                  <div className="flex items-center gap-2 text-xs text-muted-foreground font-bold">
                    <TrendingUp className="h-3.5 w-3.5" />
                    Promedio del curso
                  </div>
                  <span
                    className={cn(
                      "text-sm font-black px-3 py-1 rounded-lg",
                      promedio >= 14
                        ? "text-emerald-700 bg-emerald-100"
                        : promedio >= 11
                        ? "text-amber-700 bg-amber-100"
                        : "text-rose-700 bg-rose-100"
                    )}
                  >
                    {promedio.toFixed(2)} / 20
                  </span>
                </div>
              )}
            </div>
          ) : data ? (
            <div className="py-10 text-center text-muted-foreground text-sm">
              Este curso no tiene evaluaciones registradas.
            </div>
          ) : null}
        </CardContent>
      )}
    </Card>
  )
}

/* ── Página principal ───────────────────────────────── */
export default function EstudianteCalificacionesPage() {
  const { user } = useAuth()
  const [cursos, setCursos] = useState<CursoResumen[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!user?.id) return
    let mounted = true

    const load = async () => {
      setIsLoading(true)
      setError(null)
      try {
        const res = await fetch(
          `https://brusben-backend.onrender.com/api/calificaciones/estudiante/${user.id}/cursos`
        )
        if (!res.ok) throw new Error("Error al cargar tus cursos")
        const data = await res.json()
        if (!mounted) return
        setCursos(
          Array.isArray(data)
            ? data.map((x: any) => ({
                idCurso: Number(x.idCurso),
                titulo: x.titulo,
                totalEvaluaciones: Number(x.totalEvaluaciones ?? 0),
              }))
            : []
        )
      } catch (e: any) {
        if (!mounted) return
        setError(e?.message || "Error al cargar datos")
        toast.error(e?.message || "Error al cargar datos")
      } finally {
        if (!mounted) return
        setIsLoading(false)
      }
    }

    load()
    return () => { mounted = false }
  }, [user?.id])

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="text-center space-y-4">
          <div className="mx-auto h-10 w-10 rounded-full border-4 border-primary border-t-transparent animate-spin" />
          <p className="text-muted-foreground font-medium">
            Cargando tus calificaciones...
          </p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <Card className="border-rose-200">
        <CardHeader>
          <CardTitle className="text-rose-600">Error al cargar datos</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">{error}</CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Encabezado */}
      <div>
        <div className="flex items-center gap-3 mb-1">
          <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center">
            <GraduationCap className="h-5 w-5 text-primary" />
          </div>
          <h1 className="text-3xl font-black tracking-tight">Mis Calificaciones</h1>
        </div>
        <p className="text-muted-foreground ml-13 pl-0.5 text-sm mt-1">
          Haz clic en un curso para ver tus notas por evaluación.
        </p>
      </div>

      {/* Lista vacía */}
      {cursos.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="py-20 text-center">
            <div className="mx-auto mb-5 h-20 w-20 rounded-full bg-muted flex items-center justify-center">
              <Award className="h-10 w-10 text-muted-foreground/40" />
            </div>
            <h3 className="text-xl font-semibold">Sin cursos registrados</h3>
            <p className="mt-2 text-sm text-muted-foreground max-w-xs mx-auto">
              Aún no tienes cursos con evaluaciones. Inscríbete y completa
              evaluaciones para ver tus notas aquí.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {cursos.map((c) => (
            <CursoCard key={c.idCurso} resumen={c} idUsuario={user!.id} />
          ))}
        </div>
      )}
    </div>
  )
}
