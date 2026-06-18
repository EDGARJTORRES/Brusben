package com.brusben.dto;

public class OpcionDTO {
    private Integer idOpcion;
    private String textoOpcion;
    private Boolean esCorrecta;
    private String textoUnir;

    public OpcionDTO() {
    }

    public OpcionDTO(Integer idOpcion, String textoOpcion, Boolean esCorrecta, String textoUnir) {
        this.idOpcion = idOpcion;
        this.textoOpcion = textoOpcion;
        this.esCorrecta = esCorrecta;
        this.textoUnir = textoUnir;
    }

    public Integer getIdOpcion() {
        return idOpcion;
    }

    public void setIdOpcion(Integer idOpcion) {
        this.idOpcion = idOpcion;
    }

    public String getTextoOpcion() {
        return textoOpcion;
    }

    public void setTextoOpcion(String textoOpcion) {
        this.textoOpcion = textoOpcion;
    }

    public Boolean getEsCorrecta() {
        return esCorrecta;
    }

    public void setEsCorrecta(Boolean esCorrecta) {
        this.esCorrecta = esCorrecta;
    }

    public String getTextoUnir() {
        return textoUnir;
    }

    public void setTextoUnir(String textoUnir) {
        this.textoUnir = textoUnir;
    }
}
