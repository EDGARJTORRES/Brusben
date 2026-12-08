"use client"

import { useState, useEffect } from "react"
import { Plus, Trash2, CheckCircle2, Circle, AlertCircle, ArrowLeft, Save, X, PlusCircle, Image as ImageIcon, Link2, Upload } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { toast } from "sonner"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

interface Opcion {
  idOpcion?: number
  textoOpcion: string
  esCorrecta: boolean
  textoUnir?: string
}

interface Pregunta {
  idPregunta?: number
  textoPregunta: string
  puntos: number
  tipoPregunta: string
  imagenUrl?: string
  opciones: Opcion[]
}

interface Evaluacion {
  idEvaluacion?: number
  idModulo: number
  titulo: string
  descripcion: string
  preguntas: Pregunta[]
}

interface EvaluacionFormProps {
  moduloId: number | null
  evaluacionToEdit?: Evaluacion | null
  onSave: () => void
  onCancel: () => void
}

export default function EvaluacionForm({ moduloId, evaluacionToEdit, onSave, onCancel }: EvaluacionFormProps) {
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState<Evaluacion>({
    idModulo: moduloId || 0,
    titulo: "",
    descripcion: "",
    preguntas: [
      {
        textoPregunta: "",
        puntos: 1,
        tipoPregunta: "marcar",
        opciones: [
          { textoOpcion: "", esCorrecta: true },
          { textoOpcion: "", esCorrecta: false }
        ]
      }
    ]
  })

  useEffect(() => {
    if (evaluacionToEdit) {
      setFormData(evaluacionToEdit)
    } else {
      setFormData({
        idModulo: moduloId || 0,
        titulo: "",
        descripcion: "",
        preguntas: [
          {
            textoPregunta: "",
            puntos: 1,
            tipoPregunta: "marcar",
            opciones: [
              { textoOpcion: "", esCorrecta: true },
              { textoOpcion: "", esCorrecta: false }
            ]
          }
        ]
      })
    }
  }, [evaluacionToEdit, moduloId])

  const addPregunta = () => {
    setFormData({
      ...formData,
      preguntas: [
        ...formData.preguntas,
        {
          textoPregunta: "",
          puntos: 1,
          tipoPregunta: "marcar",
          opciones: [
            { textoOpcion: "", esCorrecta: true },
            { textoOpcion: "", esCorrecta: false }
          ]
        }
      ]
    })
  }

  const removePregunta = (pIdx: number) => {
    const newPreguntas = formData.preguntas.filter((_, i) => i !== pIdx)
    setFormData({ ...formData, preguntas: newPreguntas })
  }

  const updatePregunta = (pIdx: number, field: string, value: any) => {
    const newPreguntas = [...formData.preguntas]
    newPreguntas[pIdx] = { ...newPreguntas[pIdx], [field]: value }
    setFormData({ ...formData, preguntas: newPreguntas })
  }

  const addOpcion = (pIdx: number) => {
    const newPreguntas = [...formData.preguntas]
    newPreguntas[pIdx].opciones.push({ textoOpcion: "", esCorrecta: false })
    setFormData({ ...formData, preguntas: newPreguntas })
  }

  const removeOpcion = (pIdx: number, oIdx: number) => {
    const newPreguntas = [...formData.preguntas]
    if (newPreguntas[pIdx].opciones.length <= 2) {
      toast.warning("Mínimo 2 opciones por pregunta")
      return
    }
    const wasCorrect = newPreguntas[pIdx].opciones[oIdx].esCorrecta
    newPreguntas[pIdx].opciones = newPreguntas[pIdx].opciones.filter((_, i) => i !== oIdx)
    
    if (wasCorrect && newPreguntas[pIdx].opciones.length > 0) {
      newPreguntas[pIdx].opciones[0].esCorrecta = true
    }
    
    setFormData({ ...formData, preguntas: newPreguntas })
  }

  const updateOpcion = (pIdx: number, oIdx: number, field: string, value: any) => {
    const newPreguntas = [...formData.preguntas]
    if (field === "esCorrecta") {
      newPreguntas[pIdx].opciones.forEach((o, i) => o.esCorrecta = i === oIdx)
    } else {
      newPreguntas[pIdx].opciones[oIdx] = { ...newPreguntas[pIdx].opciones[oIdx], [field]: value }
    }
    setFormData({ ...formData, preguntas: newPreguntas })
  }

  const handleImageUpload = async (pIdx: number, file: File) => {
    const formData = new FormData()
    formData.append("file", file)

    try {
      setLoading(true)
      const res = await fetch("https://brusben-backend.onrender.com/api/evaluaciones/upload-image", {
        method: "POST",
        body: formData
      })

      if (res.ok) {
        const data = await res.json()
        updatePregunta(pIdx, "imagenUrl", data.relativeUrl)
        toast.success("Imagen subida correctamente")
      } else {
        toast.error("Error al subir la imagen")
      }
    } catch (error) {
      toast.error("Error de conexión al subir imagen")
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async () => {
    if (!formData.titulo.trim()) {
      toast.warning("El título de la evaluación es obligatorio")
      return
    }

    for (const p of formData.preguntas) {
      if (!p.textoPregunta.trim()) {
        toast.warning("Todas las preguntas deben tener texto")
        return
      }
      for (const o of p.opciones) {
        if (!o.textoOpcion.trim()) {
          toast.warning("Todas las opciones deben tener texto")
          return
        }
      }
      if (!p.opciones.some(o => o.esCorrecta)) {
        toast.warning(`La pregunta "${p.textoPregunta}" no tiene una respuesta correcta seleccionada`)
        return
      }
    }

    setLoading(true)
    try {
      const res = await fetch("https://brusben-backend.onrender.com/api/evaluaciones", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...formData, idModulo: moduloId })
      })

      if (res.ok) {
        toast.success(evaluacionToEdit ? "Evaluación actualizada" : "Evaluación creada")
        onSave()
      } else {
        toast.error("Error al guardar la evaluación")
      }
    } catch (error) {
      toast.error("Error de conexión")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-20">
      <div className="flex items-center justify-between bg-card p-4 border border-0 shadow-xl rounded-2xl">
        <div className="flex items-center gap-4">
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={onCancel}
            className="h-12 w-12 rounded-xl bg-muted/50 hover:bg-muted"
          >
            <ArrowLeft className="h-6 w-6" />
          </Button>
          <div>
            <h4 className="text-1xl font-black text-foreground">
              {evaluacionToEdit ? "Editar Evaluación" : "Nueva Evaluación"}
            </h4>
            <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Completa los datos del examen</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Button 
            variant="outline" 
            onClick={onCancel}
            className="rounded-2xl h-12 px-6 font-bold border-border hover:bg-muted"
          >
            Cancelar
          </Button>
          <Button 
            onClick={handleSave} 
            disabled={loading}
            className="rounded-2xl h-12 px-8 bg-primary text-white font-black hover:scale-[1.02] active:scale-50 transition-all gap-2"
          >
            {loading ? "Guardando..." : (
              <>
                <Save className="h-5 w-5" />
                {evaluacionToEdit ? "Guardar Cambios" : "Crear Evaluación"}
              </>
            )}
          </Button>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1 space-y-6">
          <Card className="border-none shadow-xl rounded-2xl p-8 space-y-6">
            <div className="space-y-2">
              <Label className="text-xs font-black uppercase tracking-widest text-muted-foreground">Título del Examen</Label>
              <Input 
                value={formData.titulo}
                onChange={(e) => setFormData({ ...formData, titulo: e.target.value })}
                placeholder="Ej: Examen Final de Módulo"
                className="rounded-2xl h-14 text-lg font-bold border-muted-foreground/20 focus:ring-primary/20"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-xs font-black uppercase tracking-widest text-muted-foreground">Descripción (Opcional)</Label>
              <Textarea 
                value={formData.descripcion}
                onChange={(e) => setFormData({ ...formData, descripcion: e.target.value })}
                placeholder="Instrucciones para el estudiante..."
                className="rounded-2xl min-h-[120px] border-muted-foreground/20 focus:ring-primary/20 font-medium"
              />
            </div>
            <div className="pt-4 bg-primary/5 p-6 rounded-2xl border border-primary/10">
               <div className="flex items-center gap-3 text-primary mb-2">
                  <AlertCircle className="h-5 w-5" />
                  <span className="font-black text-xs uppercase tracking-tight">Tips de creación</span>
               </div>
               <p className="text-[11px] text-primary/70 font-medium leading-relaxed">
                  Asegúrate de marcar al menos una respuesta correcta por cada pregunta. El puntaje total se calculará basado en los puntos asignados a cada una.
               </p>
            </div>
          </Card>
        </div>

        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between pl-4">
            <h3 className="text-xl font-black flex items-center gap-3">
              <CheckCircle2 className="h-6 w-6 text-primary" />
              Preguntas ({formData.preguntas.length})
            </h3>
            <Button 
              onClick={addPregunta} 
              variant="outline" 
              className="rounded-2xl h-10 px-4 font-bold border-primary/20 hover:bg-primary/5 text-primary gap-2"
            >
              <Plus className="h-4 w-4" /> Añadir Pregunta
            </Button>
          </div>

          <div className="space-y-4">
            {formData.preguntas.map((pregunta, pIdx) => (
              <Card key={pIdx} className="p-8 rounded-2xl border-none shadow-xl space-y-8 relative group/pregunta overflow-hidden">
                <div className="absolute top-0 left-0 w-2 h-full bg-primary/20 group-hover:bg-primary transition-colors" />
                
                <Button 
                  variant="ghost" 
                  size="icon" 
                  onClick={() => removePregunta(pIdx)}
                  className="absolute top-6 right-6 h-10 w-10 text-rose-500 hover:bg-rose-50 rounded-xl opacity-0 group-hover/pregunta:opacity-100 transition-opacity"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>

                <div className="space-y-6">
                  <div className="flex items-start gap-4">
                    <div className="h-10 w-10 rounded-xl bg-primary text-white flex items-center justify-center font-black text-sm shrink-0 shadow-lg shadow-primary/20">
                      {pIdx + 1}
                    </div>
                    <div className="flex-1 space-y-4">
                      <Input 
                        value={pregunta.textoPregunta}
                        onChange={(e) => updatePregunta(pIdx, "textoPregunta", e.target.value)}
                        placeholder="Escribe el enunciado de la pregunta..."
                        className="rounded-xl h-12 font-bold border-none bg-transparent focus-visible:ring-0 text-xl p-0 placeholder:text-muted-foreground/30"
                      />
                      <div className="flex items-center gap-6">
                        <div className="flex items-center gap-2">
                          <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground whitespace-nowrap">Tipo:</Label>
                          <Select 
                            value={pregunta.tipoPregunta} 
                            onValueChange={(val) => updatePregunta(pIdx, "tipoPregunta", val)}
                          >
                            <SelectTrigger className="w-40 h-10 rounded-xl font-bold bg-muted/30 border-none">
                              <SelectValue placeholder="Tipo" />
                            </SelectTrigger>
                            <SelectContent className="rounded-xl border-none shadow-2xl">
                              <SelectItem value="marcar" className="font-bold">Para Marcar</SelectItem>
                              <SelectItem value="unir" className="font-bold">Para Unir</SelectItem>
                              <SelectItem value="imagen" className="font-bold">Con Imagen</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="flex items-center gap-2">
                          <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Puntos:</Label>
                          <Input 
                            type="number"
                            value={pregunta.puntos}
                            onChange={(e) => updatePregunta(pIdx, "puntos", Number(e.target.value))}
                            className="w-20 rounded-xl h-10 text-center font-bold bg-muted/30 border-none"
                          />
                        </div>
                      </div>

                      {pregunta.tipoPregunta === 'imagen' && (
                        <div className="space-y-4 animate-in fade-in slide-in-from-top-2 duration-300">
                          <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground flex items-center gap-2">
                            <ImageIcon className="h-3 w-3" /> Imagen de la Pregunta
                          </Label>
                          
                          <div className="flex gap-4">
                            <div className="flex-1 space-y-2">
                              <p className="text-[10px] font-bold text-muted-foreground mb-1">Subir archivo (PNG, JPG):</p>
                              <div className="relative">
                                <Input 
                                  type="file"
                                  accept="image/*"
                                  onChange={(e) => {
                                    const file = e.target.files?.[0]
                                    if (file) handleImageUpload(pIdx, file)
                                  }}
                                  className="hidden"
                                  id={`file-upload-${pIdx}`}
                                />
                                <Label 
                                  htmlFor={`file-upload-${pIdx}`}
                                  className="flex items-center gap-2 px-4 h-12 rounded-xl bg-primary/5 text-primary border-2 border-dashed border-primary/20 hover:bg-primary/10 cursor-pointer font-bold transition-all"
                                >
                                  <Upload className="h-4 w-4" />
                                  {loading ? "Subiendo..." : "Seleccionar Archivo"}
                                </Label>
                              </div>
                            </div>

                            <div className="flex-1 space-y-2">
                              <p className="text-[10px] font-bold text-muted-foreground mb-1">O pegar URL:</p>
                              <Input 
                                value={pregunta.imagenUrl || ""}
                                onChange={(e) => updatePregunta(pIdx, "imagenUrl", e.target.value)}
                                placeholder="https://ejemplo.com/imagen.jpg"
                                className="rounded-xl h-12 font-medium bg-muted/20 border-muted-foreground/10"
                              />
                            </div>
                          </div>

                          {pregunta.imagenUrl && (
                            <div className="mt-2 rounded-xl overflow-hidden border border-muted-foreground/10 w-full max-w-sm relative group/img">
                              <img src={pregunta.imagenUrl} alt="Vista previa" className="w-full h-auto object-cover max-h-48" />
                              <Button
                                variant="destructive"
                                size="icon"
                                onClick={() => updatePregunta(pIdx, "imagenUrl", "")}
                                className="absolute top-2 right-2 h-8 w-8 rounded-lg opacity-0 group-hover/img:opacity-100 transition-opacity"
                              >
                                <X className="h-4 w-4" />
                              </Button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="pl-14 space-y-4">
                    <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Alternativas de Respuesta</Label>
                    <div className="grid gap-3">
                      {pregunta.opciones.map((opcion, oIdx) => (
                        <div key={oIdx} className="flex items-center gap-4 group/opcion">
                          <button
                            onClick={() => updateOpcion(pIdx, oIdx, "esCorrecta", true)}
                            className={cn(
                              "h-12 w-12 rounded-2xl flex items-center justify-center shrink-0 transition-all",
                              opcion.esCorrecta 
                                ? "bg-emerald-500 text-white shadow-lg shadow-emerald-500/20" 
                                : "bg-muted text-muted-foreground hover:bg-muted-foreground/10"
                            )}
                          >
                            {opcion.esCorrecta ? <CheckCircle2 className="h-6 w-6" /> : <Circle className="h-6 w-6" />}
                          </button>
                          <div className="relative flex-1 flex flex-col gap-2">
                            <Input 
                              value={opcion.textoOpcion}
                              onChange={(e) => updateOpcion(pIdx, oIdx, "textoOpcion", e.target.value)}
                              placeholder={pregunta.tipoPregunta === 'unir' ? "Lado A (Concepto)" : `Escribe la opción ${oIdx + 1}`}
                              className={cn(
                                "rounded-2xl h-12 font-medium border-muted-foreground/10 px-5",
                                opcion.esCorrecta && "border-emerald-500/30 bg-emerald-500/5 ring-1 ring-emerald-500/10"
                              )}
                            />
                            {pregunta.tipoPregunta === 'unir' && (
                              <div className="flex items-center gap-2 animate-in fade-in slide-in-from-left-2 duration-300">
                                <Link2 className="h-4 w-4 text-primary" />
                                <Input 
                                  value={opcion.textoUnir || ""}
                                  onChange={(e) => updateOpcion(pIdx, oIdx, "textoUnir", e.target.value)}
                                  placeholder="Lado B (Definición/Par)"
                                  className="rounded-xl h-10 font-bold border-dashed border-primary/30 bg-primary/5 px-4 text-sm"
                                />
                              </div>
                            )}
                            {opcion.esCorrecta && (
                               <Badge className="absolute right-4 top-4 bg-emerald-500 text-white text-[8px] font-black uppercase">Correcta</Badge>
                            )}
                          </div>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            onClick={() => removeOpcion(pIdx, oIdx)}
                            className="h-10 w-10 text-rose-300 hover:text-rose-500 rounded-xl opacity-0 group-hover/opcion:opacity-100 transition-opacity"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                    <Button 
                      variant="ghost" 
                      onClick={() => addOpcion(pIdx)}
                      className="text-primary font-black text-xs gap-2 hover:bg-primary/5 rounded-2xl px-6 py-4 flex items-center"
                    >
                      <Plus className="h-4 w-4" /> Añadir Alternativa
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>

          <Button 
            onClick={addPregunta} 
            className="w-full py-10 rounded-[2.5rem] border-2 border-dashed border-primary/20 bg-primary/5 text-primary hover:bg-primary/10 transition-all flex flex-col gap-2 font-black"
          >
            <PlusCircle className="h-8 w-8" />
            <span>AGREGAR OTRA PREGUNTA</span>
          </Button>
        </div>
      </div>
    </div>
  )
}
