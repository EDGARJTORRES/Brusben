package com.brusben.controller;

import com.brusben.dto.ControlAcademicoDTO;
import com.brusben.entity.Matricula;
import com.brusben.repository.MatriculaRepository;
import com.brusben.service.ControlAcademicoService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/control-academico")
@CrossOrigin(origins = "*")
public class ControlAcademicoController {

    @Autowired
    private ControlAcademicoService service;

    @Autowired
    private MatriculaRepository matriculaRepo;

    @GetMapping("/reporte")
    @Transactional(readOnly = true)
    public ResponseEntity<List<ControlAcademicoDTO>> getReporte() {
        return ResponseEntity.ok(service.obtenerReporteGeneral());
    }

    /** Endpoint de diagnóstico — eliminar una vez solucionado */
    @GetMapping("/debug")
    @Transactional(readOnly = true)
    public ResponseEntity<Map<String, Object>> debug() {
        Map<String, Object> info = new HashMap<>();
        try {
            List<Matricula> matriculas = matriculaRepo.findAll();
            info.put("totalMatriculas", matriculas.size());
            if (!matriculas.isEmpty()) {
                Matricula m = matriculas.get(0);
                info.put("primeraMatricula_id", m.getIdMatricula());
                info.put("primeraMatricula_usuario", m.getUsuario() != null ? m.getUsuario().getIdUsuario() : "NULL");
                info.put("primeraMatricula_curso", m.getCurso() != null ? m.getCurso().getTitulo() : "NULL");
                info.put("primeraMatricula_estudiante", m.getEstudiante() != null ? m.getEstudiante().getId() : "NULL");
            }
        } catch (Exception e) {
            info.put("error", e.getClass().getSimpleName() + ": " + e.getMessage());
            if (e.getCause() != null) info.put("causa", e.getCause().getMessage());
        }
        return ResponseEntity.ok(info);
    }
}
