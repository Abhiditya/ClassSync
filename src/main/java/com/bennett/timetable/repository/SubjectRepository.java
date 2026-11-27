package com.bennett.timetable.repository;

import com.bennett.timetable.model.Subject;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface SubjectRepository extends JpaRepository<Subject, Long> {
    Optional<Subject> findByCode(String code);
    List<Subject> findByDepartment(String department);
    List<Subject> findByType(Subject.Type type);
    List<Subject> findByIsElective(boolean isElective);
    List<Subject> findByElectiveGroup(String electiveGroup);
    boolean existsByCode(String code);
}
