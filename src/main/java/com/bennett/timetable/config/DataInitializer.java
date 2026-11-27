package com.bennett.timetable.config;

import com.bennett.timetable.model.*;
import com.bennett.timetable.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.util.HashSet;
import java.util.List;
import java.util.ArrayList;
import java.util.Arrays;

@Component
public class DataInitializer implements CommandLineRunner {
    
    @Autowired
    private UserRepository userRepository;
    
    @Autowired
    private SubjectRepository subjectRepository;
    
    @Autowired
    private RoomRepository roomRepository;
    
    @Autowired
    private BatchRepository batchRepository;
    
    @Autowired
    private TimetableRepository timetableRepository;
    
    @Autowired
    private ConfigurationRepository configurationRepository;
    
    @Autowired
    private TimetableSlotRepository timetableSlotRepository;
    
    @Autowired
    private PasswordEncoder passwordEncoder;
    
    @Override
    public void run(String... args) {
        initializeData();
    }
    
    private void initializeData() {
        // Only initialize if no data exists
        if (userRepository.count() > 0) {
            return;
        }
        
        // Create default configuration
        Configuration config = new Configuration();
        config.setInstituteName("Bennett University");
        config.setAcademicYear("2024-2025");
        config.setSemesterName("Fall 2024");
        config.setWorkingDays(5);
        config.setMaxClassesPerDay(6);
        config.setLabSlotsPerWeek(2);
        config.setStartTime("09:00");
        config.setSlotDuration(60);
        configurationRepository.save(config);
        
        // Create Admin user
        User admin = new User();
        admin.setName("Admin User");
        admin.setEmail("admin@bennett.edu.in");
        admin.setPassword(passwordEncoder.encode("admin123"));
        admin.setRole(User.Role.ADMIN);
        admin.setDepartment("Administration");
        userRepository.save(admin);
        
        // Create Faculty users
        User faculty1 = new User();
        faculty1.setName("Dr. A. Sharma");
        faculty1.setEmail("sharma@bennett.edu.in");
        faculty1.setPassword(passwordEncoder.encode("faculty123"));
        faculty1.setRole(User.Role.FACULTY);
        faculty1.setDepartment("CSE");
        userRepository.save(faculty1);
        
        User faculty2 = new User();
        faculty2.setName("Prof. P. Gupta");
        faculty2.setEmail("gupta@bennett.edu.in");
        faculty2.setPassword(passwordEncoder.encode("faculty123"));
        faculty2.setRole(User.Role.FACULTY);
        faculty2.setDepartment("CSE");
        userRepository.save(faculty2);
        
        User faculty3 = new User();
        faculty3.setName("Dr. R. Kumar");
        faculty3.setEmail("kumar@bennett.edu.in");
        faculty3.setPassword(passwordEncoder.encode("faculty123"));
        faculty3.setRole(User.Role.FACULTY);
        faculty3.setDepartment("ECE");
        userRepository.save(faculty3);
        
        User faculty4 = new User();
        faculty4.setName("Prof. S. Verma");
        faculty4.setEmail("verma@bennett.edu.in");
        faculty4.setPassword(passwordEncoder.encode("faculty123"));
        faculty4.setRole(User.Role.FACULTY);
        faculty4.setDepartment("CSE");
        userRepository.save(faculty4);
        
        // Add faculty from the provided subject data
        User faculty5 = new User();
        faculty5.setName("Dr. Arindam Das");
        faculty5.setEmail("arindam.das@bennett.edu.in");
        faculty5.setPassword(passwordEncoder.encode("faculty123"));
        faculty5.setRole(User.Role.FACULTY);
        faculty5.setDepartment("CSE");
        userRepository.save(faculty5);
        
        User faculty6 = new User();
        faculty6.setName("Prof. Sunita Reddy");
        faculty6.setEmail("sunita.reddy@bennett.edu.in");
        faculty6.setPassword(passwordEncoder.encode("faculty123"));
        faculty6.setRole(User.Role.FACULTY);
        faculty6.setDepartment("CSE");
        userRepository.save(faculty6);
        
        User faculty7 = new User();
        faculty7.setName("Dr. Rajesh Khanna");
        faculty7.setEmail("rajesh.khanna@bennett.edu.in");
        faculty7.setPassword(passwordEncoder.encode("faculty123"));
        faculty7.setRole(User.Role.FACULTY);
        faculty7.setDepartment("CSE");
        userRepository.save(faculty7);
        
        User faculty8 = new User();
        faculty8.setName("Prof. Amitav Ghosh");
        faculty8.setEmail("amitav.ghosh@bennett.edu.in");
        faculty8.setPassword(passwordEncoder.encode("faculty123"));
        faculty8.setRole(User.Role.FACULTY);
        faculty8.setDepartment("CSE");
        userRepository.save(faculty8);
        
        User faculty9 = new User();
        faculty9.setName("Dr. Meenakshi Iyer");
        faculty9.setEmail("meenakshi.iyer@bennett.edu.in");
        faculty9.setPassword(passwordEncoder.encode("faculty123"));
        faculty9.setRole(User.Role.FACULTY);
        faculty9.setDepartment("ECE");
        userRepository.save(faculty9);
        
        User faculty10 = new User();
        faculty10.setName("Prof. Vikram Sarabhai");
        faculty10.setEmail("vikram.sarabhai@bennett.edu.in");
        faculty10.setPassword(passwordEncoder.encode("faculty123"));
        faculty10.setRole(User.Role.FACULTY);
        faculty10.setDepartment("ECE");
        userRepository.save(faculty10);
        
        User faculty11 = new User();
        faculty11.setName("Dr. S. Chatterjee");
        faculty11.setEmail("s.chatterjee@bennett.edu.in");
        faculty11.setPassword(passwordEncoder.encode("faculty123"));
        faculty11.setRole(User.Role.FACULTY);
        faculty11.setDepartment("ECE");
        userRepository.save(faculty11);
        
        User faculty12 = new User();
        faculty12.setName("Prof. Neha Kapoor");
        faculty12.setEmail("neha.kapoor@bennett.edu.in");
        faculty12.setPassword(passwordEncoder.encode("faculty123"));
        faculty12.setRole(User.Role.FACULTY);
        faculty12.setDepartment("ECE");
        userRepository.save(faculty12);
        
        User faculty13 = new User();
        faculty13.setName("Dr. G. Viswanathan");
        faculty13.setEmail("g.viswanathan@bennett.edu.in");
        faculty13.setPassword(passwordEncoder.encode("faculty123"));
        faculty13.setRole(User.Role.FACULTY);
        faculty13.setDepartment("ME");
        userRepository.save(faculty13);
        
        User faculty14 = new User();
        faculty14.setName("Prof. Hitesh Mehra");
        faculty14.setEmail("hitesh.mehra@bennett.edu.in");
        faculty14.setPassword(passwordEncoder.encode("faculty123"));
        faculty14.setRole(User.Role.FACULTY);
        faculty14.setDepartment("ME");
        userRepository.save(faculty14);
        
        User faculty15 = new User();
        faculty15.setName("Dr. Anil Kulkarni");
        faculty15.setEmail("anil.kulkarni@bennett.edu.in");
        faculty15.setPassword(passwordEncoder.encode("faculty123"));
        faculty15.setRole(User.Role.FACULTY);
        faculty15.setDepartment("ME");
        userRepository.save(faculty15);
        
        User faculty16 = new User();
        faculty16.setName("Prof. Sanjay Deshmukh");
        faculty16.setEmail("sanjay.deshmukh@bennett.edu.in");
        faculty16.setPassword(passwordEncoder.encode("faculty123"));
        faculty16.setRole(User.Role.FACULTY);
        faculty16.setDepartment("ME");
        userRepository.save(faculty16);
        
        // Create Student users
        User student1 = new User();
        student1.setName("Rahul Singh");
        student1.setEmail("rahul.singh@bennett.edu.in");
        student1.setPassword(passwordEncoder.encode("student123"));
        student1.setRole(User.Role.STUDENT);
        student1.setDepartment("CSE");
        userRepository.save(student1);
        
        User student2 = new User();
        student2.setName("Priya Patel");
        student2.setEmail("priya.patel@bennett.edu.in");
        student2.setPassword(passwordEncoder.encode("student123"));
        student2.setRole(User.Role.STUDENT);
        student2.setDepartment("ECE");
        userRepository.save(student2);
        
        // Create Rooms
        Room room1 = new Room("Classroom 101", "101", Room.Type.CLASSROOM, 60);
        room1.setFloor("1");
        room1.setHasProjector(true);
        room1.setHasAC(true);
        roomRepository.save(room1);
        
        Room room2 = new Room("Classroom 102", "102", Room.Type.CLASSROOM, 60);
        room2.setFloor("1");
        room2.setHasProjector(true);
        room2.setHasAC(true);
        roomRepository.save(room2);
        
        Room room3 = new Room("Classroom 103", "103", Room.Type.CLASSROOM, 60);
        room3.setFloor("1");
        room3.setHasProjector(true);
        room3.setHasAC(true);
        roomRepository.save(room3);
        
        Room room4 = new Room("Computer Lab 1", "Lab 1", Room.Type.COMPUTER_LAB, 40);
        room4.setFloor("2");
        room4.setHasProjector(true);
        room4.setHasAC(true);
        room4.setHasLabSystems(true);
        roomRepository.save(room4);
        
        Room room5 = new Room("Computer Lab 2", "Lab 2", Room.Type.COMPUTER_LAB, 40);
        room5.setFloor("2");
        room5.setHasProjector(true);
        room5.setHasAC(true);
        room5.setHasLabSystems(true);
        roomRepository.save(room5);
        
        Room room6 = new Room("Seminar Hall", "SH", Room.Type.SEMINAR_HALL, 120);
        room6.setFloor("G");
        room6.setHasProjector(true);
        room6.setHasAC(true);
        roomRepository.save(room6);
        
        Room room7 = new Room("Electronics Lab", "EL-1", Room.Type.COMPUTER_LAB, 30);
        room7.setFloor("2");
        room7.setHasProjector(true);
        room7.setHasAC(true);
        room7.setHasLabSystems(true);
        roomRepository.save(room7);
        
        Room room8 = new Room("Workshop", "WS-1", Room.Type.LABORATORY, 25);
        room8.setFloor("0");
        room8.setHasAC(true);
        roomRepository.save(room8);
        
        // Create Subjects from provided data
        Subject cs301 = new Subject("Design & Analysis of Algorithms", "CS-301", "CSE", Subject.Type.THEORY);
        cs301.setSessionsPerWeek(4);
        cs301.setFaculty(new HashSet<>() {{ add(faculty1); }}); // Dr. A. Sharma
        subjectRepository.save(cs301);
        
        Subject cs302 = new Subject("Database Management Systems", "CS-302", "CSE", Subject.Type.THEORY);
        cs302.setSessionsPerWeek(3);
        cs302.setFaculty(new HashSet<>() {{ add(faculty6); }}); // Prof. Sunita Reddy
        subjectRepository.save(cs302);
        
        Subject cs303 = new Subject("Operating Systems Lab", "CS-303", "CSE", Subject.Type.LAB);
        cs303.setSessionsPerWeek(2);
        cs303.setRequiresLab(true);
        cs303.setFaculty(new HashSet<>() {{ add(faculty7); }}); // Dr. Rajesh Khanna
        subjectRepository.save(cs303);
        
        Subject cs304 = new Subject("Theory of Computation", "CS-304", "CSE", Subject.Type.THEORY);
        cs304.setSessionsPerWeek(3);
        cs304.setFaculty(new HashSet<>() {{ add(faculty8); }}); // Prof. Amitav Ghosh
        subjectRepository.save(cs304);
        
        Subject ec201 = new Subject("Digital Electronics", "EC-201", "ECE", Subject.Type.THEORY);
        ec201.setSessionsPerWeek(4);
        ec201.setFaculty(new HashSet<>() {{ add(faculty9); }}); // Dr. Meenakshi Iyer
        subjectRepository.save(ec201);
        
        Subject ec202 = new Subject("Signals and Systems", "EC-202", "ECE", Subject.Type.THEORY);
        ec202.setSessionsPerWeek(4);
        ec202.setFaculty(new HashSet<>() {{ add(faculty10); }}); // Prof. Vikram Sarabhai
        subjectRepository.save(ec202);
        
        Subject ec203 = new Subject("Microprocessor & Controller", "EC-203", "ECE", Subject.Type.LAB);
        ec203.setSessionsPerWeek(3);
        ec203.setRequiresLab(true);
        ec203.setFaculty(new HashSet<>() {{ add(faculty11); }}); // Dr. S. Chatterjee
        subjectRepository.save(ec203);
        
        Subject ec204 = new Subject("Analog Communications", "EC-204", "ECE", Subject.Type.THEORY);
        ec204.setSessionsPerWeek(3);
        ec204.setFaculty(new HashSet<>() {{ add(faculty12); }}); // Prof. Neha Kapoor
        subjectRepository.save(ec204);
        
        Subject me101 = new Subject("Thermodynamics", "ME-101", "ME", Subject.Type.THEORY);
        me101.setSessionsPerWeek(4);
        me101.setFaculty(new HashSet<>() {{ add(faculty13); }}); // Dr. G. Viswanathan
        subjectRepository.save(me101);
        
        Subject me102 = new Subject("Strength of Materials", "ME-102", "ME", Subject.Type.THEORY);
        me102.setSessionsPerWeek(3);
        me102.setFaculty(new HashSet<>() {{ add(faculty14); }}); // Prof. Hitesh Mehra
        subjectRepository.save(me102);
        
        Subject me103 = new Subject("Manufacturing Processes", "ME-103", "ME", Subject.Type.LAB);
        me103.setSessionsPerWeek(3);
        me103.setRequiresLab(true);
        me103.setFaculty(new HashSet<>() {{ add(faculty15); }}); // Dr. Anil Kulkarni
        subjectRepository.save(me103);
        
        Subject me104 = new Subject("Fluid Mechanics", "ME-104", "ME", Subject.Type.THEORY);
        me104.setSessionsPerWeek(4);
        me104.setFaculty(new HashSet<>() {{ add(faculty16); }}); // Prof. Sanjay Deshmukh
        subjectRepository.save(me104);
        
        // Create Batches for each department
        Batch cseBatch = new Batch("CSE Section A", "CSE-A", "CSE", "UG", 5);
        cseBatch.setStudentCount(60);
        cseBatch.setSubjects(new HashSet<>() {{ 
            add(cs301); 
            add(cs302); 
            add(cs303); 
            add(cs304); 
        }});
        batchRepository.save(cseBatch);
        
        Batch eceBatch = new Batch("ECE Section A", "ECE-A", "ECE", "UG", 5);
        eceBatch.setStudentCount(55);
        eceBatch.setSubjects(new HashSet<>() {{ 
            add(ec201); 
            add(ec202); 
            add(ec203); 
            add(ec204); 
        }});
        batchRepository.save(eceBatch);
        
        Batch meBatch = new Batch("ME Section A", "ME-A", "ME", "UG", 5);
        meBatch.setStudentCount(50);
        meBatch.setSubjects(new HashSet<>() {{ 
            add(me101); 
            add(me102); 
            add(me103); 
            add(me104); 
        }});
        batchRepository.save(meBatch);
        
                
        // Create Timetable Draft
        Timetable timetable = new Timetable();
        timetable.setName("Fall 2024 Timetable");
        timetable.setSemesterName("Fall 2024");
        timetable.setAcademicYear("2024-2025");
        timetable.setWorkingDays(5);
        timetable.setVersion(1);
        timetable.setPublished(false);
        timetable = timetableRepository.save(timetable);
        
        // Generate sample timetable slots
        generateSampleTimetableSlots(timetable, cseBatch, eceBatch, meBatch, roomRepository.findAll());
        
        // Publish the timetable
        timetable.setPublished(true);
        timetable.setPublishedAt(java.time.LocalDateTime.now());
        timetableRepository.save(timetable);
        
        System.out.println("Sample data initialized successfully!");
        System.out.println("Login credentials:");
        System.out.println("Admin: admin@bennett.edu.in / admin123");
        System.out.println("Faculty: sharma@bennett.edu.in / faculty123");
        System.out.println("Student: rahul.singh@bennett.edu.in / student123");
    }
    
