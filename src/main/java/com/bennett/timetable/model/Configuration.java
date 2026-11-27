package com.bennett.timetable.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "configurations")
public class Configuration {
    
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    
    @Column(name = "working_days")
    private Integer workingDays = 5;
    
    @Column(name = "semester_name")
    private String semesterName;
    
    @Column(name = "academic_year")
    private String academicYear;
    
    @Column(name = "institute_name")
    private String instituteName = "Bennett University";
    
    @Column(name = "max_classes_per_day")
    private Integer maxClassesPerDay = 6;
    
    @Column(name = "lab_slots_per_week")
    private Integer labSlotsPerWeek = 2;
    
    @Column(name = "start_time")
    private String startTime = "09:00";
    
    @Column(name = "slot_duration")
    private Integer slotDuration = 60;
    
    @Column(name = "break_time")
    private String breakTime = "13:00";
    
    @Column(name = "break_duration")
    private Integer breakDuration = 60;
    
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;
    
    @PreUpdate
    @PrePersist
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
    
    public Configuration() {}
    
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    
    public Integer getWorkingDays() { return workingDays; }
    public void setWorkingDays(Integer workingDays) { this.workingDays = workingDays; }
    
    public String getSemesterName() { return semesterName; }
    public void setSemesterName(String semesterName) { this.semesterName = semesterName; }
    
    public String getAcademicYear() { return academicYear; }
    public void setAcademicYear(String academicYear) { this.academicYear = academicYear; }
    
    public String getInstituteName() { return instituteName; }
    public void setInstituteName(String instituteName) { this.instituteName = instituteName; }
    
    public Integer getMaxClassesPerDay() { return maxClassesPerDay; }
    public void setMaxClassesPerDay(Integer maxClassesPerDay) { this.maxClassesPerDay = maxClassesPerDay; }
    
    public Integer getLabSlotsPerWeek() { return labSlotsPerWeek; }
    public void setLabSlotsPerWeek(Integer labSlotsPerWeek) { this.labSlotsPerWeek = labSlotsPerWeek; }
    
    public String getStartTime() { return startTime; }
    public void setStartTime(String startTime) { this.startTime = startTime; }
    
    public Integer getSlotDuration() { return slotDuration; }
    public void setSlotDuration(Integer slotDuration) { this.slotDuration = slotDuration; }
    
    public String getBreakTime() { return breakTime; }
    public void setBreakTime(String breakTime) { this.breakTime = breakTime; }
    
    public Integer getBreakDuration() { return breakDuration; }
    public void setBreakDuration(Integer breakDuration) { this.breakDuration = breakDuration; }
    
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}
