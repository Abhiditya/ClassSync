package com.bennett.timetable.service;

import com.bennett.timetable.model.*;
import com.bennett.timetable.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class TimetableService {

    @Autowired private TimetableRepository timetableRepository;
    @Autowired private TimetableSlotRepository slotRepository;
    @Autowired private BatchRepository batchRepository;
    @Autowired private UserRepository userRepository;
    @Autowired private RoomRepository roomRepository;
    @Autowired private FixedSlotRepository fixedSlotRepository;
    @Autowired private ConfigurationService configurationService;

    private static final String[] DAYS = {"Monday","Tuesday","Wednesday","Thursday","Friday"};
    private static final int TIME_SLOTS_PER_DAY = 6;
    private static final int LUNCH_SLOT = 3; // slot index 3 = 12:00–13:00, always kept free

    // =========================================================
    //  BASIC CRUD
    // =========================================================

    public Timetable createTimetable(Timetable timetable) {
        return timetableRepository.save(timetable);
    }

    public Optional<Timetable> findById(Long id) {
        return timetableRepository.findById(id);
    }

    public Optional<Timetable> getPublishedTimetable() {
        return timetableRepository.findByIsPublishedTrue();
    }

    public List<Timetable> findAll() {
        return timetableRepository.findAll();
    }

    public List<Timetable> findByVersionDesc() {
        return timetableRepository.findByOrderByVersionDesc();
    }

    public List<TimetableSlot> getSlotsByTimetable(Long timetableId) {
        return slotRepository.findByTimetableId(timetableId);
    }

    public List<TimetableSlot> getSlotsByBatch(Long batchId) {
        return slotRepository.findByBatchId(batchId);
    }

    public List<TimetableSlot> getSlotsByFaculty(Long facultyId) {
        return slotRepository.findByFacultyId(facultyId);
    }

    public List<TimetableSlot> getSlotsByRoom(Long roomId) {
        return slotRepository.findByRoomId(roomId);
    }

    public List<TimetableSlot> getConflicts() {
        return slotRepository.findByIsConflictTrue();
    }

    public void deleteTimetable(Long id) {
        timetableRepository.deleteById(id);
    }

    // =========================================================
    //  CSP INTERNAL CLASSES
    // =========================================================

    /** One session that needs to be scheduled (batch × subject × session#) */
    private static class CSPVariable {
        final Batch   batch;
        final Subject subject;
        final int     sessionNumber;

        CSPVariable(Batch b, Subject s, int n) {
            this.batch = b; this.subject = s; this.sessionNumber = n;
        }
    }

    /** A concrete assignment: (day, timeSlot, room, faculty) */
    private static class CSPValue {
        final String day;
        final int    slotIndex;
        final Room   room;
        final User   faculty;

        CSPValue(String d, int s, Room r, User f) {
            this.day = d; this.slotIndex = s; this.room = r; this.faculty = f;
        }
    }

    /**
     * In-memory constraint tracker — avoids hitting the database
     * on every constraint check during the CSP search.
     */
    private static class Assignment {
        final Set<String>         facultyOccupied   = new HashSet<>();
        final Set<String>         batchOccupied     = new HashSet<>();
        final Set<String>         roomOccupied      = new HashSet<>();
        final Map<String,Integer> batchDayCount     = new HashMap<>();
        final Map<String,Integer> facultyDayCount   = new HashMap<>();
        // tracks which days a subject is already scheduled for a batch
        final Map<String,Set<String>> subjectDays   = new HashMap<>();

        private static String fKey(Long fid, String day, int slot) { return fid + "|" + day + "|" + slot; }
        private static String bKey(Long bid, String day, int slot) { return bid + "|" + day + "|" + slot; }
        private static String rKey(Long rid, String day, int slot) { return rid + "|" + day + "|" + slot; }

        void assign(CSPVariable var, CSPValue val) {
            facultyOccupied.add(fKey(val.faculty.getId(), val.day, val.slotIndex));
            batchOccupied  .add(bKey(var.batch.getId(),   val.day, val.slotIndex));
            roomOccupied   .add(rKey(val.room.getId(),    val.day, val.slotIndex));
            batchDayCount  .merge(var.batch.getId()   + "|" + val.day, 1, Integer::sum);
            facultyDayCount.merge(val.faculty.getId() + "|" + val.day, 1, Integer::sum);
            subjectDays.computeIfAbsent(
                var.batch.getId() + "|" + var.subject.getId(), k -> new HashSet<>()
            ).add(val.day);
        }

        boolean isFacultyFree(Long fid, String day, int slot) {
            return !facultyOccupied.contains(fKey(fid, day, slot));
        }
        boolean isBatchFree(Long bid, String day, int slot) {
            return !batchOccupied.contains(bKey(bid, day, slot));
        }
        boolean isRoomFree(Long rid, String day, int slot) {
            return !roomOccupied.contains(rKey(rid, day, slot));
        }
        int batchClassesOnDay(Long bid, String day) {
            return batchDayCount.getOrDefault(bid + "|" + day, 0);
        }
        int facultyClassesOnDay(Long fid, String day) {
            return facultyDayCount.getOrDefault(fid + "|" + day, 0);
        }
        boolean subjectAlreadyOnDay(Long bid, Long sid, String day) {
            Set<String> days = subjectDays.get(bid + "|" + sid);
            return days != null && days.contains(day);
        }

        /** Pre-block a (facultyId, batchId, roomId) at a given day/slot */
        void blockSlot(Long facultyId, Long batchId, Long roomId, String day, int slot) {
            if (facultyId != null) facultyOccupied.add(fKey(facultyId, day, slot));
            if (batchId   != null) {
                batchOccupied.add(bKey(batchId, day, slot));
                batchDayCount.merge(batchId + "|" + day, 1, Integer::sum);
            }
            if (roomId    != null) roomOccupied.add(rKey(roomId, day, slot));
        }
    }

    // =========================================================
    //  CSP TIMETABLE GENERATION
    // =========================================================

    @Transactional
    public Timetable generateTimetable(Long timetableId) {
        Optional<Timetable> opt = timetableRepository.findById(timetableId);
        if (!opt.isPresent()) return null;
        Timetable timetable = opt.get();

        // Clear any existing slots for this timetable
        slotRepository.deleteByTimetableId(timetable.getId());

        Configuration config   = configurationService.getConfiguration();
        String startTimeStr    = config.getStartTime() != null ? config.getStartTime() : "09:00";
        LocalTime startTime    = LocalTime.parse(startTimeStr);
        int slotDuration       = config.getSlotDuration()     != null ? config.getSlotDuration()     : 60;
        int maxPerDay          = config.getMaxClassesPerDay()  != null ? config.getMaxClassesPerDay()  : 6;

        List<Room> availableRooms = roomRepository.findAll().stream()
                .filter(r -> r.getStatus() == Room.Status.AVAILABLE)
                .collect(Collectors.toList());

        // ── Step 1: Pre-block fixed slots ────────────────────────────
        Assignment assignment = new Assignment();
        List<FixedSlot> fixedSlots = fixedSlotRepository.findByIsActiveTrue();
        List<TimetableSlot> fixedTimetableSlots = new ArrayList<>();

        for (FixedSlot fs : fixedSlots) {
            int slotIdx = resolveSlotIndex(fs.getStartTime(), startTime, slotDuration);
            if (slotIdx < 0 || slotIdx >= TIME_SLOTS_PER_DAY) continue;

            assignment.blockSlot(
                fs.getFaculty() != null ? fs.getFaculty().getId() : null,
                fs.getBatch()   != null ? fs.getBatch().getId()   : null,
                fs.getRoom()    != null ? fs.getRoom().getId()    : null,
                fs.getDay(), slotIdx
            );

            // Also persist fixed slot as a timetable entry
            TimetableSlot fts = new TimetableSlot();
            fts.setTimetable(timetable);
            fts.setDay(fs.getDay());
            fts.setTimeSlotIndex(slotIdx);
            fts.setStartTime(fs.getStartTime());
            fts.setEndTime(fs.getEndTime());
            fts.setRoom(fs.getRoom());
            fts.setFaculty(fs.getFaculty());
            fts.setBatch(fs.getBatch());
            fts.setType(TimetableSlot.Type.THEORY);
            fts.setConflict(false);
            fts.setPublished(false);
            fixedTimetableSlots.add(fts);
        }
        slotRepository.saveAll(fixedTimetableSlots);

        // ── Step 2: Build CSP variables ───────────────────────────────
        List<CSPVariable> variables = buildVariables(batchRepository.findAll());
        if (variables.isEmpty()) {
            timetable.setConflictCount(0);
            return timetableRepository.save(timetable);
        }

        // ── Step 3: MRV ordering — hardest variables first ────────────
        variables.sort(Comparator.comparingInt(v -> {
            int fCount = v.subject.getFaculty() != null ? v.subject.getFaculty().size() : 0;
            int labPen = v.subject.isRequiresLab() ? 0 : 10;
            return fCount + labPen; // lower = harder = schedule first
        }));

        // ── Step 4: Assign each variable using forward checking + LCV ─
        List<TimetableSlot> scheduled  = new ArrayList<>();
        List<TimetableSlot> unresolved = new ArrayList<>();

        for (CSPVariable var : variables) {
            List<CSPValue> domain = buildDomain(var, availableRooms, assignment, maxPerDay);

            if (domain.isEmpty()) {
                unresolved.add(buildConflictSlot(timetable, var, startTime, slotDuration));
            } else {
                CSPValue chosen = chooseLCV(var, domain, assignment);
                assignment.assign(var, chosen);
                scheduled.add(buildSlot(timetable, var, chosen, startTime, slotDuration));
            }
        }

        // ── Step 5: Persist ───────────────────────────────────────────
        slotRepository.saveAll(scheduled);
        slotRepository.saveAll(unresolved);

        timetable.setConflictCount(unresolved.size());
        return timetableRepository.save(timetable);
    }

    // ─── CSP Helpers ─────────────────────────────────────────────────

    private int resolveSlotIndex(LocalTime slotStart, LocalTime baseStart, int duration) {
        if (slotStart == null || baseStart == null || duration <= 0) return -1;
        long minutes = Duration.between(baseStart, slotStart).toMinutes();
        if (minutes < 0) return -1;
        return (int)(minutes / duration);
    }

    private List<CSPVariable> buildVariables(List<Batch> batches) {
        List<CSPVariable> vars = new ArrayList<>();
        for (Batch batch : batches) {
            if (batch.getSubjects() == null) continue;
            for (Subject subject : batch.getSubjects()) {
                if (!subject.isActive()) continue;
                int sessions = subject.getSessionsPerWeek() != null ? subject.getSessionsPerWeek() : 1;
                for (int n = 1; n <= sessions; n++) {
                    vars.add(new CSPVariable(batch, subject, n));
                }
            }
        }
        return vars;
    }

    /**
     * Build all (day, slot, room, faculty) combos that satisfy hard constraints.
     * This is forward checking — prune the domain before backtracking.
     */
    private List<CSPValue> buildDomain(CSPVariable var, List<Room> rooms,
                                        Assignment assignment, int maxPerDay) {
        List<CSPValue> domain = new ArrayList<>();

        Set<User> faculty = var.subject.getFaculty();
        if (faculty == null || faculty.isEmpty()) return domain;
        List<User> facultyList = new ArrayList<>(faculty);

        int studentCount = var.batch.getStudentCount() != null ? var.batch.getStudentCount() : 0;

        for (String day : DAYS) {
            // Hard: batch max classes per day
            if (assignment.batchClassesOnDay(var.batch.getId(), day) >= maxPerDay) continue;

            // Soft: don't schedule same subject twice on same day
            if (assignment.subjectAlreadyOnDay(var.batch.getId(), var.subject.getId(), day)) continue;

            for (int slot = 0; slot < TIME_SLOTS_PER_DAY; slot++) {
                // Hard: skip lunch break
                if (slot == LUNCH_SLOT) continue;

                // Hard: batch already has a class here
                if (!assignment.isBatchFree(var.batch.getId(), day, slot)) continue;

                for (User f : facultyList) {
                    // Hard: faculty already teaching here
                    if (!assignment.isFacultyFree(f.getId(), day, slot)) continue;

                    // Soft: faculty max 4 classes/day
                    if (assignment.facultyClassesOnDay(f.getId(), day) >= 4) continue;

                    // Find a suitable room
                    for (Room room : rooms) {
                        // Hard: capacity
                        if (room.getCapacity() < studentCount) continue;
                        // Hard: lab requirement
                        if (var.subject.isRequiresLab() && !room.isHasLabSystems()) continue;
                        // Hard: room already occupied
                        if (!assignment.isRoomFree(room.getId(), day, slot)) continue;

                        domain.add(new CSPValue(day, slot, room, f));
                        break; // one room per (faculty, day, slot) is enough
                    }
                }
            }
        }
        return domain;
    }

    /**
     * LCV (Least Constraining Value): pick the value that leaves
     * the most options open for future variables.
     * Simplified score: prefer earlier slots and spread across days.
     */
    private CSPValue chooseLCV(CSPVariable var, List<CSPValue> domain, Assignment assignment) {
        return domain.stream().min(Comparator.comparingInt(v -> {
            int score = 0;
            score += v.slotIndex * 2;                                               // prefer earlier slots
            score += assignment.batchClassesOnDay(var.batch.getId(), v.day)   * 3; // spread batch load
            score += assignment.facultyClassesOnDay(v.faculty.getId(), v.day) * 2; // spread faculty load
            return score;
        })).orElse(domain.get(0));
    }

    private TimetableSlot buildSlot(Timetable timetable, CSPVariable var, CSPValue val,
                                     LocalTime startTime, int slotDuration) {
        LocalTime slotStart = startTime.plusMinutes((long) val.slotIndex * slotDuration);
        LocalTime slotEnd   = slotStart.plusMinutes(slotDuration);

        TimetableSlot slot = new TimetableSlot();
        slot.setTimetable(timetable);
        slot.setBatch(var.batch);
        slot.setSubject(var.subject);
        slot.setFaculty(val.faculty);
        slot.setRoom(val.room);
        slot.setDay(val.day);
        slot.setTimeSlotIndex(val.slotIndex);
        slot.setStartTime(slotStart);
        slot.setEndTime(slotEnd);
        slot.setType(TimetableSlot.Type.valueOf(var.subject.getType().name()));
        slot.setConflict(false);
        slot.setPublished(false);
        return slot;
    }

    private TimetableSlot buildConflictSlot(Timetable timetable, CSPVariable var,
                                             LocalTime startTime, int slotDuration) {
        TimetableSlot slot = new TimetableSlot();
        slot.setTimetable(timetable);
        slot.setBatch(var.batch);
        slot.setSubject(var.subject);
        slot.setDay(DAYS[0]);
        slot.setTimeSlotIndex(0);
        slot.setStartTime(startTime);
        slot.setEndTime(startTime.plusMinutes(slotDuration));
        slot.setType(TimetableSlot.Type.valueOf(var.subject.getType().name()));
        slot.setConflict(true);
        slot.setConflictReason("CSP: no valid slot found for " +
                var.batch.getCode() + " - " + var.subject.getName() +
                " (session " + var.sessionNumber + "). " +
                "Check faculty assignment, room availability and capacity.");
        return slot;
    }

    // =========================================================
    //  PUBLISH
    // =========================================================

    @Transactional
    public Timetable publishTimetable(Long id) {
        Optional<Timetable> opt = timetableRepository.findById(id);
        if (!opt.isPresent()) return null;
        Timetable timetable = opt.get();

        // Unpublish current
        timetableRepository.findByIsPublishedTrue().ifPresent(t -> {
            t.setPublished(false);
            timetableRepository.save(t);
        });

        timetable.setPublished(true);
        timetable.setPublishedAt(LocalDateTime.now());

        for (TimetableSlot slot : timetable.getSlots()) {
            slot.setPublished(true);
            slotRepository.save(slot);
        }
        return timetableRepository.save(timetable);
    }

    // =========================================================
    //  CONFLICT RESOLUTION
    // =========================================================

    @Transactional
    public Map<String, Object> autoFixConflict(Long conflictId) {
        Map<String, Object> result = new HashMap<>();
        Optional<TimetableSlot> opt = slotRepository.findById(conflictId);
        if (!opt.isPresent()) {
            result.put("success", false);
            result.put("message", "Conflict not found");
            return result;
        }
        TimetableSlot conflict = opt.get();
        Optional<TimetableSlot> resolved = attemptResolution(conflict);

        if (resolved.isPresent()) {
            slotRepository.delete(conflict);
            slotRepository.save(resolved.get());
            result.put("success", true);
            result.put("resolution", buildResolutionMsg(conflict, resolved.get()));
        } else {
            result.put("success", false);
            result.put("message", "Could not auto-resolve. Try manual resolution.");
        }
        return result;
    }

    @Transactional
    public Map<String, Object> manualResolveConflict(Long conflictId, Map<String, Object> resolution) {
        Map<String, Object> result = new HashMap<>();
        Optional<TimetableSlot> opt = slotRepository.findById(conflictId);
        if (!opt.isPresent()) {
            result.put("success", false);
            result.put("message", "Conflict not found");
            return result;
        }
        TimetableSlot conflict = opt.get();
        String option = (String) resolution.get("option");
        String custom = (String) resolution.get("customResolution");

        try {
            TimetableSlot resolved = applyManual(conflict, option, custom);
            if (resolved != null) {
                slotRepository.delete(conflict);
                slotRepository.save(resolved);
                result.put("success", true);
                result.put("resolution", "Resolved: " + (custom != null ? custom : resolutionDesc(option)));
            } else {
                result.put("success", false);
                result.put("message", "Manual resolution failed.");
            }
        } catch (Exception e) {
            result.put("success", false);
            result.put("message", "Error: " + e.getMessage());
        }
        return result;
    }

    @Transactional
    public Map<String, Object> assignRoomToSlot(Long slotId, Long roomId) {
        Map<String, Object> result = new HashMap<>();
        Optional<TimetableSlot> slotOpt = slotRepository.findById(slotId);
        Optional<Room> roomOpt = roomRepository.findById(roomId);
        if (slotOpt.isEmpty() || roomOpt.isEmpty()) {
            result.put("success", false);
            result.put("message", "Slot or room not found");
            return result;
        }
        TimetableSlot slot = slotOpt.get();
        Room room = roomOpt.get();

        if (room.getStatus() != Room.Status.AVAILABLE) {
            result.put("success", false);
            result.put("message", "Room is not available");
            return result;
        }
        int studentCount = slot.getBatch() != null && slot.getBatch().getStudentCount() != null
                ? slot.getBatch().getStudentCount() : 0;
        if (room.getCapacity() < studentCount) {
            result.put("success", false);
            result.put("message", "Room capacity is too small for this batch");
            return result;
        }
        if (slot.getSubject() != null && slot.getSubject().isRequiresLab() && !room.isHasLabSystems()) {
            result.put("success", false);
            result.put("message", "Room lacks lab systems required by this subject");
            return result;
        }
        if (hasRoomConflict(roomId, slot.getDay(), slot.getTimeSlotIndex(), slot.getTimetable().getId())) {
            result.put("success", false);
            result.put("message", "Room is already booked at this day and time");
            return result;
        }

        String oldRoom = slot.getRoom() != null ? slot.getRoom().getName() : "unassigned";
        slot.setRoom(room);
        slot.setConflict(false);
        slot.setConflictReason(null);
        slotRepository.save(slot);

        result.put("success", true);
        result.put("message", "Room changed from " + oldRoom + " to " + room.getName());
        return result;
    }

    @Transactional
    public Map<String, Object> fixAllConflicts() {
        Map<String, Object> result = new HashMap<>();
        List<TimetableSlot> conflicts = getConflicts();
        int resolved = 0, failed = 0;

        for (TimetableSlot conflict : conflicts) {
            Optional<TimetableSlot> res = attemptResolution(conflict);
            if (res.isPresent()) {
                slotRepository.delete(conflict);
                slotRepository.save(res.get());
                resolved++;
            } else {
                failed++;
            }
        }
        result.put("resolved", resolved);
        result.put("failed", failed);
        result.put("ignored", 0);
        return result;
    }

    private Optional<TimetableSlot> attemptResolution(TimetableSlot conflict) {
        List<Room> rooms = roomRepository.findAll();

        // Try different slots on same day
        for (int s = 0; s < TIME_SLOTS_PER_DAY; s++) {
            if (s == LUNCH_SLOT || s == conflict.getTimeSlotIndex()) continue;
            Long fid = conflict.getFaculty() != null ? conflict.getFaculty().getId() : null;
            if (fid != null && hasFacultyConflict(fid, conflict.getDay(), s, conflict.getTimetable().getId())) continue;
            if (hasBatchConflict(conflict.getBatch().getId(), conflict.getDay(), s, conflict.getTimetable().getId())) continue;
            Room room = findRoom(conflict.getSubject(), conflict.getBatch(), rooms,
                                 conflict.getDay(), s, conflict.getTimetable().getId());
            if (room != null) {
                conflict.setTimeSlotIndex(s); conflict.setRoom(room);
                conflict.setConflict(false); conflict.setConflictReason(null);
                return Optional.of(conflict);
            }
        }
        // Try different days
        for (String day : DAYS) {
            if (day.equals(conflict.getDay())) continue;
            for (int s = 0; s < TIME_SLOTS_PER_DAY; s++) {
                if (s == LUNCH_SLOT) continue;
                Long fid = conflict.getFaculty() != null ? conflict.getFaculty().getId() : null;
                if (fid != null && hasFacultyConflict(fid, day, s, conflict.getTimetable().getId())) continue;
                if (hasBatchConflict(conflict.getBatch().getId(), day, s, conflict.getTimetable().getId())) continue;
                Room room = findRoom(conflict.getSubject(), conflict.getBatch(), rooms,
                                     day, s, conflict.getTimetable().getId());
                if (room != null) {
                    conflict.setDay(day); conflict.setTimeSlotIndex(s); conflict.setRoom(room);
                    conflict.setConflict(false); conflict.setConflictReason(null);
                    return Optional.of(conflict);
                }
            }
        }
        return Optional.empty();
    }

    private TimetableSlot applyManual(TimetableSlot slot, String option, String custom) {
        if (custom != null && !custom.trim().isEmpty()) {
            slot.setConflict(false); slot.setConflictReason(null); return slot;
        }
        if (option == null) return null;
        switch (option) {
            case "change-faculty":         return changefaculty(slot);
            case "change-time":            return changeTime(slot);
            case "change-room":
            case "find-alternative-room":
            case "find-larger-room":       return changeRoom(slot);
            case "reschedule-batch":       return rescheduleBatch(slot);
            case "accept-overcapacity":    slot.setConflict(false); slot.setConflictReason(null); return slot;
            default: return null;
        }
    }

    private TimetableSlot changeTime(TimetableSlot slot) {
        List<Room> rooms = roomRepository.findAll();
        for (int s = 0; s < TIME_SLOTS_PER_DAY; s++) {
            if (s == LUNCH_SLOT || s == slot.getTimeSlotIndex()) continue;
            Long fid = slot.getFaculty() != null ? slot.getFaculty().getId() : null;
            if (fid != null && hasFacultyConflict(fid, slot.getDay(), s, slot.getTimetable().getId())) continue;
            if (hasBatchConflict(slot.getBatch().getId(), slot.getDay(), s, slot.getTimetable().getId())) continue;
            Room room = findRoom(slot.getSubject(), slot.getBatch(), rooms, slot.getDay(), s, slot.getTimetable().getId());
            if (room != null) {
                slot.setTimeSlotIndex(s); slot.setRoom(room);
                slot.setConflict(false); slot.setConflictReason(null); return slot;
            }
        }
        return null;
    }

    private TimetableSlot changeRoom(TimetableSlot slot) {
        for (Room room : roomRepository.findAll()) {
            if (slot.getRoom() != null && room.getId().equals(slot.getRoom().getId())) continue;
            if (room.getStatus() != Room.Status.AVAILABLE) continue;
            if (slot.getSubject() != null && slot.getSubject().isRequiresLab() && !room.isHasLabSystems()) continue;
            int sc = slot.getBatch().getStudentCount() != null ? slot.getBatch().getStudentCount() : 0;
            if (room.getCapacity() < sc) continue;
            if (!hasRoomConflict(room.getId(), slot.getDay(), slot.getTimeSlotIndex(), slot.getTimetable().getId())) {
                slot.setRoom(room); slot.setConflict(false); slot.setConflictReason(null); return slot;
            }
        }
        return null;
    }

    private TimetableSlot changefaculty(TimetableSlot slot) {
        if (slot.getSubject() == null) return null;
        for (User f : slot.getSubject().getFaculty()) {
            if (!hasFacultyConflict(f.getId(), slot.getDay(), slot.getTimeSlotIndex(), slot.getTimetable().getId())) {
                slot.setFaculty(f); slot.setConflict(false); slot.setConflictReason(null); return slot;
            }
        }
        return null;
    }

    private TimetableSlot rescheduleBatch(TimetableSlot slot) {
        List<Room> rooms = roomRepository.findAll();
        for (String day : DAYS) {
            if (day.equals(slot.getDay())) continue;
            Long fid = slot.getFaculty() != null ? slot.getFaculty().getId() : null;
            if (fid != null && hasFacultyConflict(fid, day, slot.getTimeSlotIndex(), slot.getTimetable().getId())) continue;
            if (hasBatchConflict(slot.getBatch().getId(), day, slot.getTimeSlotIndex(), slot.getTimetable().getId())) continue;
            Room room = findRoom(slot.getSubject(), slot.getBatch(), rooms, day, slot.getTimeSlotIndex(), slot.getTimetable().getId());
            if (room != null) {
                slot.setDay(day); slot.setRoom(room);
                slot.setConflict(false); slot.setConflictReason(null); return slot;
            }
        }
        return null;
    }

    // =========================================================
    //  CONSTRAINT CHECKING (DB-backed, used by resolution)
    // =========================================================

    private boolean hasFacultyConflict(Long fid, String day, int slot, Long timetableId) {
        return slotRepository.findByFacultyIdAndDay(fid, day).stream()
                .anyMatch(s -> s.getTimeSlotIndex() != null
                        && s.getTimeSlotIndex() == slot
                        && s.getTimetable().getId().equals(timetableId));
    }

    private boolean hasBatchConflict(Long bid, String day, int slot, Long timetableId) {
        return slotRepository.findByBatchIdAndDay(bid, day).stream()
                .anyMatch(s -> s.getTimeSlotIndex() != null
                        && s.getTimeSlotIndex() == slot
                        && s.getTimetable().getId().equals(timetableId));
    }

    private boolean hasRoomConflict(Long rid, String day, int slot, Long timetableId) {
        return slotRepository.findByRoomIdAndDay(rid, day).stream()
                .anyMatch(s -> s.getTimeSlotIndex() != null
                        && s.getTimeSlotIndex() == slot
                        && s.getTimetable().getId().equals(timetableId));
    }

    private Room findRoom(Subject subject, Batch batch, List<Room> rooms,
                           String day, int slot, Long timetableId) {
        int sc = (batch != null && batch.getStudentCount() != null) ? batch.getStudentCount() : 0;
        for (Room room : rooms) {
            if (room.getStatus() != Room.Status.AVAILABLE) continue;
            if (subject != null && subject.isRequiresLab() && !room.isHasLabSystems()) continue;
            if (room.getCapacity() < sc) continue;
            if (!hasRoomConflict(room.getId(), day, slot, timetableId)) return room;
        }
        return null;
    }

    // =========================================================
    //  ANALYTICS
    // =========================================================

    public int getFacultyWeeklyHours(Long facultyId, Long timetableId) {
        return (int) slotRepository.findByFacultyId(facultyId).stream()
                .filter(s -> s.getTimetable().getId().equals(timetableId))
                .count();
    }

    public Map<String, Integer> getDepartmentWorkload(Long timetableId) {
        Map<String, Integer> workload = new HashMap<>();
        userRepository.findByRole(User.Role.FACULTY).forEach(f -> {
            int hours = getFacultyWeeklyHours(f.getId(), timetableId);
            if (f.getDepartment() != null)
                workload.merge(f.getDepartment(), hours, Integer::sum);
        });
        return workload;
    }

    // =========================================================
    //  UTILITY
    // =========================================================

    private String buildResolutionMsg(TimetableSlot before, TimetableSlot after) {
        StringBuilder msg = new StringBuilder();
        if (before.getFaculty() != null && after.getFaculty() != null
                && !before.getFaculty().getId().equals(after.getFaculty().getId()))
            msg.append("Faculty → ").append(after.getFaculty().getName()).append(". ");
        if (before.getRoom() != null && after.getRoom() != null
                && !before.getRoom().getId().equals(after.getRoom().getId()))
            msg.append("Room → ").append(after.getRoom().getName()).append(". ");
        if (before.getTimeSlotIndex() != null
                && !before.getTimeSlotIndex().equals(after.getTimeSlotIndex()))
            msg.append("Time → ").append(slotLabel(after.getTimeSlotIndex())).append(". ");
        if (!before.getDay().equals(after.getDay()))
            msg.append("Day → ").append(after.getDay()).append(". ");
        return msg.length() > 0 ? msg.toString() : "Conflict resolved.";
    }

    private String resolutionDesc(String option) {
        switch (option != null ? option : "") {
            case "change-faculty":        return "Faculty changed";
            case "change-time":           return "Time rescheduled";
            case "change-room":           return "Room changed";
            case "find-alternative-room": return "Alternative room found";
            case "find-larger-room":      return "Larger room assigned";
            case "reschedule-batch":      return "Batch rescheduled";
            case "accept-overcapacity":   return "Overcapacity accepted";
            default:                      return "Manual resolution applied";
        }
    }

    private String slotLabel(Integer idx) {
        String[] labels = {"9:00-10:00","10:00-11:00","11:00-12:00",
                           "12:00-13:00","13:00-14:00","14:00-15:00","15:00-16:00"};
        return (idx != null && idx < labels.length) ? labels[idx] : "Unknown";
    }
}