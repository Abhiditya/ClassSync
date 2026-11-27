package com.bennett.timetable.service;

import com.bennett.timetable.model.Configuration;
import com.bennett.timetable.repository.ConfigurationRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.Optional;

@Service
public class ConfigurationService {
    
    @Autowired
    private ConfigurationRepository configurationRepository;
    
    public Configuration getConfiguration() {
        return configurationRepository.findAll().stream().findFirst()
            .orElseGet(() -> {
                Configuration config = new Configuration();
                return configurationRepository.save(config);
            });
    }
    
    public Configuration updateConfiguration(Configuration config) {
        Optional<Configuration> existing = configurationRepository.findById(config.getId());
        if (existing.isPresent()) {
            Configuration current = existing.get();
            current.setWorkingDays(config.getWorkingDays());
            current.setSemesterName(config.getSemesterName());
            current.setAcademicYear(config.getAcademicYear());
            current.setInstituteName(config.getInstituteName());
            current.setMaxClassesPerDay(config.getMaxClassesPerDay());
            current.setLabSlotsPerWeek(config.getLabSlotsPerWeek());
            current.setStartTime(config.getStartTime());
            current.setSlotDuration(config.getSlotDuration());
            current.setBreakTime(config.getBreakTime());
            current.setBreakDuration(config.getBreakDuration());
            return configurationRepository.save(current);
        }
        return configurationRepository.save(config);
    }
}
