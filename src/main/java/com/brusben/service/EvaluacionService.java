package com.brusben.service;

import com.brusben.dto.EvaluacionDTO;
import com.brusben.dto.OpcionDTO;
import com.brusben.dto.PreguntaDTO;
import com.brusben.entity.Evaluacion;
import com.brusben.entity.Modulo;
import com.brusben.entity.Opcion;
import com.brusben.entity.Pregunta;
import com.brusben.repository.EvaluacionRepository;
import com.brusben.repository.ModuloRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class EvaluacionService {

    @Autowired
    private EvaluacionRepository evaluacionRepository;

    @Autowired
    private ModuloRepository moduloRepository;

    public List<EvaluacionDTO> getByModulo(Integer idModulo) {
        return evaluacionRepository.findByModuloIdModulo(idModulo)
                .stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    public EvaluacionDTO getById(Integer id) {
        return evaluacionRepository.findById(id)
                .map(this::convertToDTO)
                .orElse(null);
    }

    @Transactional
    public EvaluacionDTO save(EvaluacionDTO dto) {
        Modulo modulo = moduloRepository.findById(dto.getIdModulo())
                .orElseThrow(() -> new RuntimeException("Modulo no encontrado"));

        Evaluacion evaluacion;
        if (dto.getIdEvaluacion() != null) {
            evaluacion = evaluacionRepository.findById(dto.getIdEvaluacion())
                    .orElse(new Evaluacion());
        } else {
            evaluacion = new Evaluacion();
        }

        evaluacion.setModulo(modulo);
        evaluacion.setTitulo(dto.getTitulo());
        evaluacion.setDescripcion(dto.getDescripcion());

        // Manejo de preguntas y opciones (CascadeType.ALL se encarga de guardar)
        if (evaluacion.getPreguntas() != null) {
            evaluacion.getPreguntas().clear();
        } else {
            evaluacion.setPreguntas(new ArrayList<>());
        }

        if (dto.getPreguntas() != null) {
            for (PreguntaDTO pDto : dto.getPreguntas()) {
                Pregunta p = new Pregunta();
                p.setTextoPregunta(pDto.getTextoPregunta());
                p.setPuntos(pDto.getPuntos());
                p.setTipoPregunta(pDto.getTipoPregunta());
                p.setImagenUrl(pDto.getImagenUrl());
                p.setEvaluacion(evaluacion);

                List<Opcion> opciones = new ArrayList<>();
                if (pDto.getOpciones() != null) {
                    for (OpcionDTO oDto : pDto.getOpciones()) {
                        Opcion o = new Opcion();
                        o.setTextoOpcion(oDto.getTextoOpcion());
                        o.setEsCorrecta(oDto.getEsCorrecta());
                        o.setTextoUnir(oDto.getTextoUnir());
                        o.setPregunta(p);
                        opciones.add(o);
                    }
                }
                p.setOpciones(opciones);
                evaluacion.getPreguntas().add(p);
            }
        }

        Evaluacion saved = evaluacionRepository.save(evaluacion);
        return convertToDTO(saved);
    }

    @Transactional
    public void delete(Integer id) {
        evaluacionRepository.deleteById(id);
    }

    private EvaluacionDTO convertToDTO(Evaluacion e) {
        List<PreguntaDTO> pDtos = e.getPreguntas().stream().map(p -> {
            List<OpcionDTO> oDtos = p.getOpciones().stream()
                    .map(o -> new OpcionDTO(o.getIdOpcion(), o.getTextoOpcion(), o.getEsCorrecta(), o.getTextoUnir()))
                    .collect(Collectors.toList());
            return new PreguntaDTO(p.getIdPregunta(), p.getTextoPregunta(), p.getPuntos(), p.getTipoPregunta(),
                    p.getImagenUrl(), oDtos);
        }).collect(Collectors.toList());

        return new EvaluacionDTO(e.getIdEvaluacion(), e.getModulo().getIdModulo(), e.getTitulo(), e.getDescripcion(),
                pDtos);
    }
}
