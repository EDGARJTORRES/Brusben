package com.brusben.dto;

import java.util.Map;

public class EstudianteCalificacionDTO {

    private Integer idUsuario;
    private String nombres;
    private String email;

    // key = `${idModulo}:${idEvaluacion}`
    private Map<String, Double> notas;

    public EstudianteCalificacionDTO() {
    }

    public Integer getIdUsuario() {
        return idUsuario;
    }

    public void setIdUsuario(Integer idUsuario) {
        this.idUsuario = idUsuario;
    }

    public String getNombres() {
        return nombres;
    }

    public void setNombres(String nombres) {
        this.nombres = nombres;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public Map<String, Double> getNotas() {
        return notas;
    }

    public void setNotas(Map<String, Double> notas) {
        this.notas = notas;
    }
}

