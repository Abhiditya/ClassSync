package com.bennett.timetable.controller;

import com.bennett.timetable.model.*;
import com.bennett.timetable.service.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.*;

@RestController
@RequestMapping("/api/faculty")
@PreAuthorize("hasAnyRole('FACULTY', 'ADMIN')")
public class FacultyController {
    
    @Autowired
    private UserService userService;
    
    @Autowired
    private TimetableService timetableService;
    
    @Autowired
    private LeaveRequestService leaveRequestService;
    
    @Autowired
    private NotificationService notificationService;
    
    @Autowired
    private SubjectService subjectService;
    
    @GetMapping("/timetable")
    public ResponseEntity<?> getMyTimetable(Authentication authentication) {
        Optional<User> userOpt = userService.findByEmail(authentication.getName());
        if (userOpt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        
        User faculty = userOpt.get();
        Optional<Timetable> publishedTimetable = timetableService.getPublishedTimetable();
        
        if (publishedTimetable.isEmpty()) {
            return ResponseEntity.ok(Collections.emptyList());
        }
        
        Long timetableId = publishedTimetable.get().getId();
        List<TimetableSlot> slots = timetableService.getSlotsByFaculty(faculty.getId())
            .stream()
            .filter(s -> s.getTimetable().getId().equals(timetableId) && s.isPublished())
            .toList();
        
        List<Map<String, Object>> result = new ArrayList<>();
        for (TimetableSlot slot : slots) {
            Map<String, Object> item = new HashMap<>();
            item.put("id", slot.getId());
            item.put("day", slot.getDay());
            item.put("timeSlotIndex", slot.getTimeSlotIndex());
            item.put("subject", Map.of(
                "id", slot.getSubject().getId(),
                "name", slot.getSubject().getName(),
                "code", slot.getSubject().getCode(),
                "type", slot.getSubject().getType().name()
            ));
            if (slot.getBatch() != null) {
                item.put("batch", Map.of(
                    "id", slot.getBatch().getId(),
                    "name", slot.getBatch().getName(),
                    "code", slot.getBatch().getCode()
                ));
            }
            if (slot.getRoom() != null) {
                item.put("room", Map.of(
                    "id", slot.getRoom().getId(),
                    "name", slot.getRoom().getName(),
                    "roomNumber", slot.getRoom().getRoomNumber()
                ));
            }
            result.add(item);
        }
        
        int totalHours = slots.size();
        String loadStatus = totalHours > 22 ? "OVERLOADED" : totalHours < 10 ? "UNDERUSED" : "BALANCED";
        
        Map<String, Object> response = new HashMap<>();
        response.put("slots", result);
        response.put("totalHours", totalHours);
        response.put("loadStatus", loadStatus);
        response.put("faculty", Map.of(
            "id", faculty.getId(),
            "name", faculty.getName(),
            "department", faculty.getDepartment()
        ));
        
        return ResponseEntity.ok(response);
    }
    
    @GetMapping("/subjects")
    public ResponseEntity<?> getMySubjects(Authentication authentication) {
        Optional<User> userOpt = userService.findByEmail(authentication.getName());
        if (userOpt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        
        User faculty = userOpt.get();
        List<Subject> allSubjects = subjectService.findAll();
        List<Subject> mySubjects = allSubjects.stream()
            .filter(s -> s.getFaculty().stream().anyMatch(f -> f.getId().equals(faculty.getId())))
            .toList();
        
        return ResponseEntity.ok(mySubjects);
    }
    
    @GetMapping("/leaves")
    public ResponseEntity<?> getMyLeaves(Authentication authentication) {
        Optional<User> userOpt = userService.findByEmail(authentication.getName());
        if (userOpt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        
        return ResponseEntity.ok(leaveRequestService.findByFaculty(userOpt.get().getId()));
    }
    
    @PostMapping("/leaves")
    public ResponseEntity<?> requestLeave(Authentication authentication, @RequestBody Map<String, String> request) {
        Optional<User> userOpt = userService.findByEmail(authentication.getName());
        if (userOpt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        
        LeaveRequest leave = new LeaveRequest();
        leave.setFaculty(userOpt.get());
        leave.setLeaveDate(LocalDate.parse(request.get("leaveDate")));
        leave.setReason(request.get("reason"));
        
        LeaveRequest saved = leaveRequestService.createLeaveRequest(leave);
        
        notificationService.notifyByRole(User.Role.ADMIN, 
            "New Leave Request", 
            userOpt.get().getName() + " requested leave for " + leave.getLeaveDate(),
            Notification.Type.INFO);
        
        return ResponseEntity.ok(saved);
    }
    
    @GetMapping("/notifications")
    public ResponseEntity<?> getMyNotifications(Authentication authentication) {
        Optional<User> userOpt = userService.findByEmail(authentication.getName());
        if (userOpt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        
        return ResponseEntity.ok(notificationService.findByUser(userOpt.get().getId()));
    }
}
