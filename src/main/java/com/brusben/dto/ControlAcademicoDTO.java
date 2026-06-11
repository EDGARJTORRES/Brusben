package com.brusben.dto;

public class ControlAcademicoDTO {

    private Integer idUsuario;
    private Integer idCurso;

    private String nombreEstudiante;
    private String nombreCurso;

    private Integer totalEvaluaciones;
    private Integer evaluacionesCompletadas;

    private Double promedioNotas;

    private String estadoProgreso;

    public ControlAcademicoDTO() {
    }

    public Integer getIdUsuario() {
        return idUsuario;
    }

    public void setIdUsuario(Integer idUsuario) {
        this.idUsuario = idUsuario;
    }

    public Integer getIdCurso() {
        return idCurso;
    }

    public void setIdCurso(Integer idCurso) {
        this.idCurso = idCurso;
    }

    public String getNombreEstudiante() {
        return nombreEstudiante;
    }

    public void setNombreEstudiante(String nombreEstudiante) {
        this.nombreEstudiante = nombreEstudiante;
    }

    public String getNombreCurso() {
        return nombreCurso;
    }

    public void setNombreCurso(String nombreCurso) {
        this.nombreCurso = nombreCurso;
    }

    public Integer getTotalEvaluaciones() {
        return totalEvaluaciones;
    }

    public void setTotalEvaluaciones(Integer totalEvaluaciones) {
        this.totalEvaluaciones = totalEvaluaciones;
    }

    public Integer getEvaluacionesCompletadas() {
        return evaluacionesCompletadas;
    }

    public void setEvaluacionesCompletadas(Integer evaluacionesCompletadas) {
        this.evaluacionesCompletadas = evaluacionesCompletadas;
    }

    public Double getPromedioNotas() {
        return promedioNotas;
    }

    public void setPromedioNotas(Double promedioNotas) {
        this.promedioNotas = promedioNotas;
    }

    public String getEstadoProgreso() {
        return estadoProgreso;
    }

    public void setEstadoProgreso(String estadoProgreso) {
        this.estadoProgreso = estadoProgreso;
    }
}