    private void generateSampleTimetableSlots(Timetable timetable, Batch cseBatch, Batch eceBatch, Batch meBatch, List<Room> rooms) {
        String[] days = {"Monday", "Tuesday", "Wednesday", "Thursday", "Friday"};
        String[] timeSlots = {"09:00", "10:00", "11:00", "12:00", "14:00", "15:00"};
        
        // Get subjects for each batch
        List<Subject> cseSubjects = new ArrayList<>(cseBatch.getSubjects());
        List<Subject> eceSubjects = new ArrayList<>(eceBatch.getSubjects());
        List<Subject> meSubjects = new ArrayList<>(meBatch.getSubjects());
        
        // Generate slots for CSE batch
        generateBatchSlots(timetable, cseBatch, cseSubjects, rooms, days, timeSlots);
        
        // Generate slots for ECE batch
        generateBatchSlots(timetable, eceBatch, eceSubjects, rooms, days, timeSlots);
        
        // Generate slots for ME batch
        generateBatchSlots(timetable, meBatch, meSubjects, rooms, days, timeSlots);
    }
    
    private void generateBatchSlots(Timetable timetable, Batch batch, List<Subject> subjects, List<Room> rooms, String[] days, String[] timeSlots) {
        int subjectIndex = 0;
        
        for (String day : days) {
            for (int slotIndex = 0; slotIndex < timeSlots.length; slotIndex++) {
                // Skip lunch break
                if (slotIndex == 3) continue;
                
                Subject subject = subjects.get(subjectIndex % subjects.size());
                Room room = rooms.get(slotIndex % rooms.size());
                
                // Get faculty for this subject
                User faculty = subject.getFaculty().iterator().next();
                
                TimetableSlot slot = new TimetableSlot();
                slot.setTimetable(timetable);
                slot.setBatch(batch);
                slot.setSubject(subject);
                slot.setFaculty(faculty);
                slot.setRoom(room);
                slot.setDay(day);
                slot.setTimeSlotIndex(slotIndex);
                slot.setStartTime(java.time.LocalTime.parse(timeSlots[slotIndex]));
                slot.setEndTime(java.time.LocalTime.parse(timeSlots[slotIndex]).plusHours(1));
                slot.setType(TimetableSlot.Type.valueOf(subject.getType().name()));
                slot.setPublished(true);
                slot.setConflict(false);
                
                timetableSlotRepository.save(slot);
                subjectIndex++;
            }
        }
    }
}
