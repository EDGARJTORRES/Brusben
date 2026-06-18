package com.brusben.service;

import com.brusben.dto.ControlAcademicoDTO;
import com.brusben.entity.*;
import com.brusben.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;

@Service
public class ControlAcademicoService {

    @Autowired
    private PagoRepository pagoRepo;

    @Autowired
    private IntentoEvaluacionRepository intentoRepo;

    @Autowired
    private EvaluacionRepository evaluacionRepo;

    @Autowired
    private ModuloRepository moduloRepo;

    @Transactional(readOnly = true)
    public List<ControlAcademicoDTO> obtenerReporteGeneral() {

        // Inscripciones reales = pagos confirmados
        List<Pago> pagados = pagoRepo.findAllPagados();

        // Deduplicar por (idUsuario, idCurso) — un alumno puede tener varios pagos
        Map<String, Pago> inscritos = new LinkedHashMap<>();
        for (Pago p : pagados) {
            if (p.getUsuario() == null || p.getCurso() == null)
                continue;
            String key = p.getUsuario().getIdUsuario() + "_" + p.getCurso().getIdCurso();
            inscritos.putIfAbsent(key, p);
        }

        // Caché de evaluaciones por curso para no repetir queries
        Map<Integer, List<Evaluacion>> evsPorCurso = new HashMap<>();

        List<ControlAcademicoDTO> reporte = new ArrayList<>();

        for (Pago p : inscritos.values()) {
            try {
                Usuario usuario = p.getUsuario();
                Curso curso = p.getCurso();

                // --- Evaluaciones del curso ---
                List<Evaluacion> evsDelCurso = evsPorCurso.computeIfAbsent(
                        curso.getIdCurso(), idC -> {
                            List<Modulo> modulos = moduloRepo.findByCursoIdCursoOrderByOrdenAsc(idC);
                            List<Evaluacion> all = new ArrayList<>();
                            for (Modulo m : modulos) {
                                List<Evaluacion> ev = evaluacionRepo.findByModuloIdModulo(m.getIdModulo());
                                if (ev != null)
                                    all.addAll(ev);
                            }
                            return all;
                        });

                // --- Intentos del estudiante ---
                List<IntentoEvaluacion> intentosUsuario = intentoRepo.findByUsuario_IdUsuario(usuario.getIdUsuario());

                Set<Integer> idsEvCurso = evsDelCurso.stream()
                        .map(Evaluacion::getIdEvaluacion)
                        .collect(Collectors.toSet());

                List<IntentoEvaluacion> intentosCurso = intentosUsuario.stream()
                        .filter(i -> i.getEvaluacion() != null
                                && idsEvCurso.contains(i.getEvaluacion().getIdEvaluacion()))
                        .collect(Collectors.toList());

                // Promedio: mejor nota por cada evaluación del curso (Normalizada a escala
                // 0-20)
                double sumaPorcentajes = 0;
                int completadas = 0;

                for (Evaluacion ev : evsDelCurso) {
                    double maxPuntos = 0;
                    if (ev.getPreguntas() != null) {
                        for (Pregunta pre : ev.getPreguntas()) {
                            if (pre.getPuntos() != null) {
                                maxPuntos += pre.getPuntos().doubleValue();
                            }
                        }
                    }

                    if (maxPuntos <= 0)
                        continue;

                    double maxNotaIntento = intentosCurso.stream()
                            .filter(i -> i.getEvaluacion().getIdEvaluacion().equals(ev.getIdEvaluacion()))
                            .filter(i -> i.getNota() != null)
                            .mapToDouble(IntentoEvaluacion::getNota)
                            .max().orElse(-1);

                    if (maxNotaIntento >= 0) {
                        // Normalizamos a base 20 y sumamos
                        sumaPorcentajes += (maxNotaIntento / maxPuntos) * 20;
                        completadas++;
                    }
                }

                ControlAcademicoDTO dto = new ControlAcademicoDTO();
                dto.setIdUsuario(usuario.getIdUsuario());
                dto.setIdCurso(curso.getIdCurso());
                dto.setNombreEstudiante(usuario.getNombres());
                dto.setNombreCurso(curso.getTitulo());
                dto.setTotalEvaluaciones(evsDelCurso.size());
                dto.setEvaluacionesCompletadas(completadas);

                // El promedio se divide entre el TOTAL de evaluaciones del curso
                double promedioFinal = evsDelCurso.isEmpty() ? 0.0 : sumaPorcentajes / evsDelCurso.size();
                dto.setPromedioNotas(promedioFinal);

                // El certificado solo se puede generar si:
                // 1. Ha completado todas las evaluaciones.
                // 2. El promedio es mayor o igual a 11.
                boolean todasCompletas = evsDelCurso.size() > 0 && completadas >= evsDelCurso.size();
                boolean aprobadoOriginal = promedioFinal >= 11.0;

                if (todasCompletas && aprobadoOriginal) {
                    dto.setEstadoProgreso("COMPLETADO");
                } else if (todasCompletas && !aprobadoOriginal) {
                    dto.setEstadoProgreso("DESAPROBADO");
                } else {
                    dto.setEstadoProgreso("EN_PROGRESO");
                }

                reporte.add(dto);

            } catch (Exception e) {
                System.err.println("[ControlAcademico] Error en pago id="
                        + p.getIdPago() + ": " + e.getMessage());
            }
        }

        return reporte;
    }
}
