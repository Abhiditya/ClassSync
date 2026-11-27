package com.bennett.timetable.service;

import com.bennett.timetable.model.Batch;
import com.bennett.timetable.repository.BatchRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class BatchService {
    
    @Autowired
    private BatchRepository batchRepository;
    
    public Batch createBatch(Batch batch) {
        return batchRepository.save(batch);
    }
    
    public Optional<Batch> findById(Long id) {
        return batchRepository.findById(id);
    }
    
    public Optional<Batch> findByCode(String code) {
        return batchRepository.findByCode(code);
    }
    
    public List<Batch> findAll() {
        return batchRepository.findAll();
    }
    
    public List<Batch> findByDepartment(String department) {
        return batchRepository.findByDepartment(department);
    }
    
    public List<Batch> findByProgramType(String programType) {
        return batchRepository.findByProgramType(programType);
    }
    
    public List<Batch> findBySemester(Integer semester) {
        return batchRepository.findBySemester(semester);
    }
    
    public Batch updateBatch(Long id, Batch batchDetails) {
        Optional<Batch> batchOpt = batchRepository.findById(id);
        if (batchOpt.isPresent()) {
            Batch batch = batchOpt.get();
            batch.setName(batchDetails.getName());
            batch.setCode(batchDetails.getCode());
            batch.setDepartment(batchDetails.getDepartment());
            batch.setProgramType(batchDetails.getProgramType());
            batch.setSemester(batchDetails.getSemester());
            batch.setStudentCount(batchDetails.getStudentCount());
            batch.setMaxClassesPerDay(batchDetails.getMaxClassesPerDay());
            batch.setSubjects(batchDetails.getSubjects());
            return batchRepository.save(batch);
        }
        return null;
    }
    
    public void deleteBatch(Long id) {
        batchRepository.deleteById(id);
    }
    
    public long count() {
        return batchRepository.count();
    }
}
