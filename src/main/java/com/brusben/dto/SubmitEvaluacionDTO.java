package com.brusben.dto;

import java.util.List;

public class SubmitEvaluacionDTO {

    private Integer idEvaluacion;
    private Integer idUsuario;
    // Cada entrada: { idPregunta, idOpcion }
    private List<RespuestaItemDTO> respuestas;

    public Integer getIdEvaluacion() { return idEvaluacion; }
    public void setIdEvaluacion(Integer idEvaluacion) { this.idEvaluacion = idEvaluacion; }

    public Integer getIdUsuario() { return idUsuario; }
    public void setIdUsuario(Integer idUsuario) { this.idUsuario = idUsuario; }

    public List<RespuestaItemDTO> getRespuestas() { return respuestas; }
    public void setRespuestas(List<RespuestaItemDTO> respuestas) { this.respuestas = respuestas; }

    public static class RespuestaItemDTO {
        private Integer idPregunta;
        private Integer idOpcion;

        public Integer getIdPregunta() { return idPregunta; }
        public void setIdPregunta(Integer idPregunta) { this.idPregunta = idPregunta; }

        public Integer getIdOpcion() { return idOpcion; }
        public void setIdOpcion(Integer idOpcion) { this.idOpcion = idOpcion; }
    }
}
