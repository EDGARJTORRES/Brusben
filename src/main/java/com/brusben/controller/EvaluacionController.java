package com.brusben.controller;

import com.brusben.dto.EvaluacionDTO;
import com.brusben.service.EvaluacionService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/evaluaciones")
@CrossOrigin(origins = "*")
public class EvaluacionController {

    @Autowired
    private EvaluacionService evaluacionService;

    @GetMapping("/modulo/{idModulo}")
    public ResponseEntity<List<EvaluacionDTO>> getByModulo(@PathVariable Integer idModulo) {
        return ResponseEntity.ok(evaluacionService.getByModulo(idModulo));
    }

    @GetMapping("/{id}")
    public ResponseEntity<EvaluacionDTO> getById(@PathVariable Integer id) {
        EvaluacionDTO dto = evaluacionService.getById(id);
        if (dto == null)
            return ResponseEntity.notFound().build();
        return ResponseEntity.ok(dto);
    }

    @PostMapping
    public ResponseEntity<EvaluacionDTO> save(@RequestBody EvaluacionDTO dto) {
        return ResponseEntity.ok(evaluacionService.save(dto));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Integer id) {
        evaluacionService.delete(id);
        return ResponseEntity.ok().build();
    }
}
