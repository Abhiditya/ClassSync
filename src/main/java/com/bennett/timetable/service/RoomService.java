package com.bennett.timetable.service;

import com.bennett.timetable.model.Room;
import com.bennett.timetable.model.TimetableSlot;
import com.bennett.timetable.model.FixedSlot;
import com.bennett.timetable.repository.RoomRepository;
import com.bennett.timetable.repository.TimetableSlotRepository;
import com.bennett.timetable.repository.FixedSlotRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

@Service
public class RoomService {
    
    @Autowired
    private RoomRepository roomRepository;
    
    @Autowired
    private TimetableSlotRepository timetableSlotRepository;
    
    @Autowired
    private FixedSlotRepository fixedSlotRepository;
    
    public Room createRoom(Room room) {
        return roomRepository.save(room);
    }
    
    public Optional<Room> findById(Long id) {
        return roomRepository.findById(id);
    }
    
    public Optional<Room> findByRoomNumber(String roomNumber) {
        return roomRepository.findByRoomNumber(roomNumber);
    }
    
    public List<Room> findAll() {
        return roomRepository.findAll();
    }
    
    public List<Room> findByType(Room.Type type) {
        return roomRepository.findByType(type);
    }
    
    public List<Room> findByStatus(Room.Status status) {
        return roomRepository.findByStatus(status);
    }
    
    public List<Room> findAvailableRooms() {
        return roomRepository.findByStatus(Room.Status.AVAILABLE);
    }
    
    public List<Room> findByCapacity(Integer minCapacity) {
        return roomRepository.findByCapacityGreaterThanEqual(minCapacity);
    }
    
    public List<Room> findLabs() {
        return roomRepository.findByHasLabSystems(true);
    }
    
    public Room updateRoom(Long id, Room roomDetails) {
        Optional<Room> roomOpt = roomRepository.findById(id);
        if (roomOpt.isPresent()) {
            Room room = roomOpt.get();
            room.setName(roomDetails.getName());
            room.setRoomNumber(roomDetails.getRoomNumber());
            room.setType(roomDetails.getType());
            room.setCapacity(roomDetails.getCapacity());
            room.setFloor(roomDetails.getFloor());
            room.setHasProjector(roomDetails.isHasProjector());
            room.setHasAC(roomDetails.isHasAC());
            room.setHasLabSystems(roomDetails.isHasLabSystems());
            room.setStatus(roomDetails.getStatus());
            room.setMaintenanceUntil(roomDetails.getMaintenanceUntil());
            return roomRepository.save(room);
        }
        return null;
    }
    
    @Transactional
    public void deleteRoom(Long id) {
        Optional<Room> roomOpt = roomRepository.findById(id);
        if (roomOpt.isPresent()) {
            Room room = roomOpt.get();
            
            // Delete related timetable slots
            List<TimetableSlot> timetableSlots = timetableSlotRepository.findByRoomId(id);
            for (TimetableSlot slot : timetableSlots) {
                timetableSlotRepository.delete(slot);
            }
            
            // Delete related fixed slots
            List<FixedSlot> fixedSlots = fixedSlotRepository.findByRoomId(id);
            for (FixedSlot slot : fixedSlots) {
                fixedSlotRepository.delete(slot);
            }
            
            // Now delete the room
            roomRepository.delete(room);
        }
    }
    
    public long count() {
        return roomRepository.count();
    }
    
    public long countAvailable() {
        return roomRepository.findByStatus(Room.Status.AVAILABLE).size();
    }
    
    public long countOccupied() {
        return roomRepository.findByStatus(Room.Status.OCCUPIED).size();
    }
    
    public long countUnderMaintenance() {
        return roomRepository.findByStatus(Room.Status.MAINTENANCE).size();
    }
    
    public double getUtilizationRate() {
        long total = count();
        if (total == 0) return 0.0;
        return (double) countOccupied() / total * 100;
    }
}
