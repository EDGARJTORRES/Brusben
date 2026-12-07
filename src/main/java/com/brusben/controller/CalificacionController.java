package com.brusben.controller;

import com.brusben.dto.CalificacionCursoDTO;
import com.brusben.dto.CursoResumenCalificacionDTO;

import com.brusben.dto.EvaluacionColDTO;
import com.brusben.dto.EstudianteCalificacionDTO;
import com.brusben.entity.*;
import com.brusben.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.*;
import java.util.stream.Collectors;



@RestController
@RequestMapping("/api/calificaciones")
@CrossOrigin(origins = "*")
public class CalificacionController {

    @Autowired
    private CursoRepository cursoRepository;

    @Autowired
    private MatriculaRepository matriculaRepository;

    @Autowired
    private PagoRepository pagoRepository;

    @Autowired
    private IntentoEvaluacionRepository intentoEvaluacionRepository;


    @Autowired
    private EvaluacionRepository evaluacionRepository;

    @Autowired
    private ModuloRepository moduloRepository;

    @GetMapping("/cursos")
    public ResponseEntity<List<CursoResumenCalificacionDTO>> cursosGlobal() {


        List<Pago> pagados = pagoRepository.findAllPagados();

        // Deduplicar cursos que tengan estudiantes (al menos un pago PAGADO).
        Map<Integer, CursoResumenCalificacionDTO> map = new LinkedHashMap<>();
        for (Pago p : pagados) {
            if (p.getCurso() == null)
                continue;
            Curso c = p.getCurso();

            if (!map.containsKey(c.getIdCurso())) {
                CursoResumenCalificacionDTO cr = new CursoResumenCalificacionDTO();
                cr.setIdCurso(c.getIdCurso());
                cr.setTitulo(c.getTitulo());
                cr.setTotalEvaluaciones(0);
                map.put(c.getIdCurso(), cr);
            }
        }

        // totalEvaluaciones = cantidad total de evaluaciones del curso (sumando
        // evaluaciones de sus módulos)
        for (CursoResumenCalificacionDTO cr : map.values()) {
            List<Modulo> modulos = moduloRepository.findByCursoIdCursoOrderByOrdenAsc(cr.getIdCurso());
            int total = 0;
            for (Modulo mod : modulos) {
                List<Evaluacion> evs = evaluacionRepository.findByModuloIdModulo(mod.getIdModulo());
                if (evs != null)
                    total += evs.size();
            }
            cr.setTotalEvaluaciones(total);
        }

        return ResponseEntity.ok(new ArrayList<>(map.values()));
    }

    @GetMapping("/por-curso/{cursoId}")
    public ResponseEntity<CalificacionCursoDTO> porCurso(@PathVariable Integer cursoId) {

        // Admin: devuelve estudiantes del curso + columnas = evaluaciones del curso
        var cursoOpt = cursoRepository.findById(cursoId);
        if (cursoOpt.isEmpty())
            return ResponseEntity.notFound().build();

        // Estudiantes desde Control Académico (pagos pagados)
        // (evitar tabla antigua de Matriculas)
        List<Pago> pagosPagados = pagoRepository.findAllPagados().stream()
                .filter(p -> p.getCurso() != null && Objects.equals(p.getCurso().getIdCurso(), cursoId))
                .collect(Collectors.toList());

        // Crear payload base
        CalificacionCursoDTO dto = new CalificacionCursoDTO();

        dto.setIdCurso(cursoId);
        dto.setTitulo(cursoOpt.get().getTitulo());

        // Evaluaciones = todas las evaluaciones de los módulos del curso (ordenadas por
        // módulo. -> ordenAsc en DB)
        List<Modulo> modulos = moduloRepository.findByCursoIdCursoOrderByOrdenAsc(cursoId);
        List<EvaluacionColDTO> columnas = new ArrayList<>();

        for (Modulo mod : modulos) {
            List<Evaluacion> evs = evaluacionRepository.findByModuloIdModulo(mod.getIdModulo());
            if (evs == null)
                continue;
            evs.stream()
                    .sorted(Comparator.comparing(Evaluacion::getIdEvaluacion))
                    .forEach(ev -> {
                        EvaluacionColDTO col = new EvaluacionColDTO();
                        col.setIdModulo(mod.getIdModulo());
                        col.setIdEvaluacion(ev.getIdEvaluacion());
                        col.setTitulo(ev.getTitulo());
                        col.setKey(mod.getIdModulo() + ":" + ev.getIdEvaluacion());
                        columnas.add(col);
                    });
        }

        dto.setEvaluaciones(columnas);
        List<EstudianteCalificacionDTO> estudiantes = new ArrayList<>();

        for (Pago p : pagosPagados) {
            Usuario usuario = p.getUsuario();
            if (usuario == null)
                continue;

            // ✅ Evitar duplicados por usuario
            boolean existe = estudiantes.stream()
                    .anyMatch(x -> Objects.equals(x.getIdUsuario(), usuario.getIdUsuario()));
            if (existe)
                continue;

            EstudianteCalificacionDTO estDto = new EstudianteCalificacionDTO();
            estDto.setIdUsuario(usuario.getIdUsuario());
            estDto.setNombres(usuario.getNombres());      // ✅ De Usuario
            estDto.setEmail(usuario.getEmail());

            Map<String, Double> notas = new HashMap<>();
            for (EvaluacionColDTO col : columnas) {
                notas.put(col.getKey(), null);
            }

            // Por cada evaluación, sacar último intento
            for (EvaluacionColDTO col : columnas) {
                List<IntentoEvaluacion> intentos = intentoEvaluacionRepository
                        .findByEvaluacion_IdEvaluacionAndUsuario_IdUsuario(col.getIdEvaluacion(),
                                usuario.getIdUsuario());

                IntentoEvaluacion last = pickLast(intentos);
                notas.put(col.getKey(), last != null ? last.getNota() : null);
            }

            estDto.setNotas(notas);
            estudiantes.add(estDto);
        }

        dto.setEstudiantes(estudiantes);
        return ResponseEntity.ok(dto);
    }

