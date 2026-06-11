package com.brusben.repository;

import com.brusben.entity.Opcion;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface OpcionRepository extends JpaRepository<Opcion, Integer> {
    List<Opcion> findByPregunta_IdPreguntaOrderByIdOpcionAsc(Integer idPregunta);
}
