package com.brusben.service;

import com.brusben.dto.SubmitEvaluacionDTO;
import com.brusben.entity.*;
import com.brusben.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class IntentoEvaluacionService {

    @Autowired
    private IntentoEvaluacionRepository repo;

    @Autowired
    private EvaluacionRepository evaluacionRepo;

    @Autowired
    private UsuarioRepository usuarioRepo;

    @Autowired
    private PreguntaRepository preguntaRepo;

    @Autowired
    private OpcionRepository opcionRepo;

    @Autowired
    private AlternativaRepository alternativaRepo;

    @Autowired
    private RespuestaEstudianteRepository respuestaRepo;

    @Autowired
    private EstudianteRepository estudianteRepo;

    @Autowired
    private ModuloRepository moduloRepo;

    public List<IntentoEvaluacion> getIntentosByUsuario(Integer idUsuario) {
        return repo.findByUsuario_IdUsuario(idUsuario);
    }

    public List<IntentoEvaluacion> getIntentosUsuarioEvaluacion(Integer idEvaluacion, Integer idUsuario) {
        return repo.findByEvaluacion_IdEvaluacionAndUsuario_IdUsuario(idEvaluacion, idUsuario);
    }

    @Transactional
    public IntentoEvaluacion registrarIntento(SubmitEvaluacionDTO dto) {
        Integer idEvaluacion = dto.getIdEvaluacion();
        Integer idUsuario = dto.getIdUsuario();

        // 1. Verificar límite de intentos (máx 3)
        List<IntentoEvaluacion> intentosPrevios = repo.findByEvaluacion_IdEvaluacionAndUsuario_IdUsuario(idEvaluacion,
                idUsuario);
        if (intentosPrevios.size() >= 3) {
            throw new RuntimeException("Has alcanzado el límite de 3 intentos para esta evaluación.");
        }

        // 2. Cargar evaluación y usuario
        Evaluacion evaluacion = evaluacionRepo.findById(idEvaluacion)
                .orElseThrow(() -> new RuntimeException("Evaluación no encontrada"));
        Usuario usuario = usuarioRepo.findById(idUsuario)
                .orElseThrow(() -> new RuntimeException("Usuario no encontrado"));

        // 2.5 Verificar secuencia: Debe haber completado las evaluaciones anteriores
        // del curso
        if (evaluacion.getModulo() != null && evaluacion.getModulo().getCurso() != null) {
            Integer idCurso = evaluacion.getModulo().getCurso().getIdCurso();
            // Obtener todas las evaluaciones del curso ordenadas por módulo y ID
            List<Modulo> modulos = moduloRepo.findByCursoIdCursoOrderByOrdenAsc(idCurso);
            java.util.List<Evaluacion> evsOrdenadas = new java.util.ArrayList<>();
            for (Modulo m : modulos) {
                List<Evaluacion> evsModulo = evaluacionRepo.findByModuloIdModulo(m.getIdModulo());
                if (evsModulo != null && !evsModulo.isEmpty()) {
                    // Creamos una nueva lista para evitar problemas con listas inmutables de
                    // Hibernate
                    java.util.List<Evaluacion> modifiableEvs = new java.util.ArrayList<>(evsModulo);
                    modifiableEvs.sort((a, b) -> a.getIdEvaluacion().compareTo(b.getIdEvaluacion()));
                    evsOrdenadas.addAll(modifiableEvs);
                }
            }

            // Encontrar la posición de la evaluación actual
            int currentIdx = -1;
            for (int i = 0; i < evsOrdenadas.size(); i++) {
                if (evsOrdenadas.get(i).getIdEvaluacion().equals(idEvaluacion)) {
                    currentIdx = i;
                    break;
                }
            }

            // Verificar si todas las anteriores tienen al menos un intento
            if (currentIdx > 0) {
                for (int i = 0; i < currentIdx; i++) {
                    Evaluacion anterior = evsOrdenadas.get(i);
                    List<IntentoEvaluacion> intentosAnterior = repo.findByEvaluacion_IdEvaluacionAndUsuario_IdUsuario(
                            anterior.getIdEvaluacion(), idUsuario);

                    if (intentosAnterior.isEmpty()) {
                        throw new RuntimeException("Debes completar la evaluación anterior '" + anterior.getTitulo()
                                + "' antes de rendir esta.");
                    }
                }
            }
        }

        // 3. Calcular nota en el servidor
        double nota = 0;
        if (dto.getRespuestas() != null) {
            Map<Integer, List<SubmitEvaluacionDTO.RespuestaItemDTO>> respuestasPorPregunta = dto.getRespuestas()
                    .stream().collect(Collectors.groupingBy(SubmitEvaluacionDTO.RespuestaItemDTO::getIdPregunta));

            for (Map.Entry<Integer, List<SubmitEvaluacionDTO.RespuestaItemDTO>> entry : respuestasPorPregunta
                    .entrySet()) {
                Integer idPregunta = entry.getKey();
                List<SubmitEvaluacionDTO.RespuestaItemDTO> items = entry.getValue();
                Pregunta pregunta = preguntaRepo.findById(idPregunta).orElse(null);

                if (pregunta == null || pregunta.getPuntos() == null)
                    continue;

                if ("unir".equals(pregunta.getTipoPregunta())) {
                    List<Opcion> opcionesPregunta = opcionRepo.findByPregunta_IdPreguntaOrderByIdOpcionAsc(idPregunta);
                    if (opcionesPregunta.isEmpty())
                        continue;

                    double puntosPorPar = pregunta.getPuntos().doubleValue() / opcionesPregunta.size();

                    // El frontend envía idOpcion para cada par correctamente unido.
                    // Filtramos solo los IDs que pertenecen a esta pregunta y son únicos.
                    long matchesCorrectos = items.stream()
                            .map(SubmitEvaluacionDTO.RespuestaItemDTO::getIdOpcion)
                            .filter(idOp -> opcionesPregunta.stream().anyMatch(o -> o.getIdOpcion().equals(idOp)))
                            .distinct()
                            .count();

                    nota += matchesCorrectos * puntosPorPar;
                } else {
                    // Para marcar o imagen
                    for (SubmitEvaluacionDTO.RespuestaItemDTO item : items) {
                        Opcion opcion = opcionRepo.findById(item.getIdOpcion()).orElse(null);
                        if (opcion != null && Boolean.TRUE.equals(opcion.getEsCorrecta())) {
                            nota += pregunta.getPuntos();
                            break;
                        }
                    }
                }
            }
        }

        // 4. Guardar el intento
        IntentoEvaluacion nuevo = new IntentoEvaluacion();
        nuevo.setEvaluacion(evaluacion);
        nuevo.setUsuario(usuario);
        nuevo.setNota(nota);
        IntentoEvaluacion guardado = repo.save(nuevo);

        // 5. Guardar cada respuesta individual en respuestas_estudiantes
        if (dto.getRespuestas() != null) {
            Estudiante estudiante = estudianteRepo.findByEmail(usuario.getEmail()).orElse(null);

            for (SubmitEvaluacionDTO.RespuestaItemDTO item : dto.getRespuestas()) {
                Pregunta pregunta = preguntaRepo.findById(item.getIdPregunta()).orElse(null);
                Opcion opcion = opcionRepo.findById(item.getIdOpcion()).orElse(null);

                if (pregunta == null || opcion == null || estudiante == null)
                    continue;

                List<Opcion> opcionesPregunta = opcionRepo
                        .findByPregunta_IdPreguntaOrderByIdOpcionAsc(item.getIdPregunta());

                List<Alternativa> alternativasPregunta = alternativaRepo
                        .findByPregunta_IdPreguntaOrderByIdAlternativaAsc(item.getIdPregunta());

                int idx = -1;
                for (int i = 0; i < opcionesPregunta.size(); i++) {
                    if (opcionesPregunta.get(i).getIdOpcion().equals(item.getIdOpcion())) {
                        idx = i;
                        break;
                    }
                }

                Alternativa alternativa = (idx >= 0 && idx < alternativasPregunta.size())
                        ? alternativasPregunta.get(idx)
                        : (!alternativasPregunta.isEmpty() ? alternativasPregunta.get(0) : null);

                if (alternativa == null)
                    continue;

                RespuestaEstudiante respuesta = new RespuestaEstudiante();
                respuesta.setIntento(guardado);
                respuesta.setEstudiante(estudiante);
                respuesta.setEvaluacion(evaluacion);
                respuesta.setPregunta(pregunta);
                respuesta.setOpcionSeleccionada(opcion);
                respuesta.setAlternativa(alternativa);
                respuestaRepo.save(respuesta);
            }
        }

        return guardado;
    }
}
