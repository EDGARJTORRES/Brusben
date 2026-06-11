"use client"

import { useState } from "react"
import { CheckCircle2, XCircle, AlertCircle, RefreshCcw, ArrowRight, Check, ArrowLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Card } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import { useAuth } from "@/lib/auth-context"
import { toast } from "sonner"

interface Opcion {
  idOpcion: number
  textoOpcion: string
  esCorrecta: boolean
}

interface Pregunta {
  idPregunta: number
  textoPregunta: string
  puntos: number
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
  const [respuestas, setRespuestas] = useState<Record<number, number>>({})
  const [mostrarResultado, setMostrarResultado] = useState(false)
  const [puntosObtenidos, setPuntosObtenidos] = useState(0)
  const { user } = useAuth()
  const [isSaving, setIsSaving] = useState(false)

  const totalPuntos = evaluacion?.preguntas?.reduce((acc, p) => acc + (p.puntos || 0), 0) || 0

  const handleSelectRespuesta = (pId: number, oId: number) => {
    if (mostrarResultado) return
    setRespuestas({ ...respuestas, [pId]: oId })
  }

  const comprobarRespuestas = async () => {
    let puntos = 0
    evaluacion?.preguntas?.forEach((p) => {
      const selectedOpcionId = respuestas[p.idPregunta]
      const correctOpcion = p?.opciones?.find(o => o.esCorrecta)
      if (selectedOpcionId === correctOpcion?.idOpcion) {
        puntos += p.puntos || 0
      }
    })
    
    setPuntosObtenidos(puntos)
    setMostrarResultado(true)
    window.scrollTo({ top: 0, behavior: 'smooth' })

    // Save to backend — enviar respuestas individuales para que el servidor calcule la nota
    if (user?.id) {
      setIsSaving(true)
      try {
        const respuestasPayload = Object.entries(respuestas).map(([idPregunta, idOpcion]) => ({
          idPregunta: Number(idPregunta),
          idOpcion: Number(idOpcion),
        }))

        const res = await fetch('http://localhost:8081/api/intentos-evaluacion', {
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
                    <div className="space-y-1">
                      <h4 className="text-xl font-bold text-foreground leading-tight">{p.textoPregunta}</h4>
                      <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">{p.puntos} Puntos</p>
                    </div>
                  </div>

                  <div className="grid gap-3 pl-14">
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
                        <span className={cn(
                          "font-bold transition-colors",
                          respuestas[p.idPregunta] === o.idOpcion ? "text-primary" : "text-muted-foreground group-hover:text-foreground"
                        )}>
                          {o.textoOpcion}
                        </span>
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
                     const selected = respuestas[p.idPregunta]
                     const correct = p?.opciones?.find(o => o.esCorrecta)?.idOpcion
                     const isCorrect = selected === correct
                     return (
                       <div key={p.idPregunta} className={cn(
                         "p-5 rounded-[1.5rem] border-2 flex items-center justify-between transition-all",
                         isCorrect 
                            ? "bg-emerald-500/5 border-emerald-500/20 text-emerald-700" 
                            : "bg-rose-500/5 border-rose-500/20 text-rose-700"
                       )}>
                         <div className="flex items-center gap-4">
                            <div className={cn(
                                "h-8 w-8 rounded-lg flex items-center justify-center font-black text-xs",
                                isCorrect ? "bg-emerald-500 text-white" : "bg-rose-500 text-white"
                            )}>
                                {i + 1}
                            </div>
                            <div className="text-left">
                               <p className="font-black text-xs uppercase tracking-tight">{isCorrect ? '¡Correcto!' : 'Incorrecto'}</p>
                               <p className="text-[10px] font-bold opacity-70 truncate max-w-[200px]">{p.textoPregunta}</p>
                            </div>
                         </div>
                         <div className="text-right">
                            <span className="font-black text-lg">{isCorrect ? p.puntos : 0}</span>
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
