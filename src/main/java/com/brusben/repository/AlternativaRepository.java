package com.brusben.repository;

import com.brusben.entity.Alternativa;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AlternativaRepository extends JpaRepository<Alternativa, Integer> {
    List<Alternativa> findByPregunta_IdPreguntaOrderByIdAlternativaAsc(Integer idPregunta);
}