    @GetMapping("/estudiante/{idUsuario}/cursos")
    public ResponseEntity<List<CursoResumenCalificacionDTO>> cursosEstudiante(@PathVariable Integer idUsuario) {

        List<Pago> pagados = pagoRepository.findAllPagados().stream()
                .filter(p -> p.getUsuario() != null && Objects.equals(p.getUsuario().getIdUsuario(), idUsuario))
                .collect(Collectors.toList());

        Map<Integer, CursoResumenCalificacionDTO> map = new LinkedHashMap<>();

        // Prioridad: pagos confirmados
        for (Pago p : pagados) {
            Curso c = p.getCurso();
            if (c == null)
                continue;
            if (!map.containsKey(c.getIdCurso())) {
                CursoResumenCalificacionDTO cr = new CursoResumenCalificacionDTO();
                cr.setIdCurso(c.getIdCurso());
                cr.setTitulo(c.getTitulo());
                cr.setTotalEvaluaciones(0);
                map.put(c.getIdCurso(), cr);
            }
        }

        // Fallback: si no hay pagos, usar matrículas antiguas
        if (map.isEmpty()) {
            List<Matricula> matriculas = matriculaRepository.findByUsuario_IdUsuario(idUsuario);
            for (Matricula m : matriculas) {
                Curso c = m.getCurso();
                if (c == null)
                    continue;
                if (!map.containsKey(c.getIdCurso())) {
                    CursoResumenCalificacionDTO cr = new CursoResumenCalificacionDTO();
                    cr.setIdCurso(c.getIdCurso());
                    cr.setTitulo(c.getTitulo());
                    cr.setTotalEvaluaciones(0);
                    map.put(c.getIdCurso(), cr);
                }
            }
        }

        for (CursoResumenCalificacionDTO cr : map.values()) {
            List<Modulo> modulos = moduloRepository.findByCursoIdCursoOrderByOrdenAsc(cr.getIdCurso());
            int total = 0;
            for (Modulo mod : modulos) {
                List<Evaluacion> evs = evaluacionRepository.findByModuloIdModulo(mod.getIdModulo());
                if (evs != null)
                    total += evs.size();
            }
            cr.setTotalEvaluaciones(total);
        }

        return ResponseEntity.ok(new ArrayList<>(map.values()));
    }

    @GetMapping("/estudiante/{idUsuario}/curso/{cursoId}")
    public ResponseEntity<CalificacionCursoDTO> cursoEstudiante(
            @PathVariable Integer idUsuario,
            @PathVariable Integer cursoId) {

        var cursoOpt = cursoRepository.findById(cursoId);
        if (cursoOpt.isEmpty())
            return ResponseEntity.notFound().build();

        // Columnas
        List<Modulo> modulos = moduloRepository.findByCursoIdCursoOrderByOrdenAsc(cursoId);
        List<EvaluacionColDTO> columnas = new ArrayList<>();
        for (Modulo mod : modulos) {
            List<Evaluacion> evs = evaluacionRepository.findByModuloIdModulo(mod.getIdModulo());
            if (evs == null)
                continue;
            evs.stream()
                    .sorted(Comparator.comparing(Evaluacion::getIdEvaluacion))
                    .forEach(ev -> {
                        EvaluacionColDTO col = new EvaluacionColDTO();
                        col.setIdModulo(mod.getIdModulo());
                        col.setIdEvaluacion(ev.getIdEvaluacion());
                        col.setTitulo(ev.getTitulo());
                        col.setKey(mod.getIdModulo() + ":" + ev.getIdEvaluacion());
                        columnas.add(col);
                    });
        }

        Map<String, Double> notas = new HashMap<>();
        for (EvaluacionColDTO col : columnas) {
            List<IntentoEvaluacion> intentos = intentoEvaluacionRepository
                    .findByEvaluacion_IdEvaluacionAndUsuario_IdUsuario(col.getIdEvaluacion(), idUsuario);
            IntentoEvaluacion last = pickLast(intentos);
            notas.put(col.getKey(), last != null ? last.getNota() : null);
        }

        CalificacionCursoDTO dto = new CalificacionCursoDTO();
        dto.setIdCurso(cursoId);
        dto.setTitulo(cursoOpt.get().getTitulo());
        dto.setEvaluaciones(columnas);
        dto.setNotas(notas);
        return ResponseEntity.ok(dto);
    }

    private IntentoEvaluacion pickLast(List<IntentoEvaluacion> intentos) {
        if (intentos == null || intentos.isEmpty())
            return null;
        // fechaRealizacion DESC, si null usa mayor id
        return intentos.stream()
                .filter(Objects::nonNull)
                .sorted((a, b) -> {
                    var fa = a.getFechaRealizacion();
                    var fb = b.getFechaRealizacion();
                    if (fa != null && fb != null)
                        return fb.compareTo(fa);
                    if (fa != null)
                        return -1;
                    if (fb != null)
                        return 1;
                    Integer ia = a.getIdIntento();
                    Integer ib = b.getIdIntento();
                    return (ib != null ? ib : 0) - (ia != null ? ia : 0);
                })
                .findFirst()
                .orElse(null);
    }
}
