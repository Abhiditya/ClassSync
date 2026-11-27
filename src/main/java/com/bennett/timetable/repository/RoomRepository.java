package com.bennett.timetable.repository;

import com.bennett.timetable.model.Room;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface RoomRepository extends JpaRepository<Room, Long> {
    Optional<Room> findByRoomNumber(String roomNumber);
    List<Room> findByType(Room.Type type);
    List<Room> findByStatus(Room.Status status);
    List<Room> findByCapacityGreaterThanEqual(Integer capacity);
    List<Room> findByHasLabSystems(boolean hasLabSystems);
    boolean existsByRoomNumber(String roomNumber);
}
