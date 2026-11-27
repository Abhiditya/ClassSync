package com.bennett.timetable.controller;

import com.bennett.timetable.model.*;
import com.bennett.timetable.service.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/student")
@PreAuthorize("hasAnyRole('STUDENT', 'ADMIN')")
public class StudentController {
    
    @Autowired
    private UserService userService;
    
    @Autowired
    private TimetableService timetableService;
    
    @Autowired
    private BatchService batchService;
    
    @Autowired
    private NotificationService notificationService;
    
    @GetMapping("/timetable")
    public ResponseEntity<?> getMyTimetable(Authentication authentication) {
        Optional<User> userOpt = userService.findByEmail(authentication.getName());
        if (userOpt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        
        User student = userOpt.get();
        Optional<Timetable> publishedTimetable = timetableService.getPublishedTimetable();
        
        if (publishedTimetable.isEmpty()) {
            return ResponseEntity.ok(Collections.emptyList());
        }
        
        Long timetableId = publishedTimetable.get().getId();
        
        String batchCode = student.getDepartment();
        Optional<Batch> batchOpt = batchService.findAll().stream()
            .filter(b -> b.getCode().equals(batchCode) || b.getDepartment().equals(batchCode))
            .findFirst();
        
        if (batchOpt.isEmpty()) {
            return ResponseEntity.ok(Collections.emptyList());
        }
        
        Long batchId = batchOpt.get().getId();
        List<TimetableSlot> slots = timetableService.getSlotsByBatch(batchId)
            .stream()
            .filter(s -> s.getTimetable().getId().equals(timetableId) && s.isPublished())
            .toList();
        
        List<Map<String, Object>> result = new ArrayList<>();
        for (TimetableSlot slot : slots) {
            Map<String, Object> item = new HashMap<>();
            item.put("id", slot.getId());
            item.put("day", slot.getDay());
            item.put("timeSlotIndex", slot.getTimeSlotIndex());
            item.put("type", slot.getType().name());
            item.put("subject", Map.of(
                "id", slot.getSubject().getId(),
                "name", slot.getSubject().getName(),
                "code", slot.getSubject().getCode()
            ));
            if (slot.getFaculty() != null) {
                item.put("faculty", Map.of(
                    "id", slot.getFaculty().getId(),
                    "name", slot.getFaculty().getName()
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
        
        Map<String, Object> response = new HashMap<>();
        response.put("slots", result);
        if (batchOpt.isPresent()) {
            response.put("batch", Map.of(
                "id", batchOpt.get().getId(),
                "name", batchOpt.get().getName(),
                "code", batchOpt.get().getCode()
            ));
        }
        
        return ResponseEntity.ok(response);
    }
    
    @GetMapping("/subjects")
    public ResponseEntity<?> getMySubjects(Authentication authentication) {
        Optional<User> userOpt = userService.findByEmail(authentication.getName());
        if (userOpt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        
        User student = userOpt.get();
        Optional<Batch> batchOpt = batchService.findAll().stream()
            .filter(b -> b.getDepartment().equals(student.getDepartment()))
            .findFirst();
        
        if (batchOpt.isEmpty()) {
            return ResponseEntity.ok(Collections.emptyList());
        }
        
        List<Subject> subjects = new ArrayList<>(batchOpt.get().getSubjects());
        return ResponseEntity.ok(subjects);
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
