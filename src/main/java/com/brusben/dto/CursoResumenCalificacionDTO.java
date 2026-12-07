package com.brusben.dto;

public class CursoResumenCalificacionDTO {

    private Integer idCurso;
    private String titulo;
    private Integer totalEvaluaciones;

    public CursoResumenCalificacionDTO() {
    }

    public Integer getIdCurso() {
        return idCurso;
    }

    public void setIdCurso(Integer idCurso) {
        this.idCurso = idCurso;
    }

    public String getTitulo() {
        return titulo;
    }

    public void setTitulo(String titulo) {
        this.titulo = titulo;
    }

    public Integer getTotalEvaluaciones() {
        return totalEvaluaciones;
    }

    public void setTotalEvaluaciones(Integer totalEvaluaciones) {
        this.totalEvaluaciones = totalEvaluaciones;
    }
}

