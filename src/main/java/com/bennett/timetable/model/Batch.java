package com.bennett.timetable.model;

import jakarta.persistence.*;
import java.util.HashSet;
import java.util.Set;

@Entity
@Table(name = "batches")
public class Batch {
    
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    
    @Column(nullable = false)
    private String name;
    
    @Column(nullable = false)
    private String code;
    
    @Column(nullable = false)
    private String department;
    
    @Column(name = "program_type")
    private String programType;
    
    @Column
    private Integer semester;
    
    @Column(name = "student_count")
    private Integer studentCount = 0;
    
    @Column(name = "max_classes_per_day")
    private Integer maxClassesPerDay = 6;
    
    @ManyToMany(fetch = FetchType.EAGER)
    @JoinTable(
        name = "batch_subjects",
        joinColumns = @JoinColumn(name = "batch_id"),
        inverseJoinColumns = @JoinColumn(name = "subject_id")
    )
    private Set<Subject> subjects = new HashSet<>();
    
    @Column(name = "is_active")
    private boolean isActive = true;
    
    public Batch() {}
    
    public Batch(String name, String code, String department, String programType, Integer semester) {
        this.name = name;
        this.code = code;
        this.department = department;
        this.programType = programType;
        this.semester = semester;
    }
    
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    
    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }
    
    public String getDepartment() { return department; }
    public void setDepartment(String department) { this.department = department; }
    
    public String getProgramType() { return programType; }
    public void setProgramType(String programType) { this.programType = programType; }
    
    public Integer getSemester() { return semester; }
    public void setSemester(Integer semester) { this.semester = semester; }
    
    public Integer getStudentCount() { return studentCount; }
    public void setStudentCount(Integer studentCount) { this.studentCount = studentCount; }
    
    public Integer getMaxClassesPerDay() { return maxClassesPerDay; }
    public void setMaxClassesPerDay(Integer maxClassesPerDay) { this.maxClassesPerDay = maxClassesPerDay; }
    
    public Set<Subject> getSubjects() { return subjects; }
    public void setSubjects(Set<Subject> subjects) { this.subjects = subjects; }
    
    public boolean isActive() { return isActive; }
    public void setActive(boolean active) { isActive = active; }
}
