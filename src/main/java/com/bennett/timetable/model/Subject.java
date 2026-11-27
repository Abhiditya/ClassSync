package com.bennett.timetable.model;

import jakarta.persistence.*;
import java.util.HashSet;
import java.util.Set;

@Entity
@Table(name = "subjects")
public class Subject {
    
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    
    @Column(nullable = false)
    private String name;
    
    @Column(unique = true, nullable = false)
    private String code;
    
    @Column(nullable = false)
    private String department;
    
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Type type;
    
    @Column(name = "sessions_per_week")
    private Integer sessionsPerWeek = 3;
    
    @Column(name = "is_elective")
    private boolean isElective = false;
    
    @Column(name = "elective_group")
    private String electiveGroup;
    
    @ManyToMany(fetch = FetchType.EAGER)
    @JoinTable(
        name = "subject_faculty",
        joinColumns = @JoinColumn(name = "subject_id"),
        inverseJoinColumns = @JoinColumn(name = "faculty_id")
    )
    private Set<User> faculty = new HashSet<>();
    
    @Column(name = "requires_lab")
    private boolean requiresLab = false;
    
    @Column(name = "is_active")
    private boolean isActive = true;
    
    public enum Type {
        THEORY, LAB, ELECTIVE
    }
    
    public Subject() {}
    
    public Subject(String name, String code, String department, Type type) {
        this.name = name;
        this.code = code;
        this.department = department;
        this.type = type;
    }
    
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    
    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }
    
    public String getDepartment() { return department; }
    public void setDepartment(String department) { this.department = department; }
    
    public Type getType() { return type; }
    public void setType(Type type) { this.type = type; }
    
    public Integer getSessionsPerWeek() { return sessionsPerWeek; }
    public void setSessionsPerWeek(Integer sessionsPerWeek) { this.sessionsPerWeek = sessionsPerWeek; }
    
    public boolean isElective() { return isElective; }
    public void setElective(boolean elective) { isElective = elective; }
    
    public String getElectiveGroup() { return electiveGroup; }
    public void setElectiveGroup(String electiveGroup) { this.electiveGroup = electiveGroup; }
    
    public Set<User> getFaculty() { return faculty; }
    public void setFaculty(Set<User> faculty) { this.faculty = faculty; }
    
    public boolean isRequiresLab() { return requiresLab; }
    public void setRequiresLab(boolean requiresLab) { this.requiresLab = requiresLab; }
    
    public boolean isActive() { return isActive; }
    public void setActive(boolean active) { isActive = active; }
}
