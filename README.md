# Smart Timetable Generator

A comprehensive AI-powered scheduling system for higher education institutions. Built with Spring Boot backend and HTML/CSS/JavaScript frontend.

## Features

- **Role-based Access**: Three user roles - Admin, Faculty, and Student
- **AI-Powered Timetable Generation**: Automatic scheduling with conflict detection
- **Room Management**: Real-time room availability and utilization tracking
- **Faculty Load Balancing**: Workload monitoring and leave management
- **NEP 2020 Compliance**: Elective handling with multidisciplinary slots
- **Export Options**: PDF, Excel, iCal, and JSON/API formats

## Technology Stack

- **Backend**: Spring Boot 3.2, Spring Security, Spring Data JPA
- **Database**: H2 (in-memory) for development
- **Security**: JWT-based authentication
- **Frontend**: HTML5, CSS3, Vanilla JavaScript
- **Build Tool**: Maven

## Project Structure

```
src/
├── main/
│   ├── java/com/bennett/timetable/
│   │   ├── config/         # Configuration classes
│   │   ├── controller/     # REST API controllers
│   │   ├── model/          # Entity models
│   │   ├── repository/     # JPA repositories
│   │   ├── security/       # JWT and security config
│   │   ├── service/        # Business logic
│   │   └── TimetableApplication.java
│   └── resources/
│       ├── static/         # Frontend files
│       │   ├── css/
│       │   ├── js/
│       │   └── *.html
│       └── application.properties
└── test/
```

## Getting Started

### Prerequisites

- Java 17 or higher
- Maven 3.8+

### Running the Application

1. Clone the repository:
```bash
git clone <repository-url>
cd smart-timetable
```

2. Build and run:
```bash
mvn spring-boot:run
```

3. Access the application:
- Frontend: http://localhost:8080/login.html
- H2 Console: http://localhost:8080/h2-console
  - JDBC URL: `jdbc:h2:mem:timetabledb`
  - Username: `sa`
  - Password: (empty)

### Default Login Credentials

| Role  | Email                     | Password    |
|-------|---------------------------|-------------|
| Admin | admin@bennett.edu.in      | admin123    |
| Faculty | sharma@bennett.edu.in   | faculty123  |
| Student | rahul.singh@bennett.edu.in | student123 |

## API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `POST /api/auth/register` - User registration
- `GET /api/auth/me` - Get current user

### Admin
- `GET /api/admin/dashboard` - Dashboard statistics
- `GET /api/admin/users` - List all users
- `GET /api/admin/subjects` - List subjects
- `GET /api/admin/rooms` - List rooms
- `GET /api/admin/batches` - List batches
- `POST /api/admin/timetables/{id}/generate` - Generate timetable
- `POST /api/admin/timetables/{id}/publish` - Publish timetable
- `GET /api/admin/leaves` - Leave requests

### Faculty
- `GET /api/faculty/timetable` - Get faculty timetable
- `GET /api/faculty/subjects` - Get assigned subjects
- `POST /api/faculty/leaves` - Request leave
- `GET /api/faculty/notifications` - Get notifications

### Student
- `GET /api/student/timetable` - Get student timetable
- `GET /api/student/subjects` - Get enrolled subjects
- `GET /api/student/notifications` - Get notifications

## Key Features

### 1. Login & Role Selection
- Unified login page with role selection
- JWT-based authentication
- Secure password hashing with BCrypt

### 2. Admin Dashboard
- Real-time statistics cards
- Conflict detection panel
- Timetable preview with batch tabs
- Re-generate button for AI scheduling

### 3. Input Configuration Wizard (5 Steps)
1. Basic Setup - Semester, working days, class limits
2. Subjects & Faculty - Add subjects with faculty assignments
3. Room Configuration - Manage classrooms and labs
4. Fixed Slots - Lock special sessions
5. Review & Generate - Final preview and AI generation

### 4. Faculty Timetable
- Personal weekly schedule
- Workload distribution chart
- Leave request system
- Real-time notifications

### 5. Student Timetable
- Mobile-responsive design
- "Today" banner with quick class overview
- Day/Week/Month view modes
- Subject list and notices panel
- Export to PDF/iCal

### 6. Room Management
- Real-time room status (Available/Occupied/Maintenance)
- Over-capacity warnings
- Equipment tracking
- Utilization charts

### 7. Faculty Load Management
- Workload distribution with visual bars
- Overload/Underused detection
- Leave request approval
- Substitute assignment
- Department-wise analysis

### 8. Publish & Export
- Pre-publish checklist (5 items)
- Version history with rollback
- Multiple export formats:
  - PDF (per batch or all)
  - Excel spreadsheet
  - iCal calendar subscription
  - JSON/API for integrations
- Bulk notification to users

## AI Timetable Generation Algorithm

The system uses a constraint-satisfaction approach:

1. **Constraints Considered**:
   - Faculty availability (no double-booking)
   - Room capacity limits
   - Batch schedule conflicts
   - Lab requirements (lab rooms for practical subjects)
   - Fixed slots (guest lectures, seminars)
   - Maximum classes per day per batch

2. **Conflict Detection**:
   - Real-time conflict flagging
   - Auto-fix suggestions
   - Manual resolution interface

3. **Optimization**:
   - Distributes classes evenly across week
   - Balances faculty workload
   - Maximizes room utilization

## Security Features

- JWT token-based authentication
- Role-based access control (RBAC)
- BCrypt password hashing
- CORS configuration
- Stateless session management
- Protected API endpoints

## NEP 2020 Compliance

- Elective subjects grouped into shared time slots
- Multi-department elective handling
- Flexible credit system support
- Interdisciplinary course scheduling

## Future Enhancements

- [ ] Email notifications integration
- [ ] Mobile app (React Native/Flutter)
- [ ] Advanced AI optimization (genetic algorithms)
- [ ] Room booking for extracurricular activities
- [ ] Exam timetable generation
- [ ] Integration with existing student information systems
- [ ] Analytics dashboard with historical data

## License

This project is created for educational purposes.

## Authors

- Bennett University Project Team
