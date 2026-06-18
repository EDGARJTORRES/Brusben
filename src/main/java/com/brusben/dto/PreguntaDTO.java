package com.brusben.dto;

import java.util.List;

public class PreguntaDTO {
    private Integer idPregunta;
    private String textoPregunta;
    private Integer puntos;
    private String tipoPregunta;
    private String imagenUrl;
    private List<OpcionDTO> opciones;

    public PreguntaDTO() {
    }

    public PreguntaDTO(Integer idPregunta, String textoPregunta, Integer puntos, String tipoPregunta, String imagenUrl,
            List<OpcionDTO> opciones) {
        this.idPregunta = idPregunta;
        this.textoPregunta = textoPregunta;
        this.puntos = puntos;
        this.tipoPregunta = tipoPregunta;
        this.imagenUrl = imagenUrl;
        this.opciones = opciones;
    }

    public Integer getIdPregunta() {
        return idPregunta;
    }

    public void setIdPregunta(Integer idPregunta) {
        this.idPregunta = idPregunta;
    }

    public String getTextoPregunta() {
        return textoPregunta;
    }

    public void setTextoPregunta(String textoPregunta) {
        this.textoPregunta = textoPregunta;
    }

    public Integer getPuntos() {
        return puntos;
    }

    public void setPuntos(Integer puntos) {
        this.puntos = puntos;
    }

    public String getTipoPregunta() {
        return tipoPregunta;
    }

    public void setTipoPregunta(String tipoPregunta) {
        this.tipoPregunta = tipoPregunta;
    }

    public String getImagenUrl() {
        return imagenUrl;
    }

    public void setImagenUrl(String imagenUrl) {
        this.imagenUrl = imagenUrl;
    }

    public List<OpcionDTO> getOpciones() {
        return opciones;
    }

    public void setOpciones(List<OpcionDTO> opciones) {
        this.opciones = opciones;
    }
}
