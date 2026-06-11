package com.brusben.repository;

import com.brusben.entity.Evaluacion;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface EvaluacionRepository extends JpaRepository<Evaluacion, Integer> {
    List<Evaluacion> findByModuloIdModulo(Integer idModulo);
}
