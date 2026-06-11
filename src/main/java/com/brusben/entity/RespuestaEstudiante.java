package com.brusben.entity;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "respuestas_estudiantes", schema = "sc_sistema")
@JsonIgnoreProperties({ "hibernateLazyInitializer", "handler" })
public class RespuestaEstudiante {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_respuesta")
    private Integer idRespuesta;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "id_intento", nullable = false)
    @JsonIgnoreProperties({ "hibernateLazyInitializer", "handler" })
    private IntentoEvaluacion intento;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "id_estudiante", nullable = false)
    @JsonIgnoreProperties({ "hibernateLazyInitializer", "handler" })
    private Estudiante estudiante;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "id_evaluacion", nullable = false)
    @JsonIgnoreProperties({ "hibernateLazyInitializer", "handler" })
    private Evaluacion evaluacion;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "id_pregunta", nullable = false)
    @JsonIgnoreProperties({ "hibernateLazyInitializer", "handler" })
    private Pregunta pregunta;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "id_opcion", nullable = false)
    @JsonIgnoreProperties({ "hibernateLazyInitializer", "handler" })
    private Opcion opcionSeleccionada;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "id_alternativa", nullable = false)
    @JsonIgnoreProperties({ "hibernateLazyInitializer", "handler" })
    private Alternativa alternativa;

    @Column(name = "fecha")
    private LocalDateTime fecha = LocalDateTime.now();

    public RespuestaEstudiante() {}

    public Integer getIdRespuesta() { return idRespuesta; }
    public void setIdRespuesta(Integer idRespuesta) { this.idRespuesta = idRespuesta; }

    public IntentoEvaluacion getIntento() { return intento; }
    public void setIntento(IntentoEvaluacion intento) { this.intento = intento; }

    public Estudiante getEstudiante() { return estudiante; }
    public void setEstudiante(Estudiante estudiante) { this.estudiante = estudiante; }

    public Evaluacion getEvaluacion() { return evaluacion; }
    public void setEvaluacion(Evaluacion evaluacion) { this.evaluacion = evaluacion; }

    public Pregunta getPregunta() { return pregunta; }
    public void setPregunta(Pregunta pregunta) { this.pregunta = pregunta; }

    public Opcion getOpcionSeleccionada() { return opcionSeleccionada; }
    public void setOpcionSeleccionada(Opcion opcionSeleccionada) { this.opcionSeleccionada = opcionSeleccionada; }

    public Alternativa getAlternativa() { return alternativa; }
    public void setAlternativa(Alternativa alternativa) { this.alternativa = alternativa; }

    public LocalDateTime getFecha() { return fecha; }
    public void setFecha(LocalDateTime fecha) { this.fecha = fecha; }
}
