package com.brusben.entity;

import com.fasterxml.jackson.annotation.JsonBackReference;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;

@Entity
@Table(name = "opciones", schema = "sc_sistema")
@JsonIgnoreProperties({ "hibernateLazyInitializer", "handler" })
public class Opcion {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_opcion")
    private Integer idOpcion;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "id_pregunta", nullable = false)
    @JsonBackReference
    private Pregunta pregunta;

    @Column(name = "texto_opcion", nullable = false, columnDefinition = "TEXT")
    private String textoOpcion;

    @Column(name = "es_correcta")
    private Boolean esCorrecta = false;

    @Column(name = "texto_unir", columnDefinition = "TEXT")
    private String textoUnir;

    public Opcion() {
    }

    public Integer getIdOpcion() {
        return idOpcion;
    }

    public void setIdOpcion(Integer idOpcion) {
        this.idOpcion = idOpcion;
    }

    public Pregunta getPregunta() {
        return pregunta;
    }

    public void setPregunta(Pregunta pregunta) {
        this.pregunta = pregunta;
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
