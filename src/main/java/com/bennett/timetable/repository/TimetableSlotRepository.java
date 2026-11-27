package com.bennett.timetable.repository;

import com.bennett.timetable.model.TimetableSlot;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Repository
public interface TimetableSlotRepository extends JpaRepository<TimetableSlot, Long> {
    List<TimetableSlot> findByBatchId(Long batchId);
    List<TimetableSlot> findByFacultyId(Long facultyId);
    List<TimetableSlot> findByRoomId(Long roomId);
    List<TimetableSlot> findBySubjectId(Long subjectId);
    List<TimetableSlot> findByDay(String day);
    List<TimetableSlot> findByIsConflictTrue();
    List<TimetableSlot> findByTimetableId(Long timetableId);
    List<TimetableSlot> findByBatchIdAndDay(Long batchId, String day);
    List<TimetableSlot> findByFacultyIdAndDay(Long facultyId, String day);
    List<TimetableSlot> findByRoomIdAndDay(Long roomId, String day);
    
    @Modifying
    @Transactional
    @Query("DELETE FROM TimetableSlot t WHERE t.timetable.id = :timetableId")
    void deleteByTimetableId(Long timetableId);
}
