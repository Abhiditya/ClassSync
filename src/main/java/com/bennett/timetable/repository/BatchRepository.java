package com.bennett.timetable.repository;

import com.bennett.timetable.model.Batch;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface BatchRepository extends JpaRepository<Batch, Long> {
    Optional<Batch> findByCode(String code);
    List<Batch> findByDepartment(String department);
    List<Batch> findByProgramType(String programType);
    List<Batch> findBySemester(Integer semester);
    boolean existsByCode(String code);
}
