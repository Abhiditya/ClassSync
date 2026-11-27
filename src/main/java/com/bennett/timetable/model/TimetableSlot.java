 package com.bennett.timetable.model;

import jakarta.persistence.*;
import java.time.LocalTime;

@Entity
@Table(name = "timetable_slots")
public class TimetableSlot {
    
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    
    @ManyToOne
    @JoinColumn(name = "batch_id")
    private Batch batch;
    
    @ManyToOne
    @JoinColumn(name = "subject_id")
    private Subject subject;
    
    @ManyToOne
    @JoinColumn(name = "faculty_id")
    private User faculty;
    
    @ManyToOne
    @JoinColumn(name = "room_id")
    private Room room;
    
    @Column(name = "slot_day", nullable = false)
    private String day;
    
    @Column(name = "start_time")
    private LocalTime startTime;
    
    @Column(name = "end_time")
    private LocalTime endTime;
    
    @Column(name = "time_slot_index")
    private Integer timeSlotIndex;
    
    @Enumerated(EnumType.STRING)
    @Column(name = "slot_type")
    private Type type;
    
    @Column(name = "is_published")
    private boolean isPublished = false;
    
    @Column(name = "is_conflict")
    private boolean isConflict = false;
    
    @Column(name = "conflict_reason")
    private String conflictReason;
    
    @ManyToOne
    @JoinColumn(name = "timetable_id")
    private Timetable timetable;
    
    public enum Type {
        THEORY, LAB, ELECTIVE
    }
    
    public TimetableSlot() {}
    
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    
    public Batch getBatch() { return batch; }
    public void setBatch(Batch batch) { this.batch = batch; }
    
    public Subject getSubject() { return subject; }
    public void setSubject(Subject subject) { this.subject = subject; }
    
    public User getFaculty() { return faculty; }
    public void setFaculty(User faculty) { this.faculty = faculty; }
    
    public Room getRoom() { return room; }
    public void setRoom(Room room) { this.room = room; }
    
    public String getDay() { return day; }
    public void setDay(String day) { this.day = day; }
    
    public LocalTime getStartTime() { return startTime; }
    public void setStartTime(LocalTime startTime) { this.startTime = startTime; }
    
    public LocalTime getEndTime() { return endTime; }
    public void setEndTime(LocalTime endTime) { this.endTime = endTime; }
    
    public Integer getTimeSlotIndex() { return timeSlotIndex; }
    public void setTimeSlotIndex(Integer timeSlotIndex) { this.timeSlotIndex = timeSlotIndex; }
    
    public Type getType() { return type; }
    public void setType(Type type) { this.type = type; }
    
    public boolean isPublished() { return isPublished; }
    public void setPublished(boolean published) { isPublished = published; }
    
    public boolean isConflict() { return isConflict; }
    public void setConflict(boolean conflict) { isConflict = conflict; }
    
    public String getConflictReason() { return conflictReason; }
    public void setConflictReason(String conflictReason) { this.conflictReason = conflictReason; }
    
    public Timetable getTimetable() { return timetable; }
    public void setTimetable(Timetable timetable) { this.timetable = timetable; }
}
