"use client"

import { useEffect, useMemo, useState } from "react"
import { useAuth } from "@/lib/auth-context"
import { toast } from "sonner"
import Highcharts from "highcharts"
import HighchartsReact from "highcharts-react-official"

import {
  BookOpen,
  Award,
  TrendingUp,
  PlayCircle,
  GraduationCap,
  Trophy,
  Target,
  CalendarDays,
  Sparkles,
  Clock3,
  ArrowRight,
} from "lucide-react"

import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { useRouter } from "next/navigation"
function getGreeting() {
  const h = new Date().getHours()
  if (h < 12) return "Buenos días"
  if (h < 18) return "Buenas tardes"
  return "Buenas noches"
}

export default function DashboardAlumno() {
  const { user } = useAuth()
  const router = useRouter()

  const [courses, setCourses] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (user?.id) {
      cargarCursos()
    }
  }, [user])

  const cargarCursos = async () => {
    try {
      const res = await fetch(
        `https://brusben-backend.onrender.com/api/pagos/usuario/${user?.id}`
      )

      if (res.ok) {
        setCourses(await res.json())
      }
    } catch {
      toast.error("Error cargando dashboard")
    } finally {
      setLoading(false)
    }
  }

  const stats = useMemo(() => {
    const total = courses.length

    const completados = courses.filter(
      (c) => c.status === "Completado"
    ).length

    const progreso = courses.filter(
      (c) => c.status !== "Completado"
    ).length

    const promedio =
      total > 0
        ? Math.round(
            courses.reduce(
              (acc, item) => acc + (item.progreso || 0),
              0
            ) / total
          )
        : 0

    const ultimoCurso =
      [...courses].sort(
        (a, b) =>
          (b.progreso || 0) - (a.progreso || 0)
      )[0]

    return {
      total,
      completados,
      progreso,
      promedio,
      ultimoCurso,
    }
  }, [courses])
  const estadoCursos = [
    {
      name: "Completados",
      y: stats.completados,
      color: "#10b981",
    },
    {
      name: "En Progreso",
      y: stats.progreso,
      color: "#f59e0b",
    },
  ]

  const progresoCursos = courses.map((curso) => ({
    name: curso.titulo,
    y: curso.progreso || 0,
  }))

  const estadoCursosOptions: Highcharts.Options = {
    chart: {
      type: "pie",
      backgroundColor: "transparent",
    },
    title: {
      text: "Estado de Cursos",
    },
    credits: {
      enabled: false,
    },
    tooltip: {
      pointFormat: "<b>{point.y}</b>",
    },
    plotOptions: {
      pie: {
        innerSize: "65%",
        allowPointSelect: true,
        cursor: "pointer",
        dataLabels: {
          enabled: true,
          format: "{point.name}: {point.y}",
        },
      },
    },
    series: [
      {
        type: "pie",
        name: "Cursos",
        data: estadoCursos,
      },
    ],
  }

  const progresoCursosOptions: Highcharts.Options = {
    chart: {
      type: "bar",
      backgroundColor: "transparent",
    },
    title: {
      text: "Progreso por Curso",
    },
    credits: {
      enabled: false,
    },
    xAxis: {
      categories: progresoCursos.map((c) => c.name),
    },
    yAxis: {
      min: 0,
      max: 100,
      title: {
        text: "Porcentaje",
      },
    },
    tooltip: {
      valueSuffix: "%",
    },
    series: [
      {
        type: "bar",
        name: "Avance",
        data: progresoCursos.map((c) => c.y),
        color: "#6366f1",
      },
    ],
  }


  return (
    <div className="space-y-8">

      {/* HERO */}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h4 className="text-2xl font-black text-foreground flex items-center gap-2 flex-wrap">
            <Sparkles className="h-6 w-6 text-primary flex-shrink-0" />
            {getGreeting()}, {user?.nombre ?? "Estudiante"} 👋
          </h4>
          <p className="text-muted-foreground text-sm mt-1">
             Continúa donde lo dejaste y alcanza tus metas en <span className="text-foreground font-bold">Brusben E.I.R.L </span>.
          </p>
        </div>

        <div className="flex items-center gap-3 bg-card border border-border rounded-2xl px-5 py-3 shadow-sm self-start sm:self-auto">
          <CalendarDays className="h-5 w-5 text-primary" />
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Hoy</p>
            <p className="text-sm font-bold text-foreground">
              {new Date().toLocaleDateString("es-PE", {
                weekday: "long",
                day: "numeric",
                month: "long",
              })}
            </p>
          </div>
        </div>
      </div>

      {/* KPIs */}

      <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-6">

        <Card className="bg-card shadow-md dark:border border-0 rounded-2xl overflow-hidden">
          <CardContent className="px-4 py-1">
            <div className="grid grid-cols-[auto_1fr] gap-4 items-center">
              <BookOpen className="h-10 w-10 text-blue-500" />
              <div>
                <div className="text-3xl font-black">{stats.total}</div>
                <div className="text-muted-foreground">Cursos Inscritos</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card shadow-md dark:border border-0 rounded-2xl overflow-hidden">
          <CardContent className="px-4 py-1">
            <div className="grid grid-cols-[auto_1fr] gap-4 items-center">
              <Award className="h-10 w-10 text-emerald-500" />
              <div>
                <div className="text-3xl font-black">{stats.completados}</div>
                <div className="text-muted-foreground">Cursos Finalizados</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card shadow-md dark:border border-0 rounded-2xl overflow-hidden">
          <CardContent className="px-4 py-1">
            <div className="grid grid-cols-[auto_1fr] gap-4 items-center">
              <PlayCircle className="h-10 w-10 text-orange-500" />
              <div>
                <div className="text-3xl font-black">{stats.progreso}</div>
                <div className="text-muted-foreground">En Progreso</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card shadow-md dark:border border-0 rounded-2xl overflow-hidden">
          <CardContent className="px-4 py-1">
            <div className="grid grid-cols-[auto_1fr] gap-4 items-center">
              <TrendingUp className="h-10 w-10 text-purple-500" />
              <div>
                <div className="text-3xl font-black">{stats.promedio}%</div>
                <div className="text-muted-foreground">Avance General</div>
              </div>
            </div>
          </CardContent>
        </Card>

      </div>

      {/* CURSO ACTIVO */}

      {stats.ultimoCurso && (
        <Card className="bg-card shadow-md dark:border border-0 rounded-2xl overflow-hidden">

          <CardContent className="p-0">

            <div className="grid lg:grid-cols-2">

              <div className="p-8">

                <Badge className="mb-4">
                  Curso destacado
                </Badge>

                <h2 className="text-3xl font-black">
                  {stats.ultimoCurso.titulo}
                </h2>

                <p className="text-muted-foreground mt-3">
                  Continúa donde te quedaste.
                </p>

                <div className="mt-6">
                  <Progress
                    value={stats.ultimoCurso.progreso}
                  />

                  <div className="mt-2 font-bold">
                    {stats.ultimoCurso.progreso}% completado
                  </div>
                </div>

                <Button
                  className="mt-6"
                  onClick={() =>
                    router.push(
                      `/mis-clases/clase/${stats.ultimoCurso.idCurso}`
                    )
                  }
                >
                  Continuar Curso
                </Button>
              </div>

              <div className="bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 flex items-center justify-center min-h-[280px] rounded-2xl mx-6">
                <GraduationCap className="h-40 w-40 text-white/20" />
              </div>

            </div>

          </CardContent>
        </Card>
      )}

      {/* CURSOS */}

      <div className="grid lg:grid-cols-2 gap-6">

        <Card className="rounded-2xl shadow-md">
          <CardContent className="p-6">
            <HighchartsReact
              highcharts={Highcharts}
              options={estadoCursosOptions}
            />
          </CardContent>
        </Card>

        <Card className="rounded-2xl shadow-md">
          <CardContent className="p-6">
            <HighchartsReact
              highcharts={Highcharts}
              options={progresoCursosOptions}
            />
          </CardContent>
        </Card>

      </div>

    </div>
  )
}