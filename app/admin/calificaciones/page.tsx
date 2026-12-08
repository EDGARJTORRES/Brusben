"use client"

import React, { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { toast } from "sonner"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { useAuth } from "@/lib/auth-context"
import {
  BookOpen,
  ClipboardCheck,
  ArrowRight,
  GraduationCap,
} from "lucide-react"

type CursoRow = {
  idCurso: number
  titulo?: string
  totalEvaluaciones?: number
}

export default function AdminCalificacionesPage() {
  const { user } = useAuth()

  const [cursos, setCursos] = useState<CursoRow[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const adminUserId = user?.id ?? null

  useEffect(() => {
    let mounted = true

    const load = async () => {
      setIsLoading(true)
      setError(null)

      try {
        const res = await fetch(
          "https://brusben-backend.onrender.com/api/calificaciones/cursos"
        )

        if (!res.ok) {
          throw new Error("Error al cargar los cursos")
        }

        const data = await res.json()

        if (!mounted) return

        const mapped: CursoRow[] = Array.isArray(data)
          ? data.map((x: any) => ({
              idCurso: Number(x.idCurso),
              titulo: x.titulo,
              totalEvaluaciones: Number(x.totalEvaluaciones ?? 0),
            }))
          : []

        setCursos(mapped)
      } catch (e: any) {
        if (!mounted) return

        const msg = e?.message || "Error al cargar la información"

        setError(msg)
        toast.error(msg)
      } finally {
        if (!mounted) return
        setIsLoading(false)
      }
    }

    load()

    return () => {
      mounted = false
    }
  }, [adminUserId])

  // SOLO CURSOS CON EVALUACIONES
  const cursosSorted = useMemo(
    () =>
      [...cursos]
        .filter((c) => (c.totalEvaluaciones ?? 0) > 0)
        .sort((a, b) => a.idCurso - b.idCurso),
    [cursos]
  )

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-center">
          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
          <p className="text-muted-foreground">
            Cargando calificaciones...
          </p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <Card className="border-red-200">
        <CardHeader>
          <CardTitle className="text-red-600">
            Error al cargar datos
          </CardTitle>
        </CardHeader>
        <CardContent>{error}</CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {/* ENCABEZADO */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-black tracking-tight">
            Gestión de Calificaciones
          </h1>

          <p className="mt-1 text-muted-foreground">
            Consulta y administra las evaluaciones registradas por curso.
          </p>
        </div>
      </div>

      {/* ESTADO VACÍO */}
      {cursosSorted.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="py-16 text-center">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-muted">
              <BookOpen className="h-10 w-10 text-muted-foreground/50" />
            </div>

            <h3 className="mt-5 text-xl font-semibold">
              No hay cursos con evaluaciones
            </h3>

            <p className="mt-2 text-sm text-muted-foreground">
              Los cursos aparecerán aquí cuando tengan al menos una evaluación
              registrada.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {cursosSorted.map((curso) => (
            <Card
              key={curso.idCurso}
              className="
                group
                bg-card shadow-md dark:border border-0 rounded-2xl 
                transition-all
                duration-300
                hover:-translate-y-1
              "
            >
              <CardHeader>
                <div className="flex items-start gap-4">
                  <div className="rounded-xl bg-primary/10 p-3">
                    <BookOpen className="h-5 w-5 text-primary" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <CardTitle className="line-clamp-2 text-lg">
                      {curso.titulo || `Curso ${curso.idCurso}`}
                    </CardTitle>

                    <p className="mt-1 text-xs text-muted-foreground">
                      ID Curso: {curso.idCurso}
                    </p>
                  </div>
                </div>
              </CardHeader>

              <CardContent>
                <div className="flex items-center justify-between gap-3">
                  <Badge
                    variant="secondary"
                    className="flex items-center gap-2 px-3 py-1"
                  >
                    <ClipboardCheck className="h-3 w-3" />
                    {curso.totalEvaluaciones} evaluaciones
                  </Badge>

                  <Link
                    href={`/admin/calificaciones/${curso.idCurso}`}
                  >
                    <Button className="rounded-xl">
                      Ver
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}