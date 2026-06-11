package com.brusben.dto;

import java.util.List;

public class EvaluacionDTO {
    private Integer idEvaluacion;
    private Integer idModulo;
    private String titulo;
    private String descripcion;
    private List<PreguntaDTO> preguntas;

    public EvaluacionDTO() {
    }

    public EvaluacionDTO(Integer idEvaluacion, Integer idModulo, String titulo, String descripcion,
            List<PreguntaDTO> preguntas) {
        this.idEvaluacion = idEvaluacion;
        this.idModulo = idModulo;
        this.titulo = titulo;
        this.descripcion = descripcion;
        this.preguntas = preguntas;
    }

    public Integer getIdEvaluacion() {
        return idEvaluacion;
    }

    public void setIdEvaluacion(Integer idEvaluacion) {
        this.idEvaluacion = idEvaluacion;
    }

    public Integer getIdModulo() {
        return idModulo;
    }

    public void setIdModulo(Integer idModulo) {
        this.idModulo = idModulo;
    }

    public String getTitulo() {
        return titulo;
    }

    public void setTitulo(String titulo) {
        this.titulo = titulo;
    }

    public String getDescripcion() {
        return descripcion;
    }

    public void setDescripcion(String descripcion) {
        this.descripcion = descripcion;
    }

    public List<PreguntaDTO> getPreguntas() {
        return preguntas;
    }

    public void setPreguntas(List<PreguntaDTO> preguntas) {
        this.preguntas = preguntas;
    }
}
