package com.bennett.timetable.repository;

import com.bennett.timetable.model.Notification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface NotificationRepository extends JpaRepository<Notification, Long> {
    List<Notification> findByUserId(Long userId);
    List<Notification> findByUserIdAndIsReadFalse(Long userId);
    List<Notification> findByRecipientType(Notification.RecipientType recipientType);
    List<Notification> findByUserIdOrderByCreatedAtDesc(Long userId);
}
