package com.bennett.timetable.service;

import com.bennett.timetable.model.Subject;
import com.bennett.timetable.model.Batch;
import com.bennett.timetable.model.TimetableSlot;
import com.bennett.timetable.repository.SubjectRepository;
import com.bennett.timetable.repository.BatchRepository;
import com.bennett.timetable.repository.TimetableSlotRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

@Service
public class SubjectService {
    
    @Autowired
    private SubjectRepository subjectRepository;
    
    @Autowired
    private BatchRepository batchRepository;
    
    @Autowired
    private TimetableSlotRepository timetableSlotRepository;
    
    public Subject createSubject(Subject subject) {
        return subjectRepository.save(subject);
    }
    
    public Optional<Subject> findById(Long id) {
        return subjectRepository.findById(id);
    }
    
    public Optional<Subject> findByCode(String code) {
        return subjectRepository.findByCode(code);
    }
    
    public List<Subject> findAll() {
        return subjectRepository.findAll();
    }
    
    public List<Subject> findByDepartment(String department) {
        return subjectRepository.findByDepartment(department);
    }
    
    public List<Subject> findByType(Subject.Type type) {
        return subjectRepository.findByType(type);
    }
    
    public List<Subject> findElectives() {
        return subjectRepository.findByIsElective(true);
    }
    
    public List<Subject> findByElectiveGroup(String electiveGroup) {
        return subjectRepository.findByElectiveGroup(electiveGroup);
    }
    
    public Subject updateSubject(Long id, Subject subjectDetails) {
        Optional<Subject> subjectOpt = subjectRepository.findById(id);
        if (subjectOpt.isPresent()) {
            Subject subject = subjectOpt.get();
            subject.setName(subjectDetails.getName());
            subject.setCode(subjectDetails.getCode());
            subject.setDepartment(subjectDetails.getDepartment());
            subject.setType(subjectDetails.getType());
            subject.setSessionsPerWeek(subjectDetails.getSessionsPerWeek());
            subject.setElective(subjectDetails.isElective());
            subject.setElectiveGroup(subjectDetails.getElectiveGroup());
            subject.setRequiresLab(subjectDetails.isRequiresLab());
            subject.setFaculty(subjectDetails.getFaculty());
            return subjectRepository.save(subject);
        }
        return null;
    }
    
    @Transactional
    public void deleteSubject(Long id) {
        Optional<Subject> subjectOpt = subjectRepository.findById(id);
        if (subjectOpt.isPresent()) {
            Subject subject = subjectOpt.get();
            
            // Clear faculty relationships
            subject.getFaculty().clear();
            
            // Remove subject from all batches
            List<Batch> batches = batchRepository.findAll();
            for (Batch batch : batches) {
                if (batch.getSubjects().contains(subject)) {
                    batch.getSubjects().remove(subject);
                    batchRepository.save(batch);
                }
            }
            
            // Delete or update related timetable slots
            List<TimetableSlot> slots = timetableSlotRepository.findBySubjectId(id);
            for (TimetableSlot slot : slots) {
                timetableSlotRepository.delete(slot);
            }
            
            // Now delete the subject
            subjectRepository.delete(subject);
        }
    }
    
    public long count() {
        return subjectRepository.count();
    }
    
    public long countElectives() {
        return subjectRepository.findByIsElective(true).size();
    }
}
