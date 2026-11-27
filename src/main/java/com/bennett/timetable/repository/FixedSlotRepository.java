package com.bennett.timetable.repository;

import com.bennett.timetable.model.FixedSlot;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface FixedSlotRepository extends JpaRepository<FixedSlot, Long> {
    List<FixedSlot> findByDay(String day);
    List<FixedSlot> findByBatchId(Long batchId);
    List<FixedSlot> findByFacultyId(Long facultyId);
    List<FixedSlot> findByRoomId(Long roomId);
    List<FixedSlot> findByIsActiveTrue();
}
