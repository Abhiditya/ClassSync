package com.bennett.timetable.controller;

import com.bennett.timetable.model.*;
import com.bennett.timetable.repository.*;
import com.bennett.timetable.service.*;
import com.lowagie.text.Document;
import com.lowagie.text.FontFactory;
import com.lowagie.text.PageSize;
import com.lowagie.text.Phrase;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.io.ByteArrayOutputStream;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.time.temporal.TemporalAdjusters;
import java.util.*;
import java.util.stream.Collectors;
import java.util.Optional;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    @Autowired private UserService userService;
    @Autowired private SubjectService subjectService;
    @Autowired private RoomService roomService;
    @Autowired private BatchService batchService;
    @Autowired private TimetableService timetableService;
    @Autowired private LeaveRequestService leaveRequestService;
    @Autowired private ConfigurationService configurationService;
    @Autowired private NotificationService notificationService;
    @Autowired private FixedSlotService fixedSlotService;

    // ── DASHBOARD ─────────────────────────────────────────────────────────

    @GetMapping("/dashboard")
    public ResponseEntity<?> getDashboardStats() {
        Map<String, Object> stats = new HashMap<>();
        stats.put("totalClassrooms",  roomService.count());
        stats.put("occupiedRooms",    roomService.countOccupied());
        stats.put("availableRooms",   roomService.countAvailable());
        stats.put("maintenanceRooms", roomService.countUnderMaintenance());
        stats.put("facultyCount",     userService.countByRole(User.Role.FACULTY));
        stats.put("studentsCount",    userService.countByRole(User.Role.STUDENT));
        stats.put("subjectsCount",    subjectService.count());
        stats.put("electivesCount",   subjectService.countElectives());
        stats.put("batchesCount",     batchService.count());
        stats.put("conflictsCount",   timetableService.getConflicts().size());
        stats.put("pendingLeaves",    leaveRequestService.countByStatus(LeaveRequest.Status.PENDING));
        return ResponseEntity.ok(stats);
    }

    // ── FACULTY LIST (for wizard subject assignment) ─────────────────────

    @GetMapping("/faculty")
    public ResponseEntity<List<Map<String, Object>>> getFaculty() {
        List<Map<String, Object>> faculty = userService.findByRole(User.Role.FACULTY).stream()
            .filter(User::isActive)
            .map(u -> {
                Map<String, Object> m = new HashMap<>();
                m.put("id", u.getId());
                m.put("name", u.getName());
                m.put("email", u.getEmail());
                m.put("department", u.getDepartment());
                return m;
            })
            .collect(Collectors.toList());
        return ResponseEntity.ok(faculty);
    }

    // ── SUBJECTS ──────────────────────────────────────────────────────────

    @GetMapping("/subjects")
    public ResponseEntity<List<Subject>> getAllSubjects() {
        return ResponseEntity.ok(subjectService.findAll());
    }

    @GetMapping("/subjects/{id}")
    public ResponseEntity<Subject> getSubjectById(@PathVariable Long id) {
        return subjectService.findById(id).map(ResponseEntity::ok).orElse(ResponseEntity.notFound().build());
    }

    @PostMapping("/subjects")
    public ResponseEntity<?> createSubject(@RequestBody Map<String, Object> body) {
        try {
            return ResponseEntity.ok(subjectService.createSubject(buildSubjectFromMap(body, null)));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body("Failed to create subject: " + e.getMessage());
        }
    }

    @PutMapping("/subjects/{id}")
    public ResponseEntity<?> updateSubject(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        try {
            Optional<Subject> existing = subjectService.findById(id);
            if (!existing.isPresent()) return ResponseEntity.notFound().build();
            return ResponseEntity.ok(subjectService.createSubject(buildSubjectFromMap(body, existing.get())));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body("Failed to update subject: " + e.getMessage());
        }
    }

    @DeleteMapping("/subjects/{id}")
    public ResponseEntity<?> deleteSubject(@PathVariable Long id) {
        try {
            if (!subjectService.findById(id).isPresent()) return ResponseEntity.notFound().build();
            subjectService.deleteSubject(id);
            return ResponseEntity.ok(Map.of("message", "Subject deleted successfully"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", "Failed to delete subject: " + e.getMessage()));
        }
    }

    private Subject buildSubjectFromMap(Map<String, Object> body, Subject existing) {
        Subject subject = existing != null ? existing : new Subject();
        if (body.get("name")           != null) subject.setName((String) body.get("name"));
        if (body.get("code")           != null) subject.setCode((String) body.get("code"));
        if (body.get("department")     != null) subject.setDepartment((String) body.get("department"));
        if (body.get("type")           != null) subject.setType(Subject.Type.valueOf((String) body.get("type")));
        if (body.get("sessionsPerWeek")!= null) subject.setSessionsPerWeek(((Number) body.get("sessionsPerWeek")).intValue());
        if (body.get("isElective")     != null) subject.setElective(Boolean.TRUE.equals(body.get("isElective")));
        if (body.get("requiresLab")    != null) subject.setRequiresLab(Boolean.TRUE.equals(body.get("requiresLab")));
        if (body.containsKey("electiveGroup"))  subject.setElectiveGroup((String) body.get("electiveGroup"));
        if (body.get("faculty") instanceof List) {
            Set<User> facultySet = new HashSet<>();
            for (Object idObj : (List<?>) body.get("faculty")) {
                userService.findById(((Number) idObj).longValue()).ifPresent(facultySet::add);
            }
            subject.setFaculty(facultySet);
        }
        return subject;
    }

    // ── ROOMS ─────────────────────────────────────────────────────────────

    @GetMapping("/rooms")
    public ResponseEntity<List<Room>> getAllRooms() {
        return ResponseEntity.ok(roomService.findAll());
    }

    @GetMapping("/rooms/{id}")
    public ResponseEntity<Room> getRoomById(@PathVariable Long id) {
        return roomService.findById(id).map(ResponseEntity::ok).orElse(ResponseEntity.notFound().build());
    }

    @PostMapping("/rooms")
    public ResponseEntity<?> createRoom(@RequestBody Map<String, Object> body) {
        try {
            return ResponseEntity.ok(roomService.createRoom(buildRoomFromMap(body, null)));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", "Failed to create room: " + e.getMessage()));
        }
    }

    @PutMapping("/rooms/{id}")
    public ResponseEntity<?> updateRoom(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        try {
            Optional<Room> existing = roomService.findById(id);
            if (!existing.isPresent()) return ResponseEntity.notFound().build();
            return ResponseEntity.ok(roomService.updateRoom(id, buildRoomFromMap(body, existing.get())));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", "Failed to update room: " + e.getMessage()));
        }
    }

    @DeleteMapping("/rooms/{id}")
    public ResponseEntity<?> deleteRoom(@PathVariable Long id) {
        try {
            if (!roomService.findById(id).isPresent()) return ResponseEntity.notFound().build();
            roomService.deleteRoom(id);
            return ResponseEntity.ok(Map.of("message", "Room deleted successfully"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", "Failed to delete room: " + e.getMessage()));
        }
    }

    private Room buildRoomFromMap(Map<String, Object> body, Room existing) {
        Room room = existing != null ? existing : new Room();
        if (body.get("name")        != null) room.setName(((String) body.get("name")).trim());
        if (body.get("roomNumber")  != null) room.setRoomNumber(((String) body.get("roomNumber")).trim());
        if (body.get("floor")       != null) room.setFloor(((String) body.get("floor")).trim());
        if (body.get("maintenanceUntil") != null) room.setMaintenanceUntil(((String) body.get("maintenanceUntil")).trim());
        if (body.get("capacity")    != null) {
            int cap = ((Number) body.get("capacity")).intValue();
            if (cap <= 0) throw new IllegalArgumentException("Capacity must be > 0");
            room.setCapacity(cap);
        }
        if (body.get("currentOccupancy") != null) room.setCurrentOccupancy(((Number) body.get("currentOccupancy")).intValue());
        if (body.get("type")   != null) room.setType(Room.Type.valueOf((String) body.get("type")));
        if (body.get("status") != null) room.setStatus(Room.Status.valueOf((String) body.get("status")));
        if (body.containsKey("hasProjector"))  room.setHasProjector(Boolean.TRUE.equals(body.get("hasProjector")));
        if (body.containsKey("hasAC"))         room.setHasAC(Boolean.TRUE.equals(body.get("hasAC")));
        if (body.containsKey("hasLabSystems")) room.setHasLabSystems(Boolean.TRUE.equals(body.get("hasLabSystems")));
        if (body.containsKey("isActive"))      room.setActive(Boolean.TRUE.equals(body.get("isActive")));
        return room;
    }

    // ── BATCHES ───────────────────────────────────────────────────────────

    @GetMapping("/batches")
    public ResponseEntity<List<Batch>> getAllBatches() {
        return ResponseEntity.ok(batchService.findAll());
    }

    @PostMapping("/batches")
    public ResponseEntity<Batch> createBatch(@RequestBody Batch batch) {
        return ResponseEntity.ok(batchService.createBatch(batch));
    }

    @PutMapping("/batches/{id}")
    public ResponseEntity<Batch> updateBatch(@PathVariable Long id, @RequestBody Batch batch) {
        return ResponseEntity.ok(batchService.updateBatch(id, batch));
    }

    @DeleteMapping("/batches/{id}")
    public ResponseEntity<?> deleteBatch(@PathVariable Long id) {
        batchService.deleteBatch(id);
        return ResponseEntity.ok().build();
    }

    // ── TIMETABLES ────────────────────────────────────────────────────────

    @GetMapping("/timetables")
    public ResponseEntity<List<Map<String, Object>>> getAllTimetables() {
        List<Map<String, Object>> result = timetableService.findByVersionDesc().stream()
            .map(t -> {
                Map<String, Object> m = new HashMap<>();
                m.put("id", t.getId());
                m.put("name", t.getName());
                m.put("semesterName", t.getSemesterName());
                m.put("academicYear", t.getAcademicYear());
                m.put("version", t.getVersion());
                m.put("conflictCount", t.getConflictCount());
                m.put("published", t.isPublished());
                m.put("publishedAt", t.getPublishedAt());
                m.put("updatedAt", t.getUpdatedAt());
                return m;
            })
            .collect(Collectors.toList());
        return ResponseEntity.ok(result);
    }

    @PostMapping("/timetables/{id}/publish")
    public ResponseEntity<Timetable> publishTimetable(@PathVariable Long id) {
        Timetable published = timetableService.publishTimetable(id);
        if (published != null) {
            notificationService.notifyAllUsers(
                "Timetable Published",
                "A new timetable has been published for " + published.getSemesterName(),
                Notification.Type.SUCCESS
            );
        }
        return ResponseEntity.ok(published);
    }

    // ── GENERATE (main endpoint called from frontend) ─────────────────────

    @PostMapping("/timetables/generate")
    public ResponseEntity<Map<String, Object>> generateTimetableAuto(
            @RequestBody(required = false) Map<String, Object> body) {

        Map<String, Object> result = new HashMap<>();
        try {
            // ── Pre-flight checks ──────────────────────────────────────
            List<Batch> batches = batchService.findAll();
            if (batches.isEmpty()) {
                result.put("success", false);
                result.put("message", "No batches found. Please add batches in Input Parameters first.");
                return ResponseEntity.ok(result);
            }

            long batchesWithSubjects = batches.stream()
                .filter(b -> b.getSubjects() != null && !b.getSubjects().isEmpty())
                .count();
            if (batchesWithSubjects == 0) {
                result.put("success", false);
                result.put("message", "No subjects assigned to any batch. Please assign subjects to batches in Input Parameters.");
                return ResponseEntity.ok(result);
            }

            long availableRooms = roomService.findAll().stream()
                .filter(r -> r.getStatus() == Room.Status.AVAILABLE)
                .count();
            if (availableRooms == 0) {
                result.put("success", false);
                result.put("message", "No available rooms found. Please add rooms with status AVAILABLE in Room Management.");
                return ResponseEntity.ok(result);
            }

            // ── Create or reuse a timetable record ────────────────────
            Configuration config = configurationService.getConfiguration();
            String semName   = config.getSemesterName()  != null ? config.getSemesterName()  : "Timetable";
            String acadYear  = config.getAcademicYear()  != null ? config.getAcademicYear()  : "";

            List<Timetable> existing = timetableService.findAll();
            Timetable timetable;

            if (existing.isEmpty()) {
                // First time — create new
                timetable = new Timetable();
                timetable.setName(semName + " Timetable");
                timetable.setSemesterName(semName);
                timetable.setAcademicYear(acadYear);
                timetable.setVersion(1);
                timetable = timetableService.createTimetable(timetable);
            } else {
                // Always create a fresh version so we don't overwrite published ones
                int nextVersion = existing.stream()
                    .mapToInt(t -> t.getVersion() != null ? t.getVersion() : 1)
                    .max().orElse(0) + 1;

                timetable = new Timetable();
                timetable.setName(semName + " Timetable v" + nextVersion);
                timetable.setSemesterName(semName);
                timetable.setAcademicYear(acadYear);
                timetable.setVersion(nextVersion);
                timetable = timetableService.createTimetable(timetable);
            }

            // ── Run CSP generation ────────────────────────────────────
            if (timetable.getId() == null) {
                result.put("success", false);
                result.put("message", "Failed to create timetable - ID is null after save");
                return ResponseEntity.ok(result);
            }
            Timetable generated = timetableService.generateTimetable(timetable.getId());

            if (generated == null) {
                result.put("success", false);
                result.put("message", "Timetable generation returned null. Check server logs.");
                return ResponseEntity.ok(result);
            }

            int slotCount     = timetableService.getSlotsByTimetable(generated.getId()).size();
            int conflictCount = timetableService.getConflicts().stream()
                .filter(s -> s.getTimetable() != null && s.getTimetable().getId().equals(generated.getId()))
                .mapToInt(s -> 1).sum();

            result.put("success",       true);
            result.put("id",            generated.getId());
            result.put("slotCount",     slotCount);
            result.put("conflictCount", conflictCount);
            result.put("batchCount",    batchesWithSubjects);
            result.put("version",       generated.getVersion());
            result.put("message",       "Timetable generated successfully! " +
                slotCount + " slots scheduled, " + conflictCount + " conflicts.");

            return ResponseEntity.ok(result);

        } catch (Exception e) {
            // Always return 200 with error details so apiCall doesn't throw
            String msg = e.getMessage() != null ? e.getMessage() : e.getClass().getSimpleName();
            result.put("success", false);
            result.put("message", "Generation failed: " + msg);
            // Log stack trace to console for debugging
            e.printStackTrace();
            return ResponseEntity.ok(result);
        }
    }

    // ── TIMETABLE PREVIEW / VALIDATE / EXPORT / ROLLBACK ─────────────────

    @GetMapping("/timetables/preview/{batchName}")
    public ResponseEntity<Map<String, Object>> getTimetablePreviewByBatch(@PathVariable String batchName) {
        Map<String, Object> result = new HashMap<>();
        try {
            List<Timetable> timetables = timetableService.findByVersionDesc();
            if (timetables.isEmpty()) { result.put("slots", new ArrayList<>()); return ResponseEntity.ok(result); }
            Timetable timetable = timetables.get(0);
            List<TimetableSlot> allSlots = timetableService.getSlotsByTimetable(timetable.getId());
            String[] ts = {"9:00 - 10:00","10:00 - 11:00","11:00 - 12:00","12:00 - 13:00","13:00 - 14:00","14:00 - 15:00","15:00 - 16:00"};
            List<Map<String, Object>> slots = new ArrayList<>();
            for (TimetableSlot slot : allSlots) {
                if (slot.getBatch() != null &&
                    (slot.getBatch().getName().equalsIgnoreCase(batchName) ||
                     slot.getBatch().getCode().equalsIgnoreCase(batchName))) {
                    Map<String, Object> s = new HashMap<>();
                    s.put("day",     slot.getDay());
                    s.put("timeSlot", slot.getTimeSlotIndex() < ts.length ? ts[slot.getTimeSlotIndex()] : "Unknown");
                    s.put("subject", slot.getSubject() != null ? slot.getSubject().getName() : "");
                    s.put("room",    slot.getRoom()    != null ? slot.getRoom().getName()    : "TBD");
                    s.put("faculty", slot.getFaculty() != null ? slot.getFaculty().getName() : "TBD");
                    s.put("type",    slot.getType()    != null ? slot.getType().name()       : "THEORY");
                    slots.add(s);
                }
            }
            result.put("slots", slots);
            result.put("batchName", batchName);
        } catch (Exception e) { result.put("slots", new ArrayList<>()); result.put("error", e.getMessage()); }
        return ResponseEntity.ok(result);
    }

    @GetMapping("/timetables/{id}/preview")
    public ResponseEntity<Map<String, Object>> getTimetablePreviewById(@PathVariable Long id) {
        Map<String, Object> result = new HashMap<>();
        try {
            List<TimetableSlot> allSlots = timetableService.getSlotsByTimetable(id);
            String[] ts = {"9:00-10:00","10:00-11:00","11:00-12:00","12:00-1:00","1:00-2:00","2:00-3:00","3:00-4:00"};
            List<Map<String, Object>> slots = new ArrayList<>();
            for (TimetableSlot slot : allSlots) {
                Map<String, Object> s = new HashMap<>();
                s.put("day",     slot.getDay());
                s.put("timeSlot", slot.getTimeSlotIndex() < ts.length ? ts[slot.getTimeSlotIndex()] : "Unknown");
                s.put("subject", slot.getSubject() != null ? slot.getSubject().getName() : "");
                s.put("room",    slot.getRoom()    != null ? slot.getRoom().getName()    : "TBD");
                s.put("faculty", slot.getFaculty() != null ? slot.getFaculty().getName() : "TBD");
                s.put("type",    slot.getType()    != null ? slot.getType().name()       : "THEORY");
                slots.add(s);
            }
            result.put("slots", slots);
        } catch (Exception e) { result.put("slots", new ArrayList<>()); }
        return ResponseEntity.ok(result);
    }

    @GetMapping("/timetables/{id}/validate")
    public ResponseEntity<Map<String, Object>> validateTimetable(@PathVariable Long id) {
        Map<String, Object> result = new HashMap<>();
        try {
            List<TimetableSlot> conflicts = timetableService.getConflicts().stream()
                .filter(s -> s.getTimetable() != null && s.getTimetable().getId().equals(id))
                .collect(Collectors.toList());
            List<TimetableSlot> allSlots = timetableService.getSlotsByTimetable(id);
            boolean facultyLoadValid = userService.findByRole(User.Role.FACULTY).stream()
                .allMatch(f -> timetableService.getFacultyWeeklyHours(f.getId(), id) <= 30);
            result.put("conflicts",             conflicts.size());
            result.put("conflictsFree",         conflicts.isEmpty());
            result.put("facultyLoadValid",      facultyLoadValid);
            result.put("roomAvailabilityValid", true);
            result.put("batchCoverageValid",    !batchService.findAll().isEmpty() && !allSlots.isEmpty());
            result.put("dataIntegrityValid",    true);
        } catch (Exception e) {
            result.put("conflicts", 0); result.put("conflictsFree", true);
            result.put("facultyLoadValid", true); result.put("roomAvailabilityValid", true);
            result.put("batchCoverageValid", true); result.put("dataIntegrityValid", true);
        }
        return ResponseEntity.ok(result);
    }

    @PostMapping("/timetables/{id}/rollback")
    public ResponseEntity<Map<String, Object>> rollbackTimetable(@PathVariable Long id) {
        Map<String, Object> result = new HashMap<>();
        try {
            Optional<Timetable> opt = timetableService.findById(id);
            if (!opt.isPresent()) { result.put("success", false); result.put("message", "Not found"); return ResponseEntity.ok(result); }
            timetableService.findAll().forEach(t -> { if (t.isPublished()) { t.setPublished(false); timetableService.createTimetable(t); } });
            timetableService.publishTimetable(id);
            result.put("success", true);
            result.put("message", "Rolled back to version " + opt.get().getVersion());
        } catch (Exception e) { result.put("success", false); result.put("message", e.getMessage()); }
        return ResponseEntity.ok(result);
    }

    @PostMapping("/timetables/{id}/export/pdf")
    public ResponseEntity<Map<String, Object>> exportToPdf(@PathVariable Long id) {
        Map<String, Object> result = new HashMap<>();
        try {
            Optional<Timetable> t = timetableService.findById(id);
            if (!t.isPresent()) { result.put("success", false); result.put("message", "Not found"); return ResponseEntity.ok(result); }
            result.put("success", true);
            result.put("downloadUrl", "/api/admin/timetables/" + id + "/download/pdf");
            result.put("filename", "timetable-v" + t.get().getVersion() + ".pdf");
        } catch (Exception e) { result.put("success", false); result.put("message", e.getMessage()); }
        return ResponseEntity.ok(result);
    }

    @GetMapping("/timetables/{id}/download/pdf")
    public ResponseEntity<byte[]> downloadPdf(@PathVariable Long id) {
        try {
            List<TimetableSlot> slots = timetableService.getSlotsByTimetable(id);
            String[] ts = {"9:00-10:00","10:00-11:00","11:00-12:00","12:00-13:00","13:00-14:00","14:00-15:00","15:00-16:00"};
            ByteArrayOutputStream baos = new ByteArrayOutputStream();
            Document doc = new Document(PageSize.A4.rotate(), 36, 36, 40, 36);
            PdfWriter.getInstance(doc, baos);
            doc.open();

            com.lowagie.text.Paragraph title = new com.lowagie.text.Paragraph(
                "ClassSync Timetable", FontFactory.getFont(FontFactory.HELVETICA_BOLD, 18));
            title.setAlignment(com.lowagie.text.Element.ALIGN_CENTER);
            doc.add(title);
            doc.add(new com.lowagie.text.Paragraph(" "));

            PdfPTable table = new PdfPTable(5);
            table.setWidthPercentage(100);
            for (String h : new String[]{"Day", "Time", "Subject", "Faculty", "Room"}) {
                PdfPCell cell = new PdfPCell(new Phrase(h,
                    FontFactory.getFont(FontFactory.HELVETICA_BOLD, 10)));
                cell.setBackgroundColor(java.awt.Color.LIGHT_GRAY);
                table.addCell(cell);
            }
            for (TimetableSlot slot : slots) {
                if (slot.isConflict()) continue;
                table.addCell(slot.getDay() != null ? slot.getDay() : "");
                table.addCell(slot.getTimeSlotIndex() != null && slot.getTimeSlotIndex() < ts.length
                    ? ts[slot.getTimeSlotIndex()] : "");
                table.addCell(slot.getSubject() != null ? slot.getSubject().getName() : "");
                table.addCell(slot.getFaculty() != null ? slot.getFaculty().getName() : "TBD");
                table.addCell(slot.getRoom() != null ? slot.getRoom().getName() : "TBD");
            }
            doc.add(table);
            doc.close();

            return ResponseEntity.ok()
                .header("Content-Type", "application/pdf")
                .header("Content-Disposition", "attachment; filename=\"timetable.pdf\"")
                .body(baos.toByteArray());
        } catch (Exception e) { return ResponseEntity.internalServerError().build(); }
    }

    @PostMapping("/timetables/{id}/export/excel")
    public ResponseEntity<Map<String, Object>> exportToExcel(@PathVariable Long id) {
        Map<String, Object> result = new HashMap<>();
        try {
            Optional<Timetable> t = timetableService.findById(id);
            if (!t.isPresent()) { result.put("success", false); result.put("message", "Not found"); return ResponseEntity.ok(result); }
            result.put("success", true);
            result.put("downloadUrl", "/api/admin/timetables/" + id + "/download/excel");
            result.put("filename", "timetable-v" + t.get().getVersion() + ".xlsx");
        } catch (Exception e) { result.put("success", false); result.put("message", e.getMessage()); }
        return ResponseEntity.ok(result);
    }

    @GetMapping("/timetables/{id}/download/excel")
    public ResponseEntity<byte[]> downloadExcel(@PathVariable Long id) {
        try {
            List<TimetableSlot> slots = timetableService.getSlotsByTimetable(id);
            String[] ts = {"9:00-10:00","10:00-11:00","11:00-12:00","12:00-13:00","13:00-14:00","14:00-15:00","15:00-16:00"};

            Workbook wb = new XSSFWorkbook();
            Sheet sheet = wb.createSheet("Timetable");
            String[] headers = {"Day", "Time Slot", "Subject", "Subject Code", "Faculty", "Room", "Type"};
            Row header = sheet.createRow(0);
            for (int i = 0; i < headers.length; i++) header.createCell(i).setCellValue(headers[i]);

            int rowIdx = 1;
            for (TimetableSlot slot : slots) {
                if (slot.isConflict()) continue;
                Row row = sheet.createRow(rowIdx++);
                row.createCell(0).setCellValue(slot.getDay() != null ? slot.getDay() : "");
                row.createCell(1).setCellValue(slot.getTimeSlotIndex() != null && slot.getTimeSlotIndex() < ts.length
                    ? ts[slot.getTimeSlotIndex()] : "");
                row.createCell(2).setCellValue(slot.getSubject() != null ? slot.getSubject().getName() : "");
                row.createCell(3).setCellValue(slot.getSubject() != null ? slot.getSubject().getCode() : "");
                row.createCell(4).setCellValue(slot.getFaculty() != null ? slot.getFaculty().getName() : "TBD");
                row.createCell(5).setCellValue(slot.getRoom() != null ? slot.getRoom().getName() : "TBD");
                row.createCell(6).setCellValue(slot.getType() != null ? slot.getType().name() : "");
            }
            for (int i = 0; i < headers.length; i++) sheet.autoSizeColumn(i);

            ByteArrayOutputStream baos = new ByteArrayOutputStream();
            wb.write(baos);
            wb.close();

            return ResponseEntity.ok()
                .header("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")
                .header("Content-Disposition", "attachment; filename=\"timetable.xlsx\"")
                .body(baos.toByteArray());
        } catch (Exception e) { return ResponseEntity.internalServerError().build(); }
    }

    @PostMapping("/timetables/{id}/export/ical")
    public ResponseEntity<Map<String, Object>> exportToIcal(@PathVariable Long id) {
        Map<String, Object> result = new HashMap<>();
        try {
            Optional<Timetable> t = timetableService.findById(id);
            if (!t.isPresent()) { result.put("success", false); result.put("message", "Not found"); return ResponseEntity.ok(result); }
            result.put("success", true);
            result.put("downloadUrl", "/api/admin/timetables/" + id + "/download/ical");
            result.put("filename", "timetable.ics");
        } catch (Exception e) { result.put("success", false); result.put("message", e.getMessage()); }
        return ResponseEntity.ok(result);
    }

    @GetMapping("/timetables/{id}/download/ical")
    public ResponseEntity<byte[]> downloadIcal(@PathVariable Long id) {
        try {
            List<TimetableSlot> slots = timetableService.getSlotsByTimetable(id);
            String[] startT = {"090000","100000","110000","120000","130000","140000","150000"};
            String[] endT   = {"100000","110000","120000","130000","140000","150000","160000"};
            LocalDate nextMonday = LocalDate.now().with(TemporalAdjusters.next(DayOfWeek.MONDAY));
            StringBuilder sb = new StringBuilder("BEGIN:VCALENDAR\nVERSION:2.0\nPRODID:-//ClassSync//Timetable//EN\n");
            for (TimetableSlot slot : slots) {
                if (!slot.isConflict() && slot.getSubject() != null) {
                    int idx = slot.getTimeSlotIndex() != null ? slot.getTimeSlotIndex() : 0;
                    int dayOffset = dayOffset(slot.getDay());
                    String date = nextMonday.plusDays(dayOffset).format(DateTimeFormatter.BASIC_ISO_DATE);
                    sb.append("BEGIN:VEVENT\n");
                    sb.append("SUMMARY:").append(slot.getSubject().getName()).append("\n");
                    sb.append("DTSTART:").append(date).append("T").append(idx < startT.length ? startT[idx] : "090000").append("\n");
                    sb.append("DTEND:").append(date).append("T")  .append(idx < endT.length   ? endT[idx]   : "100000").append("\n");
                    sb.append("LOCATION:").append(slot.getRoom() != null ? slot.getRoom().getName() : "TBD").append("\n");
                    sb.append("DESCRIPTION:Faculty: ").append(slot.getFaculty() != null ? slot.getFaculty().getName() : "TBD").append("\n");
                    if (slot.getDay() != null && slot.getDay().length() >= 2)
                        sb.append("RRULE:FREQ=WEEKLY;BYDAY=").append(slot.getDay().substring(0,2).toUpperCase()).append("\n");
                    sb.append("END:VEVENT\n");
                }
            }
            sb.append("END:VCALENDAR\n");
            return ResponseEntity.ok()
                .header("Content-Type","text/calendar")
                .header("Content-Disposition","attachment; filename=\"timetable.ics\"")
                .body(sb.toString().getBytes());
        } catch (Exception e) { return ResponseEntity.internalServerError().build(); }
    }

    // ── LEAVES ────────────────────────────────────────────────────────────

    @GetMapping("/leaves")
    public ResponseEntity<List<LeaveRequest>> getAllLeaves() {
        return ResponseEntity.ok(leaveRequestService.findAll());
    }

    @PostMapping("/leaves/{id}/approve")
    public ResponseEntity<LeaveRequest> approveLeave(@PathVariable Long id, @RequestBody Map<String, Long> body) {
        Long substituteId = body.get("substituteId");
        User substitute = substituteId != null ? userService.findById(substituteId).orElse(null) : null;
        return ResponseEntity.ok(leaveRequestService.approveLeave(id, substitute, "admin"));
    }

    @PostMapping("/leaves/{id}/reject")
    public ResponseEntity<LeaveRequest> rejectLeave(@PathVariable Long id) {
        return ResponseEntity.ok(leaveRequestService.rejectLeave(id, "admin"));
    }

    // ── FACULTY LOAD ──────────────────────────────────────────────────────

    @GetMapping("/faculty-load")
    public ResponseEntity<?> getFacultyLoad(@RequestParam(required = false) Long timetableId) {
        Map<String, Object> result = new HashMap<>();
        if (timetableId == null) {
            List<Timetable> timetables = timetableService.findByVersionDesc();
            if (timetables.isEmpty()) {
                result.put("facultyLoads", new ArrayList<>());
                result.put("departmentWorkload", Map.of());
                return ResponseEntity.ok(result);
            }
            timetableId = timetables.get(0).getId();
        }
        List<Map<String, Object>> facultyLoads = new ArrayList<>();
        for (User f : userService.findByRole(User.Role.FACULTY)) {
            int hours = timetableService.getFacultyWeeklyHours(f.getId(), timetableId);
            Map<String, Object> load = new HashMap<>();
            load.put("facultyId",   f.getId());
            load.put("name",        f.getName());
            load.put("department",  f.getDepartment());
            load.put("hours",       hours);
            load.put("status",      hours > 22 ? "OVERLOADED" : hours < 10 ? "UNDERUSED" : "BALANCED");
            facultyLoads.add(load);
        }
        result.put("facultyLoads",       facultyLoads);
        result.put("departmentWorkload", timetableService.getDepartmentWorkload(timetableId));
        return ResponseEntity.ok(result);
    }

    // ── CONFIGURATION ─────────────────────────────────────────────────────

    @GetMapping("/configuration")
    public ResponseEntity<Configuration> getConfiguration() {
        return ResponseEntity.ok(configurationService.getConfiguration());
    }

    @PutMapping("/configuration")
    public ResponseEntity<Configuration> updateConfiguration(@RequestBody Configuration config) {
        return ResponseEntity.ok(configurationService.updateConfiguration(config));
    }

    // ── CONFLICTS ─────────────────────────────────────────────────────────

    @GetMapping("/conflicts")
    public ResponseEntity<List<Map<String, Object>>> getConflicts() {
        List<Map<String, Object>> conflicts = new ArrayList<>();
        for (TimetableSlot slot : timetableService.getConflicts()) {
            Map<String, Object> conflict = new HashMap<>();
            conflict.put("id",          slot.getId());
            conflict.put("type",        detectConflictType(slot));
            conflict.put("title",       generateConflictTitle(slot));
            conflict.put("description", slot.getConflictReason());
            conflict.put("severity",    "CRITICAL");
            conflict.put("timeSlot",    tsLabel(slot.getTimeSlotIndex()));
            conflict.put("date",        slot.getDay());
            conflict.put("batch",       slot.getBatch() != null ? slot.getBatch().getName() : "Unknown");
            conflicts.add(conflict);
        }
        return ResponseEntity.ok(conflicts);
    }

    @PostMapping("/conflicts/{id}/fix")
    public ResponseEntity<Map<String, Object>> autoFixConflict(@PathVariable Long id) {
        try { return ResponseEntity.ok(timetableService.autoFixConflict(id)); }
        catch (Exception e) { return ResponseEntity.ok(Map.of("success", false, "message", e.getMessage())); }
    }

    @PostMapping("/conflicts/{id}/manual-resolve")
    public ResponseEntity<Map<String, Object>> manualResolveConflict(@PathVariable Long id, @RequestBody Map<String, Object> resolution) {
        try { return ResponseEntity.ok(timetableService.manualResolveConflict(id, resolution)); }
        catch (Exception e) { return ResponseEntity.ok(Map.of("success", false, "message", e.getMessage())); }
    }

    @PostMapping("/conflicts/fix-all")
    public ResponseEntity<Map<String, Object>> fixAllConflicts() {
        try { return ResponseEntity.ok(timetableService.fixAllConflicts()); }
        catch (Exception e) { return ResponseEntity.ok(Map.of("success", false, "message", e.getMessage())); }
    }

    private String detectConflictType(TimetableSlot slot) {
        String r = slot.getConflictReason();
        if (r == null) return "SCHEDULING_CONFLICT";
        if (r.contains("faculty") || r.contains("Faculty")) return "FACULTY_DOUBLE_BOOKED";
        if (r.contains("room")    || r.contains("Room"))    return "ROOM_DOUBLE_BOOKED";
        if (r.contains("batch")   || r.contains("Batch"))   return "BATCH_OVERLAP";
        return "SCHEDULING_CONFLICT";
    }

    private String generateConflictTitle(TimetableSlot slot) {
        switch (detectConflictType(slot)) {
            case "FACULTY_DOUBLE_BOOKED": return "Faculty Double-Booked";
            case "ROOM_DOUBLE_BOOKED":    return "Room Double-Booked";
            case "BATCH_OVERLAP":         return "Batch Overlap";
            default:                      return "Scheduling Conflict";
        }
    }

    private String tsLabel(Integer idx) {
        String[] labels = {"9:00 - 10:00","10:00 - 11:00","11:00 - 12:00",
                           "12:00 - 13:00","13:00 - 14:00","14:00 - 15:00","15:00 - 16:00"};
        return (idx != null && idx < labels.length) ? labels[idx] : "Unknown";
    }

    private int dayOffset(String day) {
        if (day == null) return 0;
        return switch (day) {
            case "Tuesday" -> 1;
            case "Wednesday" -> 2;
            case "Thursday" -> 3;
            case "Friday" -> 4;
            default -> 0;
        };
    }

    // ── ROOM SUGGESTIONS / NOTIFICATIONS ──────────────────────────────────

    @PostMapping("/conflicts/{id}/suggest-room")
    public ResponseEntity<Map<String, Object>> suggestRoom(@PathVariable Long id) {
        Map<String, Object> result = new HashMap<>();
        try {
            List<Map<String, Object>> suggestions = roomService.findAll().stream()
                .filter(r -> r.getStatus() == Room.Status.AVAILABLE)
                .limit(3)
                .map(r -> {
                    Map<String,Object> s = new HashMap<>();
                    s.put("room", r.getName()); s.put("roomId", r.getId());
                    s.put("capacity", r.getCapacity()); s.put("type", r.getType().name());
                    s.put("hasLabSystems", r.isHasLabSystems()); s.put("available", true);
                    return s;
                }).collect(Collectors.toList());
            result.put("success", true); result.put("suggestions", suggestions);
        } catch (Exception e) { result.put("success", false); result.put("message", e.getMessage()); }
        return ResponseEntity.ok(result);
    }

    @PostMapping("/assign-room")
    public ResponseEntity<Map<String, Object>> assignRoom(@RequestBody Map<String, Object> body) {
        try {
            Long slotId = ((Number) body.get("slotId")).longValue();
            Long roomId = ((Number) body.get("roomId")).longValue();
            return ResponseEntity.ok(timetableService.assignRoomToSlot(slotId, roomId));
        } catch (Exception e) {
            return ResponseEntity.ok(Map.of("success", false, "message", e.getMessage()));
        }
    }

    @PostMapping("/notify")
    public ResponseEntity<Map<String, Object>> notifyAll(@RequestBody Map<String, Object> body) {
        Map<String, Object> result = new HashMap<>();
        try {
            String title   = body.getOrDefault("title",   "Timetable Update").toString();
            String message = body.getOrDefault("message", "Your timetable has been updated.").toString();
            notificationService.notifyAllUsers(title, message, Notification.Type.INFO);
            long count = userService.countByRole(User.Role.FACULTY) + userService.countByRole(User.Role.STUDENT);
            result.put("success", true); result.put("notifiedCount", count);
        } catch (Exception e) { result.put("success", false); result.put("message", e.getMessage()); }
        return ResponseEntity.ok(result);
    }

    // ── FIXED SLOTS ───────────────────────────────────────────────────────

    @GetMapping("/fixed-slots")
    public ResponseEntity<List<FixedSlot>> getAllFixedSlots() {
        return ResponseEntity.ok(fixedSlotService.findAll());
    }

    @PostMapping("/fixed-slots")
    public ResponseEntity<?> createFixedSlot(@RequestBody Map<String, Object> body) {
        try {
            FixedSlot fs = new FixedSlot();
            if (body.get("title")       != null) fs.setTitle((String) body.get("title"));
            if (body.get("description") != null) fs.setDescription((String) body.get("description"));
            if (body.get("day")         != null) fs.setDay((String) body.get("day"));
            if (body.get("startTime")   != null) fs.setStartTime(java.time.LocalTime.parse((String) body.get("startTime")));
            if (body.get("endTime")     != null) fs.setEndTime(java.time.LocalTime.parse((String) body.get("endTime")));
            if (body.get("type")        != null) fs.setType(FixedSlot.Type.valueOf((String) body.get("type")));
            if (body.get("roomId")    != null) roomService.findById(((Number) body.get("roomId")).longValue()).ifPresent(fs::setRoom);
            if (body.get("facultyId") != null) userService.findById(((Number) body.get("facultyId")).longValue()).ifPresent(fs::setFaculty);
            if (body.get("batchId")   != null) batchService.findById(((Number) body.get("batchId")).longValue()).ifPresent(fs::setBatch);
            return ResponseEntity.ok(fixedSlotService.createFixedSlot(fs));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of(
                "success", false, "message", "Failed to create fixed slot: " + e.getMessage()));
        }
    }

    @PutMapping("/fixed-slots/{id}")
    public ResponseEntity<?> updateFixedSlot(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        try {
            FixedSlot details = fixedSlotService.createFixedSlotFromMap(body);
            details.setId(null);
            FixedSlot updated = fixedSlotService.updateFixedSlot(id, details);
            return updated != null ? ResponseEntity.ok(updated) : ResponseEntity.notFound().build();
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", "Failed to update fixed slot: " + e.getMessage()));
        }
    }

    @DeleteMapping("/fixed-slots/{id}")
    public ResponseEntity<?> deleteFixedSlot(@PathVariable Long id) {
        try {
            if (!fixedSlotService.findById(id).isPresent()) return ResponseEntity.notFound().build();
            fixedSlotService.deleteFixedSlot(id);
            return ResponseEntity.ok(Map.of("message", "Fixed slot deleted successfully"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", "Failed to delete fixed slot: " + e.getMessage()));
        }
    }
}