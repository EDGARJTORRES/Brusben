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

    /**
     * Para cada combinación única (estudiante × curso) con pago PAGADO,
     * calcula cuántas evaluaciones tiene el curso, cuántas ha completado
     * el estudiante y su promedio de mejor nota por evaluación.
     */
    @Transactional(readOnly = true)
    public List<ControlAcademicoDTO> obtenerReporteGeneral() {

        // Inscripciones reales = pagos confirmados
        List<Pago> pagados = pagoRepo.findAllPagados();

        // Deduplicar por (idUsuario, idCurso) — un alumno puede tener varios pagos
        Map<String, Pago> inscritos = new LinkedHashMap<>();
        for (Pago p : pagados) {
            if (p.getUsuario() == null || p.getCurso() == null) continue;
            String key = p.getUsuario().getIdUsuario() + "_" + p.getCurso().getIdCurso();
            inscritos.putIfAbsent(key, p);
        }

        // Caché de evaluaciones por curso para no repetir queries
        Map<Integer, List<Evaluacion>> evsPorCurso = new HashMap<>();

        List<ControlAcademicoDTO> reporte = new ArrayList<>();

        for (Pago p : inscritos.values()) {
            try {
                Usuario  usuario = p.getUsuario();
                Curso    curso   = p.getCurso();

                // --- Evaluaciones del curso ---
                List<Evaluacion> evsDelCurso = evsPorCurso.computeIfAbsent(
                    curso.getIdCurso(), idC -> {
                        List<Modulo> modulos = moduloRepo.findByCursoIdCursoOrderByOrdenAsc(idC);
                        List<Evaluacion> all = new ArrayList<>();
                        for (Modulo m : modulos) {
                            List<Evaluacion> ev = evaluacionRepo.findByModuloIdModulo(m.getIdModulo());
                            if (ev != null) all.addAll(ev);
                        }
                        return all;
                    }
                );

                // --- Intentos del estudiante ---
                List<IntentoEvaluacion> intentosUsuario =
                    intentoRepo.findByUsuario_IdUsuario(usuario.getIdUsuario());

                Set<Integer> idsEvCurso = evsDelCurso.stream()
                    .map(Evaluacion::getIdEvaluacion)
                    .collect(Collectors.toSet());

                List<IntentoEvaluacion> intentosCurso = intentosUsuario.stream()
                    .filter(i -> i.getEvaluacion() != null
                              && idsEvCurso.contains(i.getEvaluacion().getIdEvaluacion()))
                    .collect(Collectors.toList());

                // Evaluaciones únicas intentadas al menos una vez
                long completadas = intentosCurso.stream()
                    .map(i -> i.getEvaluacion().getIdEvaluacion())
                    .distinct().count();

                // Promedio: mejor nota por cada evaluación completada
                double sumaNotas = 0;
                int    countConNota = 0;
                for (Integer idEv : idsEvCurso) {
                    double mejor = intentosCurso.stream()
                        .filter(i -> i.getEvaluacion().getIdEvaluacion().equals(idEv))
                        .filter(i -> i.getNota() != null)
                        .mapToDouble(IntentoEvaluacion::getNota)
                        .max().orElse(-1);
                    if (mejor >= 0) { sumaNotas += mejor; countConNota++; }
                }

                ControlAcademicoDTO dto = new ControlAcademicoDTO();
                dto.setIdUsuario(usuario.getIdUsuario());
                dto.setIdCurso(curso.getIdCurso());
                dto.setNombreEstudiante(usuario.getNombres());
                dto.setNombreCurso(curso.getTitulo());
                dto.setTotalEvaluaciones(evsDelCurso.size());
                dto.setEvaluacionesCompletadas((int) completadas);
                dto.setPromedioNotas(countConNota > 0 ? sumaNotas / countConNota : 0.0);

                boolean completo = evsDelCurso.size() > 0
                    && completadas >= evsDelCurso.size();
                dto.setEstadoProgreso(completo ? "COMPLETADO" : "EN_PROGRESO");

                reporte.add(dto);

            } catch (Exception e) {
                System.err.println("[ControlAcademico] Error en pago id="
                    + p.getIdPago() + ": " + e.getMessage());
            }
        }

        return reporte;
    }
}
