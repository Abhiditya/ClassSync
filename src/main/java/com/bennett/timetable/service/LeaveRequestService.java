package com.bennett.timetable.service;

import com.bennett.timetable.model.LeaveRequest;
import com.bennett.timetable.model.Notification;
import com.bennett.timetable.model.User;
import com.bennett.timetable.repository.LeaveRequestRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Service
public class LeaveRequestService {
    
    @Autowired
    private LeaveRequestRepository leaveRequestRepository;
    
    @Autowired
    private NotificationService notificationService;
    
    public LeaveRequest createLeaveRequest(LeaveRequest leaveRequest) {
        return leaveRequestRepository.save(leaveRequest);
    }
    
    public Optional<LeaveRequest> findById(Long id) {
        return leaveRequestRepository.findById(id);
    }
    
    public List<LeaveRequest> findAll() {
        return leaveRequestRepository.findAll();
    }
    
    public List<LeaveRequest> findByFaculty(Long facultyId) {
        return leaveRequestRepository.findByFacultyId(facultyId);
    }
    
    public List<LeaveRequest> findByStatus(LeaveRequest.Status status) {
        return leaveRequestRepository.findByStatus(status);
    }
    
    public List<LeaveRequest> findByDate(LocalDate date) {
        return leaveRequestRepository.findByLeaveDate(date);
    }
    
    public List<LeaveRequest> findPendingByFaculty(Long facultyId) {
        return leaveRequestRepository.findByFacultyIdAndStatus(facultyId, LeaveRequest.Status.PENDING);
    }
    
    public LeaveRequest approveLeave(Long id, User substitute, String approvedBy) {
        Optional<LeaveRequest> leaveOpt = leaveRequestRepository.findById(id);
        if (leaveOpt.isPresent()) {
            LeaveRequest leave = leaveOpt.get();
            leave.setStatus(LeaveRequest.Status.APPROVED);
            leave.setSubstitute(substitute);
            leave.setApprovedBy(approvedBy);
            leave.setApprovedAt(LocalDateTime.now());
            
            // Send notification to the requesting faculty
            String message = "Your leave request for " + leave.getLeaveDate() + " has been approved.";
            if (substitute != null) {
                message += " Substitute: " + substitute.getName();
            }
            notificationService.notifyUser(leave.getFaculty().getId(), 
                "Leave Request Approved", 
                message, 
                Notification.Type.SUCCESS);
            
            return leaveRequestRepository.save(leave);
        }
        return null;
    }
    
    public LeaveRequest rejectLeave(Long id, String approvedBy) {
        Optional<LeaveRequest> leaveOpt = leaveRequestRepository.findById(id);
        if (leaveOpt.isPresent()) {
            LeaveRequest leave = leaveOpt.get();
            leave.setStatus(LeaveRequest.Status.REJECTED);
            leave.setApprovedBy(approvedBy);
            leave.setApprovedAt(LocalDateTime.now());
            
            // Send notification to the requesting faculty
            notificationService.notifyUser(leave.getFaculty().getId(), 
                "Leave Request Rejected", 
                "Your leave request for " + leave.getLeaveDate() + " has been rejected.", 
                Notification.Type.WARNING);
            
            return leaveRequestRepository.save(leave);
        }
        return null;
    }
    
    public long countByStatus(LeaveRequest.Status status) {
        return leaveRequestRepository.findByStatus(status).size();
    }
    
    public long countLeavesOnDate(LocalDate date) {
        return leaveRequestRepository.findByLeaveDate(date).stream()
            .filter(l -> l.getStatus() == LeaveRequest.Status.APPROVED)
            .count();
    }
    
    public void deleteLeaveRequest(Long id) {
        leaveRequestRepository.deleteById(id);
    }
}
