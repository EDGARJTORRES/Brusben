package com.brusben.controller;

import com.brusben.dto.EvaluacionDTO;
import com.brusben.service.EvaluacionService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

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

    @PostMapping("/upload-image")
    public ResponseEntity<?> uploadImage(@RequestParam("file") MultipartFile file) {
        try {
            if (file.isEmpty()) {
                return ResponseEntity.badRequest().body("Archivo vacío");
            }

            String fileName = UUID.randomUUID().toString() + "_" + file.getOriginalFilename();
            String uploadDir = System.getProperty("user.dir") + "/public/uploads/evaluaciones/";
            Path uploadPath = Paths.get(uploadDir);

            if (!Files.exists(uploadPath)) {
                Files.createDirectories(uploadPath);
            }

            Path filePath = uploadPath.resolve(fileName);
            Files.copy(file.getInputStream(), filePath);

            Map<String, String> response = new HashMap<>();
            response.put("url", "https://brusben-backend.onrender.com/uploads/evaluaciones/" + fileName);
            // Nota: Si el backend sirve los archivos, usar 8081. Si es Next.js, usar el
            // puerto de Next.js.
            // Generalmente en estos proyectos el backend sirve /uploads o se usa el puerto
            // del frontend si es carpeta public.
            // Usaremos una ruta relativa para mayor flexibilidad
            response.put("relativeUrl", "/uploads/evaluaciones/" + fileName);

            return ResponseEntity.ok(response);
        } catch (IOException e) {
            return ResponseEntity.status(500).body("Error al subir imagen: " + e.getMessage());
        }
    }
}
