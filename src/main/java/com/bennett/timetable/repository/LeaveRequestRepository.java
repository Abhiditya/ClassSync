package com.bennett.timetable.repository;

import com.bennett.timetable.model.LeaveRequest;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface LeaveRequestRepository extends JpaRepository<LeaveRequest, Long> {
    List<LeaveRequest> findByFacultyId(Long facultyId);
    List<LeaveRequest> findByStatus(LeaveRequest.Status status);
    List<LeaveRequest> findByLeaveDate(LocalDate leaveDate);
    List<LeaveRequest> findByFacultyIdAndStatus(Long facultyId, LeaveRequest.Status status);
}
