package com.bennett.timetable.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalTime;

@Entity
@Table(name = "fixed_slots")
public class FixedSlot {
    
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    
    @Column(nullable = false)
    @NotBlank(message = "Title is required")
    @Size(min = 2, max = 200, message = "Title must be between 2 and 200 characters")
    private String title;
    
    @Column
    @Size(max = 500, message = "Description must not exceed 500 characters")
    private String description;
    
    @Column(name = "slot_day", nullable = false)
    @NotBlank(message = "Day is required")
    @Size(min = 3, max = 20, message = "Day must be between 3 and 20 characters")
    private String day;
    
    @Column(name = "start_time", nullable = false)
    @NotNull(message = "Start time is required")
    private LocalTime startTime;
    
    @Column(name = "end_time", nullable = false)
    @NotNull(message = "End time is required")
    private LocalTime endTime;
    
    @ManyToOne
    @JoinColumn(name = "room_id")
    private Room room;
    
    @ManyToOne
    @JoinColumn(name = "faculty_id")
    private User faculty;
    
    @ManyToOne
    @JoinColumn(name = "batch_id")
    private Batch batch;
    
    @Enumerated(EnumType.STRING)
    @Column(name = "slot_type")
    @NotNull(message = "Type is required")
    private Type type;
    
    @Column(name = "is_active")
    private boolean isActive = true;
    
    public enum Type {
        GUEST_LECTURE, SEMINAR, PRACTICAL, SPECIAL_EVENT
    }
    
    public FixedSlot() {}
    
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    
    public String getDay() { return day; }
    public void setDay(String day) { this.day = day; }
    
    public LocalTime getStartTime() { return startTime; }
    public void setStartTime(LocalTime startTime) { this.startTime = startTime; }
    
    public LocalTime getEndTime() { return endTime; }
    public void setEndTime(LocalTime endTime) { this.endTime = endTime; }
    
    public Room getRoom() { return room; }
    public void setRoom(Room room) { this.room = room; }
    
    public User getFaculty() { return faculty; }
    public void setFaculty(User faculty) { this.faculty = faculty; }
    
    public Batch getBatch() { return batch; }
    public void setBatch(Batch batch) { this.batch = batch; }
    
    public Type getType() { return type; }
    public void setType(Type type) { this.type = type; }
    
    public boolean isActive() { return isActive; }
    public void setActive(boolean active) { isActive = active; }
}
