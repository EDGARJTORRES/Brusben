package com.brusben.controller;

import com.brusben.entity.Pago;
import com.brusben.entity.Usuario;
import com.brusben.entity.Curso;
import com.brusben.repository.PagoRepository;
import com.brusben.repository.UsuarioRepository;
import com.brusben.repository.CursoRepository;
import com.brusben.repository.EstudianteRepository;
import com.brusben.service.ControlAcademicoService;
import com.brusben.dto.ControlAcademicoDTO;
import com.brusben.entity.Estudiante;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/pagos")
@CrossOrigin(origins = "*")
public class PagoController {

    @Autowired
    private PagoRepository pagoRepository;

    @Autowired
    private UsuarioRepository usuarioRepository;

    @Autowired
    private CursoRepository cursoRepository;

    @Autowired
    private EstudianteRepository estudianteRepository;

    @Autowired
    private ControlAcademicoService controlAcademicoService;

    @GetMapping
    public List<Map<String, Object>> listarPagos() {
        return pagoRepository.findAllWithNames().stream().map(row -> {
            Map<String, Object> map = new java.util.HashMap<>();
            map.put("idPago", row.get("idPago"));
            
            // Obtener nombres usando consultas separadas para evitar problemas con @JsonIgnore
            String studentName = "Estudiante no encontrado";
            String courseTitle = "Curso no encontrado";
            
            try {
                // Obtener información del pago original para acceder a las relaciones
                Pago pago = pagoRepository.findById((Integer) row.get("idPago")).orElse(null);
                if (pago != null) {
                    // Intentar obtener el nombre del estudiante
                    if (pago.getUsuario() != null) {
                        studentName = pago.getUsuario().getNombres();
                    }
                    
                    // Intentar obtener el título del curso
                    if (pago.getCurso() != null) {
                        courseTitle = pago.getCurso().getTitulo();
                    }
                }
            } catch (Exception e) {
                // Mantener valores por defecto si hay error
                System.err.println("Error obteniendo nombres para pago " + row.get("idPago") + ": " + e.getMessage());
            }
            
            map.put("student", studentName);
            map.put("course", courseTitle);
            map.put("amount", "S/ " + row.get("monto"));
            map.put("date", row.get("fechaPago"));
            map.put("status", row.get("estado"));
            map.put("method", row.get("metodoPago"));
            return map;
        }).collect(Collectors.toList());
    }

