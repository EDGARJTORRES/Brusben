"use client"

import React, { useEffect, useMemo, useState } from "react"
import { useParams } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { toast } from "sonner"
import {
  ArrowLeft,
  BookOpen,
  ClipboardCheck,
  GraduationCap,
  TrendingUp,
  Users,
} from "lucide-react"
import { cn } from "@/lib/utils"

/* ── Tipos ──────────────────────────────────────────── */
type EstudianteRow = {
  idUsuario: number
  nombres?: string
  email?: string
  notas: Record<string, number | null>
}

type CursoCalificacionesPayload = {
  idCurso: number
  titulo?: string
  estudiantes: EstudianteRow[]
  evaluaciones: {
    idEvaluacion: number
    titulo?: string
    key: string
  }[]
}

/* ── Helpers ────────────────────────────────────────── */
function getNota(nota: number | null | undefined) {
  if (nota == null) return null
  return Number(nota)
}

function notaBadgeClass(nota: number | null) {
  if (nota === null)
    return "bg-slate-100 text-slate-400 border border-slate-200 hover:bg-slate-100"
  if (nota >= 14) return "bg-emerald-500 text-white hover:bg-emerald-600"
  if (nota >= 11) return "bg-amber-400 text-white hover:bg-amber-500"
  return "bg-rose-500 text-white hover:bg-rose-600"
}

function promedioEstudiante(
  notas: Record<string, number | null>,
  keys: string[]
) {
  const vals = keys.map((k) => {
    const nota = notas?.[k]
    return nota === null || nota === undefined ? 0 : Number(nota)
  })

  if (vals.length === 0) return null

  return vals.reduce((a, b) => a + b, 0) / vals.length
}

