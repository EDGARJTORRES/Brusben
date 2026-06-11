package com.brusben.repository;

import com.brusben.entity.RespuestaEstudiante;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface RespuestaEstudianteRepository extends JpaRepository<RespuestaEstudiante, Integer> {
    List<RespuestaEstudiante> findByIntento_IdIntento(Integer idIntento);
}
