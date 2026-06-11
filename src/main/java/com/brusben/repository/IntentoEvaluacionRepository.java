package com.brusben.repository;

import com.brusben.entity.IntentoEvaluacion;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface IntentoEvaluacionRepository extends JpaRepository<IntentoEvaluacion, Integer> {
    List<IntentoEvaluacion> findByEvaluacion_IdEvaluacionAndUsuario_IdUsuario(Integer idEvaluacion, Integer idUsuario);

    List<IntentoEvaluacion> findByUsuario_IdUsuario(Integer idUsuario);
}