    @PostMapping("/registrar")
    public ResponseEntity<?> registrarPago(@RequestBody Map<String, Object> payload) {
        try {
            Integer idUsuario = Integer.parseInt(payload.get("idUsuario").toString());
            Integer idCurso = Integer.parseInt(payload.get("idCurso").toString());
            Double monto = Double.valueOf(payload.get("monto").toString());
            String metodo = (String) payload.get("metodoPago");
            String operacion = payload.get("nroOperacion") != null ? payload.get("nroOperacion").toString() : null;
            String estado = payload.get("estado") != null ? payload.get("estado").toString() : "PAGADO";

            Usuario usuario = usuarioRepository.findById(idUsuario).orElseThrow(() -> new RuntimeException("Usuario no encontrado"));
            Curso curso = cursoRepository.findById(idCurso).orElseThrow(() -> new RuntimeException("Curso no encontrado"));

            // --- Lógica para asegurar que exista el registro en la tabla 'estudiantes' ---
            Estudiante estudiante = estudianteRepository.findByEmail(usuario.getEmail())
                    .orElseGet(() -> {
                        Estudiante nuevo = new Estudiante();
                        nuevo.setNombres(usuario.getNombres());
                        nuevo.setDni(usuario.getDni());
                        nuevo.setEmail(usuario.getEmail());
                        return estudianteRepository.save(nuevo);
                    });

            // Registrar Pago
            Pago pago = new Pago();
            pago.setUsuario(usuario);
            pago.setCurso(curso);
            pago.setMonto(java.math.BigDecimal.valueOf(monto));
            pago.setFechaPago(LocalDateTime.now());
            pago.setMetodoPago(metodo);
            pago.setNroOperacion(operacion);
            pago.setEstado(estado);
            pagoRepository.save(pago);

            return ResponseEntity.ok(Map.of("message", "Pago registrado exitosamente"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }
    
    @PutMapping("/{idPago}")
    public ResponseEntity<?> actualizarEstadoPago(@PathVariable Integer idPago, @RequestBody Map<String, Object> payload) {
        try {
            Pago pago = pagoRepository.findById(idPago).orElseThrow(() -> new RuntimeException("Pago no encontrado"));
            
            if (payload.containsKey("status")) {
                pago.setEstado(payload.get("status").toString());
            } else if (payload.containsKey("estadoPago")) {
                pago.setEstado(payload.get("estadoPago").toString());
            }
            
            pagoRepository.save(pago);
            return ResponseEntity.ok(Map.of("message", "Estado actualizado correctamente"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/usuario/{idUsuario}")
    public List<Map<String, Object>> listarCursosUsuario(@PathVariable Integer idUsuario) {

        List<ControlAcademicoDTO> reporte =
                controlAcademicoService.obtenerReporteGeneral();

        return pagoRepository.findAll().stream()
                .filter(p ->
                        p.getUsuario().getIdUsuario().equals(idUsuario)
                        && "PAGADO".equalsIgnoreCase(p.getEstado()))
                .map(p -> {

                    int progreso = 0;

                    ControlAcademicoDTO avance = reporte.stream()
                            .filter(r ->
                                    r.getIdUsuario().equals(idUsuario)
                                    && r.getNombreCurso().equalsIgnoreCase(
                                            p.getCurso().getTitulo()))
                            .findFirst()
                            .orElse(null);

                    if (avance != null && avance.getTotalEvaluaciones() > 0) {
                        progreso = (int) Math.round(
                                (avance.getEvaluacionesCompletadas() * 100.0)
                                        / avance.getTotalEvaluaciones()
                        );
                    }

                    System.out.println(
                            "Curso: " + p.getCurso().getTitulo()
                            + " | Progreso: " + progreso + "%"
                    );

                    Map<String, Object> map = new java.util.HashMap<>();

                    map.put("idPago", p.getIdPago());
                    map.put("idCurso", p.getCurso().getIdCurso());
                    map.put("titulo", p.getCurso().getTitulo());
                    map.put("imgCurso", p.getCurso().getImgCurso());

                    map.put("categoria",
                            p.getCurso().getCategoria() != null
                                    ? p.getCurso().getCategoria().getCatNombre()
                                    : "");

                    map.put("catColor",
                            p.getCurso().getCategoria() != null
                                    ? p.getCurso().getCategoria().getCatColor()
                                    : "#6366f1");

                    map.put("docenteNombre",
                            p.getCurso().getDocente() != null
                                    ? p.getCurso().getDocente().getNombres()
                                    : "No asignado");

                    map.put("progreso", progreso);

                    map.put(
                            "status",
                            progreso >= 100
                                    ? "Completado"
                                    : "En Progreso"
                    );

                    return map;

                })
                .collect(Collectors.toList());
    }
    
    @GetMapping("/certificado/{idUsuario}/{idCurso}")
    public ResponseEntity<?> obtenerCertificado(
            @PathVariable Integer idUsuario,
            @PathVariable Integer idCurso) {

        List<ControlAcademicoDTO> reporte =
                controlAcademicoService.obtenerReporteGeneral();

        ControlAcademicoDTO curso = reporte.stream()
                .filter(r ->
                        r.getIdUsuario().equals(idUsuario)
                        && r.getIdCurso().equals(idCurso))
                .findFirst()
                .orElse(null);

        if (curso == null) {
            return ResponseEntity.badRequest()
                    .body(Map.of(
                            "error",
                            "No existe información académica para este curso"));
        }

        boolean completado =
                curso.getTotalEvaluaciones() > 0
                && curso.getEvaluacionesCompletadas()
                        >= curso.getTotalEvaluaciones();

        return ResponseEntity.ok(Map.of(
                "idUsuario", curso.getIdUsuario(),
                "idCurso", curso.getIdCurso(),
                "nombreEstudiante", curso.getNombreEstudiante(),
                "nombreCurso", curso.getNombreCurso(),
                "promedioNotas", curso.getPromedioNotas(),
                "evaluacionesCompletadas", curso.getEvaluacionesCompletadas(),
                "totalEvaluaciones", curso.getTotalEvaluaciones(),
                "estadoProgreso", curso.getEstadoProgreso(),
                "certificadoDisponible", completado
        ));
    }

    @GetMapping("/historial/{idUsuario}")
    public List<Map<String, Object>> historialPagosUsuario(@PathVariable Integer idUsuario) {
        return pagoRepository.findAllByOrderByIdPagoDesc().stream()
                .filter(p -> p.getUsuario().getIdUsuario().equals(idUsuario))
                .map(p -> {
                    Map<String, Object> map = new java.util.HashMap<>();
                    map.put("idPago", p.getIdPago());
                    map.put("course", p.getCurso().getTitulo());
                    map.put("amount", "S/ " + p.getMonto());
                    map.put("date", p.getFechaPago());
                    map.put("status", p.getEstado());
                    map.put("method", p.getMetodoPago());
                    return map;
                }).collect(Collectors.toList());
    }
}