/* ── Página ─────────────────────────────────────────── */
export default function AdminCursoCalificacionesPage() {
  const params = useParams<{ cursoId: string }>()
  const cursoId = Number(params?.cursoId)
  const puedeCargar = Number.isFinite(cursoId)

  const [payload, setPayload] = useState<CursoCalificacionesPayload | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let mounted = true
    const load = async () => {
      setIsLoading(true)
      setError(null)
      try {
        const res = await fetch(
          `https://brusben-backend.onrender.com/api/calificaciones/por-curso/${cursoId}`
        )
        if (!res.ok) throw new Error("Error al cargar calificaciones")
        const data = await res.json()
        if (!mounted) return
        setPayload(data)
      } catch (e: any) {
        if (!mounted) return
        const msg = e?.message || "Error cargando"
        setError(msg)
        toast.error(msg)
      } finally {
        if (!mounted) return
        setIsLoading(false)
      }
    }
    if (puedeCargar) load()
    return () => { mounted = false }
  }, [cursoId])

  /* Stats */
  const stats = useMemo(() => {
    if (!payload) return null
    const keys = payload.evaluaciones.map((e) => e.key)
    const totalEsts = payload.estudiantes.length
    const promedios = payload.estudiantes
      .map((est) => promedioEstudiante(est.notas, keys))
      .filter((p) => p !== null) as number[]
    const promGlobal =
      promedios.length > 0
        ? promedios.reduce((a, b) => a + b, 0) / promedios.length
        : null
    return { totalEsts, promGlobal }
  }, [payload])

  /* ── Loading ── */
  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="text-center space-y-4">
          <div className="mx-auto h-10 w-10 rounded-full border-4 border-primary border-t-transparent animate-spin" />
          <p className="text-muted-foreground font-medium">Cargando calificaciones...</p>
        </div>
      </div>
    )
  }

  /* ── Error ── */
  if (error || !payload) {
    return (
      <Card className="border-rose-200">
        <CardHeader>
          <CardTitle className="text-rose-600">Error</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          {error || "Sin datos"}
        </CardContent>
      </Card>
    )
  }

  const keys = payload.evaluaciones.map((e) => e.key)

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* ── Encabezado ── */}
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div className="flex items-start gap-4">
          <div className="rounded-xl bg-primary/10 p-3 shrink-0">
            <BookOpen className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-black tracking-tight">
              {payload.titulo || `Curso ${payload.idCurso}`}
            </h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              Calificaciones por estudiante
            </p>
          </div>
        </div>

        <Link href="/admin/calificaciones">
          <Button variant="outline" className="gap-2 rounded-xl h-10">
            <ArrowLeft className="h-4 w-4" />
            Volver
          </Button>
        </Link>
      </div>

      {/* ── Stats cards ── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        {[
          {
            icon: Users,
            label: "Estudiantes",
            value: stats?.totalEsts ?? 0,
            color: "text-blue-600 bg-blue-50",
          },
          {
            icon: ClipboardCheck,
            label: "Evaluaciones",
            value: payload.evaluaciones.length,
            color: "text-violet-600 bg-violet-50",
          },
          {
            icon: TrendingUp,
            label: "Promedio Global",
            value:
              stats?.promGlobal != null
                ? `${stats.promGlobal.toFixed(2)} / 20`
                : "—",
            color:
              stats?.promGlobal == null
                ? "text-slate-500 bg-slate-50"
                : stats.promGlobal >= 14
                ? "text-emerald-600 bg-emerald-50"
                : stats.promGlobal >= 11
                ? "text-amber-600 bg-amber-50"
                : "text-rose-600 bg-rose-50",
          },
        ].map((s) => (
          <Card key={s.label} className="border border-border/50 shadow-sm">
            <CardContent className="py-4 px-5 flex items-center gap-3">
              <div className={cn("rounded-lg p-2 shrink-0", s.color)}>
                <s.icon className="h-4 w-4" />
              </div>
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                  {s.label}
                </p>
                <p className="text-lg font-black text-foreground leading-tight">
                  {s.value}
                </p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* ── Tabla principal ── */}
      {payload.estudiantes.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="py-16 text-center">
            <div className="mx-auto mb-4 h-16 w-16 rounded-full bg-muted flex items-center justify-center">
              <GraduationCap className="h-8 w-8 text-muted-foreground/40" />
            </div>
            <h3 className="font-semibold text-lg">Sin estudiantes inscritos</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Aún no hay estudiantes con pago confirmado en este curso.
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card className="overflow-hidden border border-border/50 shadow-sm">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 hover:bg-muted/40">
                  <TableHead className="pl-6 py-3 font-black text-xs uppercase tracking-wider min-w-[200px]">
                    Estudiante
                  </TableHead>
                  {payload.evaluaciones.map((ev) => (
                    <TableHead
                      key={ev.key}
                      className="text-center py-3 font-black text-xs uppercase tracking-wider min-w-[110px]"
                    >
                      <div className="flex flex-col items-center gap-0.5">
                        <span className="text-[9px] text-muted-foreground">
                          Ev #{ev.idEvaluacion}
                        </span>
                        <span className="text-[11px] leading-tight text-center max-w-[100px] line-clamp-2">
                          {ev.titulo || `Eval ${ev.idEvaluacion}`}
                        </span>
                      </div>
                    </TableHead>
                  ))}
                  <TableHead className="text-center py-3 font-black text-xs uppercase tracking-wider pr-6">
                    Promedio
                  </TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {payload.estudiantes.map((est) => {
                  const prom = promedioEstudiante(est.notas, keys)
                  return (
                    <TableRow
                      key={est.idUsuario}
                      className="hover:bg-muted/20 transition-colors"
                    >
                      {/* Estudiante */}
                      <TableCell className="pl-6 py-3">
                        <div className="flex items-center gap-3">
                          <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                            <span className="text-xs font-black text-primary">
                              {(est.nombres || "?")[0].toUpperCase()}
                            </span>
                          </div>
                          <div className="min-w-0">
                            <div className="font-bold text-sm truncate">
                              {est.nombres || `Estudiante ${est.idUsuario}`}
                            </div>
                            <div className="text-xs text-muted-foreground truncate">
                              {est.email || "Sin email"}
                            </div>
                          </div>
                        </div>
                      </TableCell>

                      {/* Notas de cada evaluación */}
                      {payload.evaluaciones.map((ev) => {
                        const nota = getNota(est.notas?.[ev.key])
                        return (
                          <TableCell key={ev.key} className="text-center py-3">
                            <Badge
                              className={cn(
                                "text-[11px] font-black px-2.5 py-0.5 min-w-[54px] justify-center",
                                notaBadgeClass(nota)
                              )}
                            >
                              {nota === null ? "—" : nota.toFixed(2)}
                            </Badge>
                          </TableCell>
                        )
                      })}

                      {/* Promedio */}
                      <TableCell className="text-center py-3 pr-6">
                        {prom === null ? (
                          <span className="text-xs text-muted-foreground">—</span>
                        ) : (
                          <span
                            className={cn(
                              "text-sm font-black px-2.5 py-1 rounded-lg",
                              prom >= 14
                                ? "text-emerald-700 bg-emerald-100"
                                : prom >= 11
                                ? "text-amber-700 bg-amber-100"
                                : "text-rose-700 bg-rose-100"
                            )}
                          >
                            {prom.toFixed(2)}
                          </span>
                        )}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
        </Card>
      )}
    </div>
  )
}
