package com.brusben.controller;

import com.brusben.dto.SubmitEvaluacionDTO;
import com.brusben.entity.IntentoEvaluacion;
import com.brusben.service.IntentoEvaluacionService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/intentos-evaluacion")
@CrossOrigin(origins = "*")
public class IntentoEvaluacionController {

    @Autowired
    private IntentoEvaluacionService service;

    @GetMapping("/usuario/{idUsuario}")
    public ResponseEntity<List<IntentoEvaluacion>> getByUsuario(@PathVariable Integer idUsuario) {
        return ResponseEntity.ok(service.getIntentosByUsuario(idUsuario));
    }

    @GetMapping("/evaluacion/{idEvaluacion}/usuario/{idUsuario}")
    public ResponseEntity<List<IntentoEvaluacion>> getIntentos(
            @PathVariable Integer idEvaluacion,
            @PathVariable Integer idUsuario) {
        return ResponseEntity.ok(service.getIntentosUsuarioEvaluacion(idEvaluacion, idUsuario));
    }

    @PostMapping
    public ResponseEntity<?> registrar(@RequestBody SubmitEvaluacionDTO dto) {
        try {
            IntentoEvaluacion resultado = service.registrarIntento(dto);
            return ResponseEntity.ok(resultado);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(500).body("Error al registrar intento: " + e.getMessage());
        }
    }
}
