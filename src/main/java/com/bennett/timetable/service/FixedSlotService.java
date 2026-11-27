package com.bennett.timetable.service;

import com.bennett.timetable.model.FixedSlot;
import com.bennett.timetable.model.Room;
import com.bennett.timetable.model.User;
import com.bennett.timetable.model.Batch;
import com.bennett.timetable.repository.FixedSlotRepository;
import com.bennett.timetable.repository.RoomRepository;
import com.bennett.timetable.repository.UserRepository;
import com.bennett.timetable.repository.BatchRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

@Service
public class FixedSlotService {
    
    @Autowired
    private FixedSlotRepository fixedSlotRepository;
    
    @Autowired
    private RoomRepository roomRepository;
    
    @Autowired
    private UserRepository userRepository;
    
    @Autowired
    private BatchRepository batchRepository;
    
    public FixedSlot createFixedSlot(FixedSlot fixedSlot) {
        return fixedSlotRepository.save(fixedSlot);
    }
    
    public Optional<FixedSlot> findById(Long id) {
        return fixedSlotRepository.findById(id);
    }
    
    public List<FixedSlot> findAll() {
        return fixedSlotRepository.findAll();
    }
    
    public FixedSlot updateFixedSlot(Long id, FixedSlot fixedSlotDetails) {
        Optional<FixedSlot> fixedSlotOpt = fixedSlotRepository.findById(id);
        if (fixedSlotOpt.isPresent()) {
            FixedSlot fixedSlot = fixedSlotOpt.get();
            fixedSlot.setTitle(fixedSlotDetails.getTitle());
            fixedSlot.setDescription(fixedSlotDetails.getDescription());
            fixedSlot.setDay(fixedSlotDetails.getDay());
            fixedSlot.setStartTime(fixedSlotDetails.getStartTime());
            fixedSlot.setEndTime(fixedSlotDetails.getEndTime());
            fixedSlot.setRoom(fixedSlotDetails.getRoom());
            fixedSlot.setFaculty(fixedSlotDetails.getFaculty());
            fixedSlot.setBatch(fixedSlotDetails.getBatch());
            fixedSlot.setType(fixedSlotDetails.getType());
            fixedSlot.setActive(fixedSlotDetails.isActive());
            return fixedSlotRepository.save(fixedSlot);
        }
        return null;
    }
    
    @Transactional
    public FixedSlot createFixedSlotFromMap(java.util.Map<String, Object> body) {
        FixedSlot fixedSlot = new FixedSlot();
        
        // Validate required fields
        if (body.get("title") == null || ((String) body.get("title")).trim().isEmpty()) {
            throw new IllegalArgumentException("Title is required");
        }
        if (body.get("day") == null || ((String) body.get("day")).trim().isEmpty()) {
            throw new IllegalArgumentException("Day is required");
        }
        if (body.get("startTime") == null) {
            throw new IllegalArgumentException("Start time is required");
        }
        if (body.get("endTime") == null) {
            throw new IllegalArgumentException("End time is required");
        }
        if (body.get("type") == null) {
            throw new IllegalArgumentException("Type is required");
        }
        
        // Set basic fields
        fixedSlot.setTitle(((String) body.get("title")).trim());
        fixedSlot.setDay(((String) body.get("day")).trim());
        
        if (body.get("description") != null) {
            fixedSlot.setDescription(((String) body.get("description")).trim());
        }
        
        // Parse and validate times
        try {
            java.time.LocalTime startTime = java.time.LocalTime.parse((String) body.get("startTime"));
            java.time.LocalTime endTime = java.time.LocalTime.parse((String) body.get("endTime"));
            
            // Validate time logic
            if (startTime.isAfter(endTime) || startTime.equals(endTime)) {
                throw new IllegalArgumentException("Start time must be before end time");
            }
            
            fixedSlot.setStartTime(startTime);
            fixedSlot.setEndTime(endTime);
        } catch (Exception e) {
            throw new IllegalArgumentException("Invalid time format. Use HH:mm format (e.g., 09:00)");
        }
        
        // Parse type
        try {
            fixedSlot.setType(FixedSlot.Type.valueOf((String) body.get("type")));
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException("Invalid type. Must be one of: GUEST_LECTURE, SEMINAR, PRACTICAL, SPECIAL_EVENT");
        }
        
        if (body.containsKey("isActive")) {
            fixedSlot.setActive(Boolean.TRUE.equals(body.get("isActive")));
        }
        
        // Handle room ID
        if (body.get("roomId") != null) {
            Long roomId = ((Number) body.get("roomId")).longValue();
            roomRepository.findById(roomId).ifPresent(fixedSlot::setRoom);
        }
        
        // Handle faculty ID
        if (body.get("facultyId") != null) {
            Long facultyId = ((Number) body.get("facultyId")).longValue();
            userRepository.findById(facultyId).ifPresent(fixedSlot::setFaculty);
        }
        
        // Handle batch ID
        if (body.get("batchId") != null) {
            Long batchId = ((Number) body.get("batchId")).longValue();
            batchRepository.findById(batchId).ifPresent(fixedSlot::setBatch);
        }
        
        return fixedSlotRepository.save(fixedSlot);
    }
    
    public void deleteFixedSlot(Long id) {
        fixedSlotRepository.deleteById(id);
    }
}
