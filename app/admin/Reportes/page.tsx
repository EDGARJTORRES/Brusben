"use client"

import React, { useState, useEffect, useMemo } from "react"
import {
  BarChart4,
  DollarSign,
  Users,
  BookOpen,
  TrendingUp,
  TrendingDown,
  GraduationCap,
  Download,
  RefreshCw,
  CreditCard,
  CheckCircle2,
  Clock,
  XCircle,
  LayoutDashboard,
  CalendarDays,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
  Wallet,
  Activity,
  Target,
  ChevronLeft,
  ChevronRight,
} from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Progress } from "@/components/ui/progress"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import Highcharts from "highcharts"
import HighchartsReact from "highcharts-react-official"

// ─── Types ────────────────────────────────────────────────────────────────────

interface Payment {
  idPago: number
  student: string
  course: string
  amount: string
  date: string
  status: string
  method: string
}

interface Egreso {
  idEgreso: number
  docente: string
  curso: string
  monto: number
  concepto: string
  metodoPago: string
  fechaEgreso: string
  estado: string
}

interface CursoMatricula {
  idCurso: number
  titulo: string
  precioCurso: number
  totalEstudiantes: number
  categoria: string
  categoriaColor: string
  docente: string
}

interface UserRaw {
  idUsuario: number
  nombreRol: string
  activo: boolean
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function parseMonto(v: string | number): number {
  if (typeof v === "number") return v
  const n = parseFloat(String(v).replace(/[^\d.-]/g, ""))
  return isNaN(n) ? 0 : n
}

function fmt(n: number) {
  return `S/ ${n.toLocaleString("es-PE", { minimumFractionDigits: 2 })}`
}

function fmtDate(d: string) {
  try {
    return new Date(d).toLocaleDateString("es-PE", { day: "2-digit", month: "short", year: "numeric" })
  } catch { return d }
}

function monthKey(d: string) {
  try {
    const dt = new Date(d)
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}`
  } catch { return "" }
}

function monthLabel(key: string) {
  const [y, m] = key.split("-")
  return new Date(Number(y), Number(m) - 1).toLocaleDateString("es-PE", { month: "short", year: "2-digit" })
}

function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-xl bg-muted", className)} />
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function ReportesPage() {
  const [payments, setPayments] = useState<Payment[]>([])
  const [egresos, setEgresos] = useState<Egreso[]>([])
  const [matriculas, setMatriculas] = useState<CursoMatricula[]>([])
  const [users, setUsers] = useState<UserRaw[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)
  const [periodoFiltro, setPeriodoFiltro] = useState("todos")
  const [pagosPage, setPagosPage] = useState(1)
  const PAGOS_PER_PAGE = 10

  const fetchAll = async () => {
    setIsLoading(true)
    try {
      const [pRes, eRes, mRes, uRes] = await Promise.all([
        fetch("https://brusben-backend.onrender.com/api/pagos"),
        fetch("https://brusben-backend.onrender.com/api/egresos-docentes"),
        fetch("https://brusben-backend.onrender.com/api/matriculas/por-curso"),
        fetch("https://brusben-backend.onrender.com/api/usuarios"),
      ])
      if (pRes.ok) setPayments(await pRes.json())
      if (eRes.ok) setEgresos(await eRes.json())
      if (mRes.ok) setMatriculas(await mRes.json())
      if (uRes.ok) setUsers(await uRes.json())
      setLastUpdated(new Date())
    } catch {
      toast.error("Error al conectar con el servidor")
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => { fetchAll() }, [])

  // ── Filtro por período ──────────────────────────────────────────────────────

  const filteredPayments = useMemo(() => {
    if (periodoFiltro === "todos") return payments
    const now = new Date()
    const cutoff = new Date()
    if (periodoFiltro === "7d") cutoff.setDate(now.getDate() - 7)
    else if (periodoFiltro === "30d") cutoff.setDate(now.getDate() - 30)
    else if (periodoFiltro === "90d") cutoff.setDate(now.getDate() - 90)
    else if (periodoFiltro === "año") cutoff.setFullYear(now.getFullYear() - 1)
    setPagosPage(1)
    return payments.filter(p => { try { return new Date(p.date) >= cutoff } catch { return false } })
  }, [payments, periodoFiltro])

  const filteredEgresos = useMemo(() => {
    if (periodoFiltro === "todos") return egresos
    const now = new Date()
    const cutoff = new Date()
    if (periodoFiltro === "7d") cutoff.setDate(now.getDate() - 7)
    else if (periodoFiltro === "30d") cutoff.setDate(now.getDate() - 30)
    else if (periodoFiltro === "90d") cutoff.setDate(now.getDate() - 90)
    else if (periodoFiltro === "año") cutoff.setFullYear(now.getFullYear() - 1)
    return egresos.filter(e => { try { return new Date(e.fechaEgreso) >= cutoff } catch { return false } })
  }, [egresos, periodoFiltro])

  // ── KPIs ────────────────────────────────────────────────────────────────────

  const pagados = useMemo(() => filteredPayments.filter(p => p.status === "PAGADO"), [filteredPayments])
  const pendientes = useMemo(() => filteredPayments.filter(p => p.status === "PENDIENTE"), [filteredPayments])
  const anulados = useMemo(() => filteredPayments.filter(p => p.status === "ANULADO"), [filteredPayments])

  const totalIngresos = useMemo(() => pagados.reduce((a, p) => a + parseMonto(p.amount), 0), [pagados])
  const totalEgresos = useMemo(() => filteredEgresos.reduce((a, e) => a + Number(e.monto), 0), [filteredEgresos])
  const balanceNeto = totalIngresos - totalEgresos

  const totalMatriculas = useMemo(() => matriculas.reduce((a, m) => a + m.totalEstudiantes, 0), [matriculas])
  const estudiantesActivos = useMemo(() => users.filter(u => u.nombreRol?.toLowerCase() === "estudiante" && u.activo).length, [users])
  const cursosActivos = useMemo(() => matriculas.filter(m => m.totalEstudiantes > 0).length, [matriculas])
  const tasaConversion = payments.length > 0 ? ((pagados.length / payments.length) * 100).toFixed(1) : "0"

  // ── Ingresos por mes ────────────────────────────────────────────────────────

  const ingresosPorMes = useMemo(() => {
    const map: Record<string, number> = {}
    pagados.forEach(p => {
      const k = monthKey(p.date)
      if (k) map[k] = (map[k] ?? 0) + parseMonto(p.amount)
    })
    return Object.keys(map).sort().slice(-8).map(k => ({ key: k, label: monthLabel(k), value: map[k] }))
  }, [pagados])

  const egresosPorMes = useMemo(() => {
    const map: Record<string, number> = {}
    filteredEgresos.forEach(e => {
      const k = monthKey(e.fechaEgreso)
      if (k) map[k] = (map[k] ?? 0) + Number(e.monto)
    })
    return map
  }, [filteredEgresos])

  const topCursos = useMemo(() => {
    const map: Record<string, { count: number; monto: number }> = {}
    pagados.forEach(p => {
      if (!map[p.course]) map[p.course] = { count: 0, monto: 0 }
      map[p.course].count += 1
      map[p.course].monto += parseMonto(p.amount)
    })
    return Object.entries(map)
      .map(([name, v]) => ({ name, ...v }))
      .sort((a, b) => b.monto - a.monto)
      .slice(0, 6)
  }, [pagados])

  const metodosPago = useMemo(() => {
    const map: Record<string, number> = {}
    pagados.forEach(p => {
      const m = p.method || "OTRO"
      map[m] = (map[m] ?? 0) + 1
    })
    return Object.entries(map)
      .map(([name, count]) => ({ name, count, pct: pagados.length > 0 ? (count / pagados.length) * 100 : 0 }))
      .sort((a, b) => b.count - a.count)
  }, [pagados])

  const balancePorCurso = useMemo(() => {
    return matriculas.map(m => {
      const ingresos = pagados.filter(p => p.course === m.titulo).reduce((a, p) => a + parseMonto(p.amount), 0)
      const egresosC = egresos.filter(e => e.curso === m.titulo).reduce((a, e) => a + Number(e.monto), 0)
      return { ...m, ingresos, egresos: egresosC, balance: ingresos - egresosC }
    }).filter(m => m.ingresos > 0 || m.egresos > 0).sort((a, b) => b.balance - a.balance)
  }, [matriculas, pagados, egresos])

  // ── Charts ──────────────────────────────────────────────────────────────────

  const chartIngresosEgresos = useMemo(() => {
    const allKeys = Array.from(new Set([
      ...ingresosPorMes.map(m => m.key),
      ...Object.keys(egresosPorMes)
    ])).sort().slice(-8)
    return {
      chart: { type: "column", backgroundColor: "transparent", height: 290, margin: [20, 10, 40, 58] },
      title: { text: "" },
      credits: { enabled: false },
      xAxis: {
        categories: allKeys.map(monthLabel),
        labels: { style: { fontSize: "11px", color: "#94a3b8", fontWeight: "600" } },
        lineColor: "transparent", tickColor: "transparent",
      },
      yAxis: {
        title: { text: "" },
        labels: {
          style: { fontSize: "11px", color: "#94a3b8" },
          formatter: function (this: any) { return `S/${(this.value / 1000).toFixed(0)}k` },
        },
        gridLineColor: "#f1f5f9", gridLineDashStyle: "Dash",
      },
      legend: {
        enabled: true,
        align: "right", verticalAlign: "top",
        itemStyle: { fontSize: "11px", fontWeight: "700", color: "#64748b" },
        symbolRadius: 4,
      },
      tooltip: {
        shared: true, useHTML: true,
        formatter: function (this: any): string {
          let s = `<div style="font-family:inherit;padding:6px 4px;min-width:140px"><div style="font-weight:900;margin-bottom:6px;color:#1e293b">${this.x}</div>`
          this.points?.forEach((pt: any) => {
            s += `<div style="display:flex;justify-content:space-between;gap:16px;margin-bottom:2px"><span style="color:${pt.color};font-weight:700">● ${pt.series.name}</span><b>${fmt(pt.y)}</b></div>`
          })
          return s + "</div>"
        },
        backgroundColor: "#fff", borderColor: "#e2e8f0", borderRadius: 14, shadow: true,
      },
      plotOptions: {
        column: { borderRadius: 6, groupPadding: 0.12, pointPadding: 0.05 },
      },
      series: [
        { type: "column", name: "Ingresos", data: allKeys.map(k => ingresosPorMes.find(m => m.key === k)?.value ?? 0), color: "#10b981" },
        { type: "column", name: "Egresos", data: allKeys.map(k => egresosPorMes[k] ?? 0), color: "#f43f5e" },
      ],
    }
  }, [ingresosPorMes, egresosPorMes])

  const chartTopCursos = useMemo(() => {
    const sorted = [...topCursos].reverse()
    return {
      chart: { type: "bar", backgroundColor: "transparent", height: 270, margin: [10, 80, 10, 10] },
      title: { text: "" },
      credits: { enabled: false },
      xAxis: {
        categories: sorted.map(c => c.name.length > 26 ? c.name.slice(0, 26) + "…" : c.name),
        labels: { style: { fontSize: "10px", color: "#64748b", fontWeight: "700" } },
        lineColor: "transparent", tickColor: "transparent",
      },
      yAxis: {
        title: { text: "" },
        labels: { style: { fontSize: "10px", color: "#94a3b8" }, formatter: function (this: any) { return `S/${(this.value / 1000).toFixed(0)}k` } },
        gridLineColor: "#f1f5f9",
      },
      legend: { enabled: false },
      tooltip: {
        useHTML: true,
        formatter: function (this: any): string {
          const c = sorted[this.point.index]
          return `<div style="font-family:inherit;padding:6px 4px"><b style="color:#1e293b">${c.name}</b><br/><span style="color:#64748b">${c.count} matrículas</span><br/><b style="color:#10b981">${fmt(c.monto)}</b></div>`
        },
        backgroundColor: "#fff", borderColor: "#e2e8f0", borderRadius: 14, shadow: true,
      },
      plotOptions: {
        bar: {
          borderRadius: 6,
          dataLabels: {
            enabled: true,
            formatter: function (this: any) { return fmt(this.y) },
            style: { fontSize: "9px", fontWeight: "700", color: "#64748b", textOutline: "none" },
          },
          colorByPoint: true,
          colors: ["#6366f1", "#8b5cf6", "#a78bfa", "#c4b5fd", "#ddd6fe", "#ede9fe"],
        },
      },
      series: [{ type: "bar", name: "Ingresos", data: sorted.map(c => c.monto) }],
    }
  }, [topCursos])

  const chartDistribucion = useMemo(() => ({
    chart: { type: "pie", backgroundColor: "transparent", height: 230 },
    title: { text: "" },
    credits: { enabled: false },
    tooltip: {
      pointFormat: "<b>{point.name}</b>: {point.y} ({point.percentage:.1f}%)",
      backgroundColor: "#fff", borderColor: "#e2e8f0", borderRadius: 14, shadow: true,
    },
    plotOptions: {
      pie: {
        allowPointSelect: true,
        innerSize: "60%",
        dataLabels: { enabled: false },
        showInLegend: true,
        colors: ["#10b981", "#f59e0b", "#ef4444"],
        borderWidth: 0,
      },
    },
    legend: {
      layout: "vertical", align: "right", verticalAlign: "middle",
      itemStyle: { fontSize: "11px", fontWeight: "700", color: "#64748b" },
      symbolRadius: 4,
    },
    series: [{
      name: "Pagos", type: "pie",
      data: [
        { name: "Pagados", y: pagados.length },
        { name: "Pendientes", y: pendientes.length },
        { name: "Anulados", y: anulados.length },
      ],
    }],
  }), [pagados, pendientes, anulados])

  // ── Export PDF ──────────────────────────────────────────────────────────────

  const handleExportPDF = async () => {
    try {
      // @ts-ignore
      const jspdfModule = await import("jspdf/dist/jspdf.umd.min.js")
      const jsPDF = jspdfModule.jsPDF
      // @ts-ignore
      const autoTableModule = await import("jspdf-autotable")
      const autoTable = autoTableModule.default

      const doc = new jsPDF("landscape")
      const pageWidth = doc.internal.pageSize.getWidth()

      doc.setFillColor(220, 38, 38)
      doc.rect(0, 0, pageWidth, 18, "F")
      doc.setTextColor(255, 255, 255)
      doc.setFont("helvetica", "bold")
      doc.setFontSize(13)
      doc.text("REPORTE GENERAL — BRUSBEN E.I.R.L", 14, 12)
      doc.setFontSize(8)
      doc.setFont("helvetica", "normal")
      doc.text(`Generado: ${new Date().toLocaleDateString("es-PE", { day: "2-digit", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" })}`, pageWidth - 14, 12, { align: "right" })

      let y = 28
      doc.setTextColor(30)
      doc.setFont("helvetica", "bold")
      doc.setFontSize(10)
      doc.text("RESUMEN FINANCIERO", 14, y)
      y += 8

      const kpis = [
        ["Total Ingresos", fmt(totalIngresos)],
        ["Total Egresos", fmt(totalEgresos)],
        ["Balance Neto", fmt(balanceNeto)],
        ["Matrículas", String(totalMatriculas)],
        ["Estudiantes Activos", String(estudiantesActivos)],
        ["Tasa Conversión", `${tasaConversion}%`],
      ]
      kpis.forEach(([label, value], i) => {
        const x = 14 + (i % 3) * 90
        if (i % 3 === 0 && i > 0) y += 14
        doc.setFont("helvetica", "normal")
        doc.setFontSize(8)
        doc.setTextColor(100)
        doc.text(label, x, y)
        doc.setFont("helvetica", "bold")
        doc.setFontSize(10)
        doc.setTextColor(20)
        doc.text(value, x, y + 6)
      })
      y += 20

      doc.setFont("helvetica", "bold")
      doc.setFontSize(10)
      doc.setTextColor(30)
      doc.text("DETALLE DE PAGOS", 14, y)
      y += 4

      autoTable(doc, {
        startY: y,
        head: [["ID", "ESTUDIANTE", "CURSO", "MONTO", "ESTADO", "MÉTODO", "FECHA"]],
        body: filteredPayments.slice(0, 100).map(p => [
          `#${p.idPago}`, p.student || "-", p.course || "-", p.amount || "-", p.status || "-", p.method || "-", fmtDate(p.date),
        ]),
        theme: "plain",
        headStyles: { fillColor: [30, 41, 59], textColor: 255, fontStyle: "bold", fontSize: 8 },
        bodyStyles: { textColor: [50, 50, 50], fontSize: 8 },
        alternateRowStyles: { fillColor: [248, 250, 252] },
        styles: { cellPadding: 4, lineWidth: 0.1, lineColor: [226, 232, 240] },
        columnStyles: { 3: { halign: "right", fontStyle: "bold" } },
        didDrawPage: (data: any) => {
          const ph = doc.internal.pageSize.getHeight()
          doc.setFontSize(7)
          doc.setTextColor(148, 163, 184)
          doc.text(`Página ${doc.internal.getNumberOfPages()}`, data.settings.margin.left, ph - 8)
          doc.text("Brusben E.I.R.L — Documento Oficial", pageWidth - data.settings.margin.left, ph - 8, { align: "right" })
        },
      })

      doc.save(`Reporte_Brusben_${new Date().toISOString().split("T")[0]}.pdf`)
      toast.success("Reporte PDF exportado")
    } catch (err) {
      console.error(err)
      toast.error("Error al generar el PDF")
    }
  }

  // ── Render ──────────────────────────────────────────────────────────────────

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">

      {/* ── HEADER ── */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6 shadow-xl">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_rgba(99,102,241,0.15),transparent_60%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,_rgba(16,185,129,0.1),transparent_60%)]" />
        <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <div className="h-12 w-12 rounded-2xl bg-white/10 backdrop-blur flex items-center justify-center ring-1 ring-white/20 flex-shrink-0">
              <BarChart4 className="h-6 w-6 text-white" />
            </div>
            <div>
              <h4 className="text-2xl font-black tracking-tight text-white">Módulo de Reportes                   
                  {lastUpdated && (
                    <span className="ml-2 text-slate-500 text-xs">
                      Actualizado {lastUpdated.toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit" })}
                    </span>
                  )}
              </h4>
              <p className="text-slate-400 text-sm font-medium mt-0.5">
                Análisis financiero y académico en tiempo real
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <Select value={periodoFiltro} onValueChange={setPeriodoFiltro}>
              <SelectTrigger className="h-10 w-50 rounded-xl bg-white/10 border-white/20 text-white font-bold text-sm hover:bg-white/15 transition-colors">
                <CalendarDays className="h-4 w-4 mr-2 text-slate-400" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="rounded-xl">
                <SelectItem value="todos">Todo el tiempo</SelectItem>
                <SelectItem value="7d">Últimos 7 días</SelectItem>
                <SelectItem value="30d">Últimos 30 días</SelectItem>
                <SelectItem value="90d">Últimos 90 días</SelectItem>
                <SelectItem value="año">Último año</SelectItem>
              </SelectContent>
            </Select>
            <Button
              variant="ghost"
              size="sm"
              className="h-10 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/20 font-bold gap-2 transition-all"
              onClick={fetchAll}
              disabled={isLoading}
            >
              <RefreshCw className={cn("h-4 w-4", isLoading && "animate-spin")} />
              Actualizar
            </Button>
            <Button
              size="sm"
              className="h-10 rounded-xl bg-primary hover:bg-primary/90 text-white font-bold gap-2 shadow-lg shadow-primary/30 transition-all"
              onClick={handleExportPDF}
              disabled={isLoading}
            >
              <Download className="h-4 w-4" />
              Exportar PDF
            </Button>
          </div>
        </div>
      </div>

      {/* ── KPI CARDS PRINCIPALES ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="Ingresos Totales"
          value={isLoading ? null : fmt(totalIngresos)}
          icon={TrendingUp}
          gradient="bg-white"
          iconBg="bg-emerald-500/15 text-emerald-600"
          trend={totalIngresos > 0 ? "up" : "neutral"}
          sub={`${pagados.length} pagos confirmados`}
          accent="text-emerald-600"
        />
        <KpiCard
          title="Egresos Totales"
          value={isLoading ? null : fmt(totalEgresos)}
          icon={TrendingDown}
          gradient="bg-white"
          iconBg="bg-rose-500/15 text-rose-600"
          trend="down"
          sub={`${filteredEgresos.length} pagos a docentes`}
          accent="text-rose-600"
        />
        <KpiCard
          title="Balance Neto"
          value={isLoading ? null : fmt(balanceNeto)}
          icon={Wallet}
          gradient="bg-white"
          iconBg={balanceNeto >= 0 ? "bg-emerald-500/15 text-emerald-600" : "bg-rose-500/15 text-rose-600"}
          trend={balanceNeto >= 0 ? "up" : "down"}
          sub="Ingresos − Egresos"
          accent={balanceNeto >= 0 ? "text-emerald-600" : "text-rose-600"}
        />
        <KpiCard
          title="Tasa de Conversión"
          value={isLoading ? null : `${tasaConversion}%`}
          icon={Target}
          gradient="bg-white"
          iconBg="bg-violet-500/15 text-violet-600"
          trend="neutral"
          sub={`${pagados.length} de ${filteredPayments.length} pagos`}
          accent="text-violet-600"
        />
      </div>

      {/* ── STATS SECUNDARIAS ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Matrículas Totales" value={isLoading ? null : totalMatriculas} icon={GraduationCap} color="blue" />
        <StatCard title="Estudiantes Activos" value={isLoading ? null : estudiantesActivos} icon={Users} color="sky" />
        <StatCard title="Cursos con Alumnos" value={isLoading ? null : cursosActivos} icon={BookOpen} color="indigo" />
        <StatCard title="Pagos Pendientes" value={isLoading ? null : pendientes.length} icon={Clock} color="amber" />
      </div>

      {/* ── TABS ── */}
      <Tabs defaultValue="financiero" className="space-y-6">
        <TabsList className="bg-card border border-border p-1.5 rounded-2xl h-auto w-full justify-start gap-1 overflow-x-auto shadow-sm">
          {[
            { value: "financiero", icon: DollarSign, label: "Financiero" },
            { value: "academico", icon: GraduationCap, label: "Académico" },
            { value: "pagos", icon: CreditCard, label: "Pagos Detalle" },
            { value: "balance", icon: LayoutDashboard, label: "Balance por Curso" },
          ].map(tab => (
            <TabsTrigger
              key={tab.value}
              value={tab.value}
              className="rounded-xl px-5 h-10 data-[state=active]:bg-primary data-[state=active]:text-white data-[state=active]:shadow-md font-bold gap-2 text-muted-foreground transition-all"
            >
              <tab.icon className="h-4 w-4" />
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>

        {/* ── TAB FINANCIERO ── */}
        <TabsContent value="financiero" className="space-y-5">
          <div className="grid gap-5 lg:grid-cols-7">

            {/* Gráfico ingresos vs egresos */}
            <Card className="lg:col-span-4 border-0 shadow-md rounded-2xl overflow-hidden bg-card">
              <CardHeader className="px-6 pb-4 border-b border-border/50">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
                      <Activity className="h-5 w-5" />
                    </div>
                    <div>
                      <CardTitle className="text-base font-bold">Ingresos vs Egresos</CardTitle>
                      <CardDescription className="text-xs">Comparativa mensual de flujo de caja</CardDescription>
                    </div>
                  </div>
                  <Badge className="bg-emerald-500/10 text-emerald-600 border-0 text-[10px] font-black rounded-full px-3">MENSUAL</Badge>
                </div>
              </CardHeader>
              <CardContent className="px-4 pt-4 pb-3">
                {isLoading
                  ? <Skeleton className="h-[290px]" />
                  : ingresosPorMes.length === 0
                    ? <EmptyChart label="Sin datos de ingresos aún" />
                    : <HighchartsReact highcharts={Highcharts} options={chartIngresosEgresos} />
                }
              </CardContent>
            </Card>

            {/* Distribución de pagos */}
            <Card className="lg:col-span-3 border-0 shadow-md rounded-2xl overflow-hidden bg-card">
              <CardHeader className="px-6 pb-4 border-b border-border/50">
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-xl bg-violet-500/10 text-violet-600 flex items-center justify-center">
                    <BarChart4 className="h-5 w-5" />
                  </div>
                  <div>
                    <CardTitle className="text-base font-bold">Distribución de Pagos</CardTitle>
                    <CardDescription className="text-xs">Estado de todos los pagos registrados</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="px-4 pt-4 pb-3">
                {isLoading
                  ? <Skeleton className="h-[230px]" />
                  : filteredPayments.length === 0
                    ? <EmptyChart label="Sin pagos registrados" />
                    : (
                      <>
                        <HighchartsReact highcharts={Highcharts} options={chartDistribucion} />
                        <div className="grid grid-cols-3 gap-2 mt-3">
                          {[
                            { label: "Pagados", count: pagados.length, dot: "bg-emerald-500", bg: "bg-emerald-500/8" },
                            { label: "Pendientes", count: pendientes.length, dot: "bg-amber-500", bg: "bg-amber-500/8" },
                            { label: "Anulados", count: anulados.length, dot: "bg-red-500", bg: "bg-red-500/8" },
                          ].map(s => (
                            <div key={s.label} className={cn("flex flex-col items-center gap-1 p-3 rounded-xl", s.bg)}>
                              <span className={cn("h-2 w-2 rounded-full", s.dot)} />
                              <span className="text-sm font-black text-foreground">{s.count}</span>
                              <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-wide">{s.label}</span>
                            </div>
                          ))}
                        </div>
                      </>
                    )
                }
              </CardContent>
            </Card>
          </div>

          {/* Métodos de pago */}
          <Card className="border-0 shadow-md rounded-2xl overflow-hidden bg-card">
            <CardHeader className="px-6 pb-4 border-b border-border/50">
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-xl bg-blue-500/10 text-blue-600 flex items-center justify-center">
                  <CreditCard className="h-5 w-5" />
                </div>
                <div>
                  <CardTitle className="text-base font-bold">Métodos de Pago</CardTitle>
                  <CardDescription className="text-xs">Distribución por método en pagos confirmados</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-6">
              {isLoading ? (
                <div className="space-y-4">{[1, 2, 3].map(i => <Skeleton key={i} className="h-10" />)}</div>
              ) : metodosPago.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">Sin datos de métodos de pago</p>
              ) : (
                <div className="grid sm:grid-cols-1 gap-x-10 gap-y-5">
                  {metodosPago.map((m) => (
                    <div key={m.name} className="space-y-2">
                      <div className="flex justify-between items-center text-sm">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-foreground">{m.name}</span>
                          <Badge className="bg-muted text-muted-foreground border-0 text-[10px] font-bold rounded-full px-2">{m.count}</Badge>
                        </div>
                        <span className="font-black text-primary text-xs">{m.pct.toFixed(1)}%</span>
                      </div>
                      <div className="h-2 rounded-full bg-muted overflow-hidden">
                        <div
                          className="h-full rounded-full bg-primary transition-all duration-700"
                          style={{ width: `${m.pct}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── TAB ACADÉMICO ── */}
        <TabsContent value="academico" className="space-y-5">
          <div className="grid gap-5 lg:grid-cols-7">

            <Card className="lg:col-span-4 border-0 shadow-md rounded-2xl overflow-hidden bg-card">
              <CardHeader className="px-6 pb-4 border-b border-border/50">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-xl bg-indigo-500/10 text-indigo-600 flex items-center justify-center">
                      <TrendingUp className="h-5 w-5" />
                    </div>
                    <div>
                      <CardTitle className="text-base font-bold">Top Cursos por Ingresos</CardTitle>
                      <CardDescription className="text-xs">Cursos con mayor recaudación confirmada</CardDescription>
                    </div>
                  </div>
                  <Badge className="bg-indigo-500/10 text-indigo-600 border-0 text-[10px] font-black rounded-full px-3">TOP 6</Badge>
                </div>
              </CardHeader>
              <CardContent className="px-4 pt-4 pb-3">
                {isLoading
                  ? <Skeleton className="h-[270px]" />
                  : topCursos.length === 0
                    ? <EmptyChart label="Sin datos de cursos aún" />
                    : <HighchartsReact highcharts={Highcharts} options={chartTopCursos} />
                }
              </CardContent>
            </Card>

            <Card className="lg:col-span-3 border-0 shadow-md rounded-2xl overflow-hidden bg-card">
              <CardHeader className="px-6 pb-4 border-b border-border/50">
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-xl bg-sky-500/10 text-sky-600 flex items-center justify-center">
                    <GraduationCap className="h-5 w-5" />
                  </div>
                  <div>
                    <CardTitle className="text-base font-bold">Matrículas por Curso</CardTitle>
                    <CardDescription className="text-xs">Estudiantes inscritos actualmente</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                {isLoading ? (
                  <div className="p-4 space-y-2">{[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-12" />)}</div>
                ) : matriculas.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-10">Sin matrículas registradas</p>
                ) : (
                  <div className="divide-y divide-border/50 max-h-[330px] overflow-y-auto">
                    {[...matriculas].sort((a, b) => b.totalEstudiantes - a.totalEstudiantes).slice(0, 10).map((m, i) => (
                      <div key={m.idCurso} className="flex items-center gap-3 px-5 py-3 hover:bg-muted/30 transition-colors group">
                        <span className="text-[11px] font-black text-muted-foreground/50 w-5 flex-shrink-0">#{i + 1}</span>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-bold truncate group-hover:text-primary transition-colors">{m.titulo}</p>
                          <p className="text-[11px] text-muted-foreground truncate">{m.docente || "—"}</p>
                        </div>
                        <Badge className={cn(
                          "rounded-full px-3 font-bold text-xs border-0 flex-shrink-0",
                          m.totalEstudiantes > 0 ? "bg-emerald-500/10 text-emerald-600" : "bg-muted text-muted-foreground"
                        )}>
                          {m.totalEstudiantes}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Resumen por categoría */}
          <Card className="border-0 shadow-md rounded-2xl overflow-hidden bg-card">
            <CardHeader className="px-6 pb-4 border-b border-border/50">
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-xl bg-orange-500/10 text-orange-600 flex items-center justify-center">
                  <BookOpen className="h-5 w-5" />
                </div>
                <div>
                  <CardTitle className="text-base font-bold">Resumen por Categoría</CardTitle>
                  <CardDescription className="text-xs">Matrículas e ingresos agrupados por categoría</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {isLoading
                ? <div className="p-4 space-y-3">{[1, 2, 3].map(i => <Skeleton key={i} className="h-14" />)}</div>
                : <ResumenCategorias matriculas={matriculas} pagados={pagados} />
              }
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── TAB PAGOS DETALLE ── */}
        <TabsContent value="pagos" className="space-y-5">
          {(() => {
            const totalPagosPages = Math.ceil(filteredPayments.length / PAGOS_PER_PAGE)
            const pagosPaginados = filteredPayments.slice(
              (pagosPage - 1) * PAGOS_PER_PAGE,
              pagosPage * PAGOS_PER_PAGE
            )
            const desde = filteredPayments.length === 0 ? 0 : (pagosPage - 1) * PAGOS_PER_PAGE + 1
            const hasta = Math.min(pagosPage * PAGOS_PER_PAGE, filteredPayments.length)

            // Genera los números de página a mostrar (máx 5 botones)
            const getPageNumbers = () => {
              if (totalPagosPages <= 5) return Array.from({ length: totalPagosPages }, (_, i) => i + 1)
              if (pagosPage <= 3) return [1, 2, 3, 4, 5]
              if (pagosPage >= totalPagosPages - 2) return [totalPagosPages - 4, totalPagosPages - 3, totalPagosPages - 2, totalPagosPages - 1, totalPagosPages]
              return [pagosPage - 2, pagosPage - 1, pagosPage, pagosPage + 1, pagosPage + 2]
            }

            return (
              <Card className="border-0 shadow-md rounded-2xl overflow-hidden bg-card">
                <CardHeader className="px-6  pb-4 border-b border-border/50">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="h-9 w-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                        <CreditCard className="h-5 w-5" />
                      </div>
                      <div>
                        <CardTitle className="text-base font-bold">Historial de Pagos</CardTitle>
                        <CardDescription className="text-xs">{filteredPayments.length} registros en el período seleccionado</CardDescription>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge className="bg-emerald-500/10 text-emerald-600 border-0 font-bold rounded-full">{pagados.length} pagados</Badge>
                      <Badge className="bg-amber-500/10 text-amber-600 border-0 font-bold rounded-full">{pendientes.length} pendientes</Badge>
                    </div>
                  </div>
                </CardHeader>

                <div className="overflow-x-auto">
                  {isLoading ? (
                    <div className="p-4 space-y-2">{[1, 2, 3, 4, 5].map(i => <Skeleton key={i} className="h-12" />)}</div>
                  ) : filteredPayments.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-16 text-muted-foreground gap-3">
                      <CreditCard className="h-10 w-10 opacity-20" />
                      <p className="text-sm font-bold">Sin pagos en el período seleccionado</p>
                    </div>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-muted/40 hover:bg-muted/40 border-b border-border/50">
                          <TableHead className="font-black text-[10px] uppercase tracking-widest text-muted-foreground pl-6">ID</TableHead>
                          <TableHead className="font-black text-[10px] uppercase tracking-widest text-muted-foreground">Estudiante</TableHead>
                          <TableHead className="font-black text-[10px] uppercase tracking-widest text-muted-foreground">Curso</TableHead>
                          <TableHead className="font-black text-[10px] uppercase tracking-widest text-muted-foreground text-right">Monto</TableHead>
                          <TableHead className="font-black text-[10px] uppercase tracking-widest text-muted-foreground">Estado</TableHead>
                          <TableHead className="font-black text-[10px] uppercase tracking-widest text-muted-foreground">Método</TableHead>
                          <TableHead className="font-black text-[10px] uppercase tracking-widest text-muted-foreground pr-6">Fecha</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {pagosPaginados.map(p => (
                          <TableRow key={p.idPago} className="hover:bg-muted/30 transition-colors border-b border-border/30">
                            <TableCell className="pl-6">
                              <span className="font-mono text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-md">#{p.idPago}</span>
                            </TableCell>
                            <TableCell className="font-bold text-sm">{p.student}</TableCell>
                            <TableCell className="text-sm text-muted-foreground max-w-[180px] truncate">{p.course}</TableCell>
                            <TableCell className="text-right font-black text-sm text-foreground">{p.amount}</TableCell>
                            <TableCell><StatusBadge status={p.status} /></TableCell>
                            <TableCell className="text-xs text-muted-foreground font-medium">{p.method}</TableCell>
                            <TableCell className="text-xs text-muted-foreground pr-6">{fmtDate(p.date)}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </div>

                {/* PAGINACIÓN */}
                {!isLoading && filteredPayments.length > 0 && (
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-6 py-4 border-t border-border/50 bg-muted/10">
                    <p className="text-sm text-muted-foreground font-medium">
                      Mostrando{" "}
                      <span className="font-bold text-foreground">{desde}</span>
                      {" – "}
                      <span className="font-bold text-foreground">{hasta}</span>
                      {" de "}
                      <span className="font-bold text-foreground">{filteredPayments.length}</span>
                      {" registros"}
                    </p>

                    {totalPagosPages > 1 && (
                      <div className="flex items-center gap-1.5">
                        {/* Anterior */}
                        <button
                          onClick={() => setPagosPage(p => Math.max(p - 1, 1))}
                          disabled={pagosPage === 1}
                          className="h-9 px-3 rounded-xl border border-border bg-card text-sm font-bold text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-40 disabled:cursor-not-allowed transition-all flex items-center gap-1"
                        >
                          <ChevronLeft className="h-4 w-4" />
                          Anterior
                        </button>

                        {/* Números */}
                        <div className="flex items-center gap-1">
                          {getPageNumbers().map(n => (
                            <button
                              key={n}
                              onClick={() => setPagosPage(n)}
                              className={cn(
                                "h-9 w-9 rounded-xl text-sm font-bold transition-all",
                                pagosPage === n
                                  ? "bg-primary text-white shadow-md shadow-primary/25"
                                  : "border border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground"
                              )}
                            >
                              {n}
                            </button>
                          ))}
                        </div>

                        {/* Siguiente */}
                        <button
                          onClick={() => setPagosPage(p => Math.min(p + 1, totalPagosPages))}
                          disabled={pagosPage === totalPagosPages}
                          className="h-9 px-3 rounded-xl border border-border bg-card text-sm font-bold text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-40 disabled:cursor-not-allowed transition-all flex items-center gap-1"
                        >
                          Siguiente
                          <ChevronRight className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </Card>
            )
          })()}
        </TabsContent>

        {/* ── TAB BALANCE POR CURSO ── */}
        <TabsContent value="balance" className="space-y-5">
          <Card className="border-0 shadow-md rounded-2xl overflow-hidden bg-card">
            <CardHeader className="px-6  pb-4 border-b border-border/50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                    <LayoutDashboard className="h-5 w-5" />
                  </div>
                  <div>
                    <CardTitle className="text-base font-bold">Balance Financiero por Curso</CardTitle>
                    <CardDescription className="text-xs">Ingresos de matrículas vs egresos a docentes</CardDescription>
                  </div>
                </div>
                <Badge className="bg-primary/10 text-primary border-0 font-black rounded-full px-3">{balancePorCurso.length} cursos</Badge>
              </div>
            </CardHeader>
            <div className="overflow-x-auto">
              {isLoading ? (
                <div className="p-4 space-y-2">{[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-14" />)}</div>
              ) : balancePorCurso.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-muted-foreground gap-3">
                  <LayoutDashboard className="h-10 w-10 opacity-20" />
                  <p className="text-sm font-bold">Sin datos de balance disponibles</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/40 hover:bg-muted/40 border-b border-border/50">
                      <TableHead className="font-black text-[10px] uppercase tracking-widest text-muted-foreground pl-6">Curso</TableHead>
                      <TableHead className="font-black text-[10px] uppercase tracking-widest text-muted-foreground">Docente</TableHead>
                      <TableHead className="font-black text-[10px] uppercase tracking-widest text-muted-foreground text-center">Alumnos</TableHead>
                      <TableHead className="font-black text-[10px] uppercase tracking-widest text-muted-foreground text-right">Ingresos</TableHead>
                      <TableHead className="font-black text-[10px] uppercase tracking-widest text-muted-foreground text-right">Egresos</TableHead>
                      <TableHead className="font-black text-[10px] uppercase tracking-widest text-muted-foreground text-right pr-6">Balance</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {balancePorCurso.map(c => (
                      <TableRow key={c.idCurso} className="hover:bg-muted/30 transition-colors border-b border-border/30">
                        <TableCell className="pl-6">
                          <div>
                            <p className="font-bold text-sm">{c.titulo}</p>
                            {c.categoria && (
                              <span
                                className="text-[10px] font-bold px-2 py-0.5 rounded-full inline-block mt-0.5"
                                style={{ backgroundColor: `${c.categoriaColor || "#6366f1"}18`, color: c.categoriaColor || "#6366f1" }}
                              >
                                {c.categoria}
                              </span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">{c.docente || "—"}</TableCell>
                        <TableCell className="text-center">
                          <Badge className="bg-blue-500/10 text-blue-600 border-0 rounded-full font-bold">{c.totalEstudiantes}</Badge>
                        </TableCell>
                        <TableCell className="text-right font-bold text-emerald-600 text-sm">{fmt(c.ingresos)}</TableCell>
                        <TableCell className="text-right font-bold text-rose-500 text-sm">{fmt(c.egresos)}</TableCell>
                        <TableCell className="text-right pr-6">
                          <div className="flex items-center justify-end gap-1.5">
                            {c.balance >= 0
                              ? <ArrowUpRight className="h-3.5 w-3.5 text-emerald-500" />
                              : <ArrowDownRight className="h-3.5 w-3.5 text-rose-500" />
                            }
                            <span className={cn("font-black text-sm", c.balance >= 0 ? "text-emerald-600" : "text-rose-500")}>
                              {fmt(c.balance)}
                            </span>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </div>
            {!isLoading && balancePorCurso.length > 0 && (
              <div className="px-6 py-4 border-t border-border/50 bg-muted/20">
                <div className="flex justify-end gap-8">
                  {[
                    { label: "Total Ingresos", value: fmt(balancePorCurso.reduce((a, c) => a + c.ingresos, 0)), color: "text-emerald-600" },
                    { label: "Total Egresos", value: fmt(balancePorCurso.reduce((a, c) => a + c.egresos, 0)), color: "text-rose-500" },
                    { label: "Balance Total", value: fmt(balancePorCurso.reduce((a, c) => a + c.balance, 0)), color: balanceNeto >= 0 ? "text-emerald-600" : "text-rose-500" },
                  ].map(t => (
                    <div key={t.label} className="text-right">
                      <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">{t.label}</p>
                      <p className={cn("font-black text-base", t.color)}>{t.value}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function KpiCard({ title, value, icon: Icon, gradient, iconBg, trend, sub, accent }: {
  title: string
  value: string | null
  icon: any
  gradient: string
  iconBg: string
  trend: "up" | "down" | "neutral"
  sub?: string
  accent: string
}) {
  const TrendIcon = trend === "up" ? ArrowUpRight : trend === "down" ? ArrowDownRight : Minus
  const trendColor = trend === "up" ? "text-emerald-500" : trend === "down" ? "text-rose-500" : "text-muted-foreground"

  return (
    <Card className={cn("border-0 shadow-sm rounded-2xl overflow-hidden group hover:shadow-md transition-all bg-gradient-to-br", gradient)}>
      <CardContent className="px-5">
        <div className="flex items-start justify-between mb-4">
          <div className={cn("p-2.5 rounded-xl", iconBg)}>
            <Icon className="h-5 w-5" />
          </div>
          <div className={cn("flex items-center gap-0.5 text-xs font-bold", trendColor)}>
            <TrendIcon className="h-3.5 w-3.5" />
          </div>
        </div>
        <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-1">{title}</p>
        {value === null ? (
          <div className="h-7 w-32 bg-muted animate-pulse rounded-lg" />
        ) : (
          <p className={cn("text-2xl font-black leading-tight", accent)}>{value}</p>
        )}
        {sub && <p className="text-[11px] text-muted-foreground font-medium mt-1.5">{sub}</p>}
      </CardContent>
    </Card>
  )
}

function StatCard({ title, value, icon: Icon, color }: {
  title: string
  value: number | null
  icon: any
  color: string
}) {
  const styles: Record<string, { bg: string; text: string; card: string }> = {
    blue:   { bg: "bg-blue-500/10",   text: "text-blue-600",   card: "from-blue-500/5 to-transparent" },
    sky:    { bg: "bg-sky-500/10",    text: "text-sky-600",    card: "from-sky-500/5 to-transparent" },
    indigo: { bg: "bg-indigo-500/10", text: "text-indigo-600", card: "from-indigo-500/5 to-transparent" },
    amber:  { bg: "bg-amber-500/10",  text: "text-amber-600",  card: "from-amber-500/5 to-transparent" },
  }
  const s = styles[color] ?? styles.blue

  return (
    <Card className={cn("border-0 shadow-sm rounded-2xl overflow-hidden bg-gradient-to-br", s.card)}>
      <CardContent className="p-5 flex items-center gap-4">
        <div className={cn("p-3 rounded-xl flex-shrink-0", s.bg, s.text)}>
          <Icon className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground truncate">{title}</p>
          {value === null ? (
            <div className="h-6 w-14 bg-muted animate-pulse rounded-lg mt-1" />
          ) : (
            <p className="text-xl font-black text-foreground">{value.toLocaleString()}</p>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; className: string; icon: any }> = {
    PAGADO:    { label: "Pagado",    className: "bg-emerald-500/10 text-emerald-600", icon: CheckCircle2 },
    PENDIENTE: { label: "Pendiente", className: "bg-amber-500/10 text-amber-600",    icon: Clock },
    ANULADO:   { label: "Anulado",   className: "bg-red-500/10 text-red-500",         icon: XCircle },
  }
  const s = map[status] ?? { label: status, className: "bg-muted text-muted-foreground", icon: Minus }
  return (
    <Badge className={cn("text-[10px] font-bold border-0 rounded-full gap-1 px-2.5 py-0.5", s.className)}>
      <s.icon className="h-3 w-3" />
      {s.label}
    </Badge>
  )
}

function EmptyChart({ label }: { label: string }) {
  return (
    <div className="h-[220px] flex flex-col items-center justify-center text-muted-foreground gap-3">
      <div className="h-14 w-14 rounded-2xl bg-muted flex items-center justify-center">
        <BarChart4 className="h-7 w-7 opacity-30" />
      </div>
      <p className="text-sm font-bold">{label}</p>
    </div>
  )
}

function ResumenCategorias({ matriculas, pagados }: { matriculas: CursoMatricula[]; pagados: Payment[] }) {
  const resumen = useMemo(() => {
    const map: Record<string, { alumnos: number; ingresos: number; cursos: number; color: string }> = {}
    matriculas.forEach(m => {
      const cat = m.categoria || "Sin categoría"
      if (!map[cat]) map[cat] = { alumnos: 0, ingresos: 0, cursos: 0, color: m.categoriaColor || "#6366f1" }
      map[cat].alumnos += m.totalEstudiantes
      map[cat].cursos += 1
      map[cat].ingresos += pagados
        .filter(p => p.course === m.titulo)
        .reduce((a, p) => a + parseMonto(p.amount), 0)
    })
    return Object.entries(map)
      .map(([name, v]) => ({ name, ...v }))
      .sort((a, b) => b.ingresos - a.ingresos)
  }, [matriculas, pagados])

  if (resumen.length === 0) {
    return <p className="text-sm text-muted-foreground text-center py-10">Sin datos de categorías</p>
  }

  const maxIngresos = Math.max(...resumen.map(r => r.ingresos), 1)

  return (
    <div className="divide-y divide-border/50">
      {resumen.map(r => (
        <div key={r.name} className="px-6 py-4 hover:bg-muted/20 transition-colors">
          <div className="flex items-center justify-between mb-2.5">
            <div className="flex items-center gap-2.5">
              <span className="h-3 w-3 rounded-full flex-shrink-0" style={{ backgroundColor: r.color }} />
              <span className="font-bold text-sm text-foreground">{r.name}</span>
              <Badge className="text-[10px] border-0 rounded-full bg-muted text-muted-foreground font-bold px-2">{r.cursos} cursos</Badge>
            </div>
            <div className="flex items-center gap-5 text-sm">
              <span className="text-muted-foreground font-medium text-xs">{r.alumnos} alumnos</span>
              <span className="font-black text-emerald-600">{fmt(r.ingresos)}</span>
            </div>
          </div>
          <div className="h-1.5 rounded-full bg-muted overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-700"
              style={{ width: `${(r.ingresos / maxIngresos) * 100}%`, backgroundColor: r.color }}
            />
          </div>
        </div>
      ))}
    </div>
  )
}
