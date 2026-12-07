package com.brusben.dto;

public class EvaluacionColDTO {

    private Integer idModulo;
    private Integer idEvaluacion;
    private String titulo;
    private String key;

    public EvaluacionColDTO() {
    }

    public Integer getIdModulo() {
        return idModulo;
    }

    public void setIdModulo(Integer idModulo) {
        this.idModulo = idModulo;
    }

    public Integer getIdEvaluacion() {
        return idEvaluacion;
    }


    public void setIdEvaluacion(Integer idEvaluacion) {
        this.idEvaluacion = idEvaluacion;
    }

    public String getTitulo() {
        return titulo;
    }

    public void setTitulo(String titulo) {
        this.titulo = titulo;
    }

    public String getKey() {
        return key;
    }

    public void setKey(String key) {
        this.key = key;
    }
}

