package com.bennett.timetable.service;

import com.bennett.timetable.model.Notification;
import com.bennett.timetable.model.User;
import com.bennett.timetable.repository.NotificationRepository;
import com.bennett.timetable.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class NotificationService {
    
    @Autowired
    private NotificationRepository notificationRepository;
    
    @Autowired
    private UserRepository userRepository;
    
    public Notification notifyUser(Long userId, String title, String message, Notification.Type type) {
        Notification notification = new Notification();
        User user = userRepository.findById(userId).orElse(null);
        notification.setUser(user);
        notification.setTitle(title);
        notification.setMessage(message);
        notification.setType(type);
        return notificationRepository.save(notification);
    }
    
    public void notifyAllUsers(String title, String message, Notification.Type type) {
        List<User> users = userRepository.findAll();
        for (User user : users) {
            Notification notification = new Notification();
            notification.setUser(user);
            notification.setTitle(title);
            notification.setMessage(message);
            notification.setType(type);
            notification.setRecipientType(Notification.RecipientType.ALL);
            notificationRepository.save(notification);
        }
    }
    
    public void notifyByRole(User.Role role, String title, String message, Notification.Type type) {
        List<User> users = userRepository.findByRole(role);
        if (users.isEmpty()) {
            return;
        }
        
        Notification.RecipientType recipientType;
        switch (role) {
            case FACULTY:
                recipientType = Notification.RecipientType.FACULTY;
                break;
            case STUDENT:
                recipientType = Notification.RecipientType.STUDENT;
                break;
            case ADMIN:
                recipientType = Notification.RecipientType.ADMIN;
                break;
            default:
                recipientType = Notification.RecipientType.ALL;
                break;
        }
        
        for (User user : users) {
            Notification notification = new Notification();
            notification.setUser(user);
            notification.setTitle(title);
            notification.setMessage(message);
            notification.setType(type);
            notification.setRecipientType(recipientType);
            notificationRepository.save(notification);
        }
    }
    
    public List<Notification> findByUser(Long userId) {
        return notificationRepository.findByUserIdOrderByCreatedAtDesc(userId);
    }
}
