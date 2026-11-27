package com.bennett.timetable.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;

@Entity
@Table(name = "rooms")
public class Room {
    
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    
    @Column(nullable = false)
    @NotBlank(message = "Room name is required")
    @Size(min = 2, max = 100, message = "Room name must be between 2 and 100 characters")
    private String name;
    
    @Column(nullable = false)
    @NotBlank(message = "Room number is required")
    @Size(min = 1, max = 20, message = "Room number must be between 1 and 20 characters")
    private String roomNumber;
    
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @NotNull(message = "Room type is required")
    private Type type;
    
    @Column(nullable = false)
    @Min(value = 1, message = "Capacity must be at least 1")
    private Integer capacity;
    
    @Column(name = "current_occupancy")
    private Integer currentOccupancy = 0;
    
    @Column
    private String floor;
    
    @Column(name = "has_projector")
    private boolean hasProjector = false;
    
    @Column(name = "has_ac")
    private boolean hasAC = false;
    
    @Column(name = "has_lab_systems")
    private boolean hasLabSystems = false;
    
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Status status = Status.AVAILABLE;
    
    @Column(name = "maintenance_until")
    private String maintenanceUntil;
    
    @Column(name = "is_active")
    private boolean isActive = true;
    
    public enum Type {
        CLASSROOM, COMPUTER_LAB, SEMINAR_HALL, LABORATORY
    }
    
    public enum Status {
        AVAILABLE, OCCUPIED, MAINTENANCE
    }
    
    public Room() {}
    
    public Room(String name, String roomNumber, Type type, Integer capacity) {
        this.name = name;
        this.roomNumber = roomNumber;
        this.type = type;
        this.capacity = capacity;
    }
    
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    
    public String getRoomNumber() { return roomNumber; }
    public void setRoomNumber(String roomNumber) { this.roomNumber = roomNumber; }
    
    public Type getType() { return type; }
    public void setType(Type type) { this.type = type; }
    
    public Integer getCapacity() { return capacity; }
    public void setCapacity(Integer capacity) { this.capacity = capacity; }
    
    public Integer getCurrentOccupancy() { return currentOccupancy; }
    public void setCurrentOccupancy(Integer currentOccupancy) { this.currentOccupancy = currentOccupancy; }
    
    public String getFloor() { return floor; }
    public void setFloor(String floor) { this.floor = floor; }
    
    public boolean isHasProjector() { return hasProjector; }
    public void setHasProjector(boolean hasProjector) { this.hasProjector = hasProjector; }
    
    public boolean isHasAC() { return hasAC; }
    public void setHasAC(boolean hasAC) { this.hasAC = hasAC; }
    
    public boolean isHasLabSystems() { return hasLabSystems; }
    public void setHasLabSystems(boolean hasLabSystems) { this.hasLabSystems = hasLabSystems; }
    
    public Status getStatus() { return status; }
    public void setStatus(Status status) { this.status = status; }
    
    public String getMaintenanceUntil() { return maintenanceUntil; }
    public void setMaintenanceUntil(String maintenanceUntil) { this.maintenanceUntil = maintenanceUntil; }
    
    public boolean isActive() { return isActive; }
    public void setActive(boolean active) { isActive = active; }
    
    public boolean isOverCapacity() {
        return currentOccupancy > capacity;
    }
}
