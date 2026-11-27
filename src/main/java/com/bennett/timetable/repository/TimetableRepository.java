package com.bennett.timetable.repository;

import com.bennett.timetable.model.Timetable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface TimetableRepository extends JpaRepository<Timetable, Long> {
    Optional<Timetable> findByIsPublishedTrue();
    List<Timetable> findBySemesterName(String semesterName);
    List<Timetable> findByAcademicYear(String academicYear);
    List<Timetable> findByOrderByVersionDesc();
}
