package com.brusben.dto;

import java.util.List;
import java.util.Map;

public class CalificacionCursoDTO {


    private Integer idCurso;
    private String titulo;

    // Para admin
    private List<EstudianteCalificacionDTO> estudiantes;

    // Para admin
    private List<EvaluacionColDTO> evaluaciones;

    // Para estudiante
    private Map<String, Double> notas;

    public CalificacionCursoDTO() {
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

    public List<EstudianteCalificacionDTO> getEstudiantes() {
        return estudiantes;
    }

    public void setEstudiantes(List<EstudianteCalificacionDTO> estudiantes) {
        this.estudiantes = estudiantes;
    }

    public List<EvaluacionColDTO> getEvaluaciones() {
        return evaluaciones;
    }

    public void setEvaluaciones(List<EvaluacionColDTO> evaluaciones) {
        this.evaluaciones = evaluaciones;
    }

    public Map<String, Double> getNotas() {
        return notas;
    }

    public void setNotas(Map<String, Double> notas) {
        this.notas = notas;
    }
}

