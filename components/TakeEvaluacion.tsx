"use client"

import { useState } from "react"
import { CheckCircle2, XCircle, AlertCircle, RefreshCcw, ArrowRight, Check, ArrowLeft, Link2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Label } from "@/components/ui/label"
import { Card } from "@/components/ui/card"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
  } from "@/components/ui/select"
import { cn } from "@/lib/utils"
import { useAuth } from "@/lib/auth-context"
import { toast } from "sonner"

interface Opcion {
  idOpcion: number
  textoOpcion: string
  esCorrecta: boolean
  textoUnir?: string
}

interface Pregunta {
  idPregunta: number
  textoPregunta: string
  puntos: number
  tipoPregunta: string
  imagenUrl?: string
  opciones: Opcion[]
}

interface Evaluacion {
  idEvaluacion: number
  titulo: string
  descripcion: string
  preguntas: Pregunta[]
}

interface TakeEvaluacionProps {
  evaluacion: Evaluacion
  onClose: () => void
}

export default function TakeEvaluacion({ evaluacion, onClose }: TakeEvaluacionProps) {
  const [respuestas, setRespuestas] = useState<Record<number, any>>({})
  const [shuffledMatches, setShuffledMatches] = useState<Record<number, any[]>>({})
  const [activeSelection, setActiveSelection] = useState<{pId: number, oId: number} | null>(null)
  const [mostrarResultado, setMostrarResultado] = useState(false)
  const [puntosObtenidos, setPuntosObtenidos] = useState(0)
  const { user } = useAuth()
  const [isSaving, setIsSaving] = useState(false)

  // Inicializar mezcla de opciones para preguntas de unión
  useState(() => {
    const matches: Record<number, any[]> = {}
    evaluacion?.preguntas?.forEach(p => {
      if (p.tipoPregunta === 'unir') {
        const sideB = p.opciones
          .map(o => ({ id: o.idOpcion, text: o.textoUnir }))
          .sort(() => Math.random() - 0.5)
        matches[p.idPregunta] = sideB
      }
    })
    setShuffledMatches(matches)
  })

  const totalPuntos = evaluacion?.preguntas?.reduce((acc, p) => acc + (p.puntos || 0), 0) || 0

  const handleSelectRespuesta = (pId: number, oId: number) => {
    if (mostrarResultado) return
    setRespuestas({ ...respuestas, [pId]: oId })
  }

  const handleMatch = (pId: number, sideAId: number, sideBId: number) => {
    if (mostrarResultado) return
    const currentMatches = respuestas[pId] || {}
    const newMatches = { ...currentMatches, [sideAId]: sideBId }
    setRespuestas({ ...respuestas, [pId]: newMatches })
  }

  const comprobarRespuestas = async () => {
    let puntos = 0
    evaluacion?.preguntas?.forEach((p) => {
      if (p.tipoPregunta === 'unir') {
        const matches = respuestas[p.idPregunta] || {}
        const opciones = p.opciones
        if (opciones.length === 0) return

        const puntosPorPar = (p.puntos || 0) / opciones.length
        let correctas = 0
        Object.entries(matches).forEach(([sideAId, sideBId]) => {
          if (Number(sideAId) === Number(sideBId)) {
            correctas++
          }
        })
        puntos += correctas * puntosPorPar
      } else {
        const selectedOpcionId = respuestas[p.idPregunta]
        const correctOpcion = p?.opciones?.find(o => o.esCorrecta)
        if (selectedOpcionId === correctOpcion?.idOpcion) {
          puntos += p.puntos || 0
        }
      }
    })
    
    setPuntosObtenidos(puntos)
    setMostrarResultado(true)
    window.scrollTo({ top: 0, behavior: 'smooth' })

    // Save to backend
    if (user?.id) {
      setIsSaving(true)
      try {
        const respuestasPayload: any[] = []
        
        Object.entries(respuestas).forEach(([pId, val]) => {
          if (typeof val === 'object' && !Array.isArray(val)) {

            Object.entries(val).forEach(([sideAId, sideBId]) => {
              if (Number(sideAId) === Number(sideBId)) {
                respuestasPayload.push({
                  idPregunta: Number(pId),
                  idOpcion: Number(sideBId),
                })
              }
            })
          } else {
            respuestasPayload.push({
              idPregunta: Number(pId),
              idOpcion: Number(val),
            })
          }
        })

        const res = await fetch('https://brusben-backend.onrender.com/api/intentos-evaluacion', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            idEvaluacion: evaluacion.idEvaluacion,
            idUsuario: user.id,
            respuestas: respuestasPayload,
          })
        })

        if (!res.ok) {
          const msg = await res.text()
          toast.error(msg || "Error al guardar el intento")
        } else {
          toast.success("Intento guardado correctamente")
        }
      } catch (error) {
        console.error("Error saving attempt:", error)
        toast.error("Error de conexión al guardar el intento")
      } finally {
        setIsSaving(false)
      }
    }
  }

  const reiniciar = () => {
    setRespuestas({})
    setMostrarResultado(false)
    setPuntosObtenidos(0)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className="max-w-5xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-20">
      {/* HEADER INLINE */}
      <div className="flex items-center justify-between bg-card p-4 rounded-2xl border border-border/40 shadow-xl">
        <div className="flex items-center gap-4">
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={onClose}
            className="h-12 w-12 rounded-2xl bg-muted/50 hover:bg-muted"
          >
            <ArrowLeft className="h-6 w-6" />
          </Button>
          <div>
            <h4 className="text-2xl font-black text-foreground">
              {evaluacion.titulo}
            </h4>
            <div className="flex items-center gap-2 mt-1">
              <Badge variant="outline" className="rounded-full border-primary/20 text-primary font-black px-4 uppercase text-[10px] tracking-tighter">
                Examen de Módulo
              </Badge>
              <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
                {evaluacion.preguntas.length} Preguntas • {totalPuntos} Puntos
              </span>
            </div>
          </div>
        </div>
        {!mostrarResultado && (
          <Button 
            onClick={comprobarRespuestas} 
            disabled={Object.keys(respuestas).length < evaluacion.preguntas.length || isSaving}
            className="rounded-2xl h-12 px-8 bg-emerald-500 text-white font-black shadow-lg shadow-emerald-500/20 hover:scale-[1.02] active:scale-95 transition-all gap-2"
          >
            {isSaving ? "Guardando..." : "Finalizar Intento"}
            <ArrowRight className="h-4 w-4" />
          </Button>
        )}
      </div>

      <div className="space-y-8">
        {!mostrarResultado ? (
          <div className="space-y-6">
            {evaluacion?.preguntas?.map((p, pIdx) => (
              <Card key={p.idPregunta} className="p-8 rounded-2xl border-none shadow-xl space-y-8 relative overflow-hidden group">
                <div className="absolute top-0 left-0 w-2 h-full bg-primary/10 group-hover:bg-primary transition-colors" />
                
                <div className="space-y-6">
                  <div className="flex items-start gap-4">
                    <div className="h-10 w-10 rounded-xl bg-primary text-white flex items-center justify-center font-black shrink-0 shadow-lg shadow-primary/20">
                      {pIdx + 1}
                    </div>
                    <div className="space-y-4 flex-1">
                      <div className="space-y-2">
                        <h4 className="text-xl font-bold text-foreground leading-tight">{p.textoPregunta}</h4>
                        <div className="flex items-center gap-2">
                          <Badge variant="secondary" className="px-2 py-0 h-5 text-[9px] font-black uppercase tracking-tighter">
                            {p.tipoPregunta === 'unir' ? 'Para Unir' : p.tipoPregunta === 'imagen' ? 'Con Imagen' : 'Para Marcar'}
                          </Badge>
                          <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">{p.puntos} Puntos</p>
                        </div>
                      </div>

                      {p.tipoPregunta === 'imagen' && p.imagenUrl && (
                        <div className="mt-4 rounded-2xl overflow-hidden border border-border/40 shadow-lg max-w-2xl bg-muted/20">
                          <img src={p.imagenUrl} alt="Pregunta" className="w-full h-auto object-cover max-h-72" />
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="pl-14">
                    {p.tipoPregunta === 'unir' ? (
                      <div className="grid md:grid-cols-2 gap-8 items-start relative">
                        {/* Columna A: Conceptos */}
                        <div className="space-y-3">
                          <Label className="text-[10px] font-black uppercase tracking-widest text-primary mb-2 block">Columna A (Conceptos)</Label>
                          {p.opciones.map((o) => {
                            const isSelected = activeSelection?.pId === p.idPregunta && activeSelection?.oId === o.idOpcion
                            const isMatched = respuestas[p.idPregunta]?.[o.idOpcion]
                            return (
                              <button 
                                key={o.idOpcion}
                                onClick={() => setActiveSelection({ pId: p.idPregunta, oId: o.idOpcion })}
                                className={cn(
                                  "w-full p-4 rounded-xl border-2 transition-all flex items-center justify-between text-left",
                                  isSelected ? "border-primary bg-primary/10 scale-[1.02] shadow-lg ring-2 ring-primary/20" :
                                  isMatched ? "border-emerald-500/30 bg-emerald-500/5" : "border-border/40 bg-card hover:border-primary/30"
                                )}
                              >
                                <span className={cn("font-bold text-sm", (isSelected || isMatched) && "text-primary")}>{o.textoOpcion}</span>
                                {isMatched && <CheckCircle2 className="h-4 w-4 text-emerald-500" />}
                              </button>
                            )
                          })}
                        </div>

                        {/* Columna B: Alternativas */}
                        <div className="space-y-3">
                          <Label className="text-[10px] font-black uppercase tracking-widest text-primary mb-2 block">Columna B (Alternativas)</Label>
                          {shuffledMatches[p.idPregunta]?.map((sm) => {
                            const matchedWithAId = Object.entries(respuestas[p.idPregunta] || {}).find(([k, v]) => v === sm.id)?.[0]
                            const isMatched = !!matchedWithAId
                            
                            return (
                              <button 
                                key={sm.id}
                                onClick={() => {
                                  if (activeSelection?.pId === p.idPregunta) {
                                    handleMatch(p.idPregunta, activeSelection.oId, sm.id)
                                    setActiveSelection(null)
                                  } else {
                                    toast.info("Selecciona primero un concepto de la Columna A")
                                  }
                                }}
                                className={cn(
                                  "w-full p-4 rounded-xl border-2 transition-all flex items-center gap-4 text-left",
                                  isMatched ? "border-emerald-500/30 bg-emerald-500/5" : "border-border/40 bg-card hover:border-primary/30"
                                )}
                              >
                                <div className={cn(
                                  "h-8 w-8 rounded-lg flex items-center justify-center font-black text-xs shrink-0",
                                  isMatched ? "bg-emerald-500 text-white" : "bg-muted text-muted-foreground"
                                )}>
                                  {isMatched ? <Check className="h-4 w-4" /> : "?"}
                                </div>
                                <div className="flex-1">
                                  <span className="font-bold text-sm block">{sm.text}</span>
                                  {isMatched && (
                                    <span className="text-[9px] font-black uppercase text-emerald-600">
                                       Unido a: {p.opciones.find(o => o.idOpcion === Number(matchedWithAId))?.textoOpcion}
                                    </span>
                                  )}
                                </div>
                              </button>
                            )
                          })}
                        </div>
                      </div>
                    ) : (
                      <div className="grid gap-3">
                        {p?.opciones?.map((o) => (
                          <button
                            key={o.idOpcion}
                            onClick={() => handleSelectRespuesta(p.idPregunta, o.idOpcion)}
                            className={cn(
                              "flex items-center justify-between p-5 rounded-[1.25rem] border-2 text-left transition-all duration-300 group",
                              respuestas[p.idPregunta] === o.idOpcion
                                ? "bg-primary/5 border-primary shadow-md"
                                : "bg-card border-border/40 hover:border-primary/50"
                            )}
                          >
                            <div className="flex flex-col gap-1">
                              <span className={cn(
                                "font-bold transition-colors",
                                respuestas[p.idPregunta] === o.idOpcion ? "text-primary text-lg" : "text-muted-foreground group-hover:text-foreground"
                              )}>
                                {o.textoOpcion}
                              </span>
                            </div>
                            <div className={cn(
                              "h-6 w-6 rounded-full border-2 flex items-center justify-center transition-all",
                              respuestas[p.idPregunta] === o.idOpcion 
                                ? "border-primary bg-primary text-white scale-110" 
                                : "border-muted-foreground/30 group-hover:border-primary/50"
                            )}>
                              {respuestas[p.idPregunta] === o.idOpcion && <Check className="h-3.5 w-3.5" />}
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </Card>
            ))}
            
            <div className="pt-8 flex justify-center">
               <Button 
                onClick={comprobarRespuestas} 
                disabled={Object.keys(respuestas).length < evaluacion.preguntas.length || isSaving}
                size="lg"
                className="rounded-3xl h-16 px-12 bg-primary text-white font-black text-xl shadow-2xl shadow-primary/30 hover:scale-[1.05] active:scale-95 transition-all gap-4"
              >
                {isSaving ? "GUARDANDO..." : "ENTREGAR EVALUACIÓN"}
                <ArrowRight className="h-6 w-6" />
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-8 animate-in zoom-in-95 duration-500">
             <Card className="p-12 flex flex-col items-center text-center rounded-[3rem] border-none shadow-2xl bg-card">
                <div className={cn(
                  "h-32 w-32 rounded-[3rem] flex items-center justify-center mb-8 shadow-2xl animate-bounce",
                  puntosObtenidos === totalPuntos ? "bg-emerald-500 text-white shadow-emerald-500/20" : 
                  puntosObtenidos > totalPuntos / 2 ? "bg-amber-500 text-white shadow-amber-500/20" :
                  "bg-rose-500 text-white shadow-rose-500/20"
                )}>
                  {puntosObtenidos === totalPuntos ? <CheckCircle2 className="h-16 w-16" /> : <XCircle className="h-16 w-16" />}
                </div>
                
                <h3 className="text-6xl font-black mb-2 text-foreground">
                  {puntosObtenidos} <span className="text-2xl text-muted-foreground">/ {totalPuntos}</span>
                </h3>
                <p className="text-sm font-black text-muted-foreground uppercase tracking-[0.3em] mb-10">Puntos Obtenidos</p>
                
                <div className="w-full max-w-xl space-y-4">
                    {evaluacion?.preguntas?.map((p, i) => {
                      let isCorrect = false
                      let puntosGanados = 0
                      
                      if (p.tipoPregunta === 'unir') {
                        const matches = respuestas[p.idPregunta] || {}
                        let correctas = 0
                        Object.entries(matches).forEach(([a, b]) => {
                          if (Number(a) === Number(b)) correctas++
                        })
                        puntosGanados = Math.round((correctas / p.opciones.length) * (p.puntos || 0))
                        isCorrect = correctas === p.opciones.length
                      } else {
                        const selected = respuestas[p.idPregunta]
                        const correct = p?.opciones?.find(o => o.esCorrecta)?.idOpcion
                        isCorrect = selected === correct
                        puntosGanados = isCorrect ? (p.puntos || 0) : 0
                      }

                      return (
                        <div key={p.idPregunta} className={cn(
                          "p-5 rounded-[1.5rem] border-2 flex items-center justify-between transition-all",
                          isCorrect 
                             ? "bg-emerald-500/5 border-emerald-500/20 text-emerald-700" 
                             : puntosGanados > 0 ? "bg-amber-500/5 border-amber-500/20 text-amber-700" : "bg-rose-500/5 border-rose-500/20 text-rose-700"
                        )}>
                          <div className="flex items-center gap-4">
                             <div className={cn(
                                 "h-8 w-8 rounded-lg flex items-center justify-center font-black text-xs",
                                 isCorrect ? "bg-emerald-500 text-white" : puntosGanados > 0 ? "bg-amber-500 text-white" : "bg-rose-500 text-white"
                             )}>
                                 {i + 1}
                             </div>
                             <div className="text-left">
                                <p className="font-black text-xs uppercase tracking-tight">
                                  {isCorrect ? '¡Excelente!' : puntosGanados > 0 ? 'Parcial' : 'Incorrecto'}
                                </p>
                                <p className="text-[10px] font-bold opacity-70 truncate max-w-[250px]">
                                  {p.textoPregunta}
                                </p>
                                {p.tipoPregunta === 'unir' && (
                                  <span className="block text-[9px] font-bold mt-1">
                                    Aciertos: {Object.entries(respuestas[p.idPregunta] || {}).filter(([a,b]) => Number(a)===Number(b)).length} / {p.opciones.length}
                                  </span>
                                )}
                             </div>
                          </div>
                          <div className="text-right">
                             <span className="font-black text-lg">{puntosGanados}</span>
                             <span className="text-[10px] font-bold opacity-50 ml-1">pts</span>
                          </div>
                        </div>
                      )
                    })}
                </div>

                <div className="grid grid-cols-2 gap-4 w-full max-w-xl mt-12">
                    <Button 
                        onClick={reiniciar} 
                        variant="outline"
                        className="rounded-2xl h-14 border-2 font-black gap-3 hover:bg-muted"
                    >
                        <RefreshCcw className="h-5 w-5" />
                        Reintentar
                    </Button>
                    <Button 
                        onClick={onClose} 
                        className="rounded-2xl h-14 bg-foreground text-background font-black shadow-xl hover:scale-[1.02] active:scale-95 transition-all"
                    >
                        Volver al Curso
                    </Button>
                </div>
             </Card>
          </div>
        )}
      </div>
    </div>
  )
}
