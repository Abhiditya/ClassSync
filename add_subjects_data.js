// Script to add subjects and faculty from the provided data
const subjectData = [
    { dept: 'CSE', code: 'CS-301', name: 'Design & Analysis of Algorithms', faculty: 'Dr. Arindam Das', roomType: 'Lecture Hall', credits: 4, type: 'THEORY' },
    { dept: 'CSE', code: 'CS-302', name: 'Database Management Systems', faculty: 'Prof. Sunita Reddy', roomType: 'Lecture Hall', credits: 3, type: 'THEORY' },
    { dept: 'CSE', code: 'CS-303', name: 'Operating Systems Lab', faculty: 'Dr. Rajesh Khanna', roomType: 'Computer Lab', credits: 2, type: 'LAB' },
    { dept: 'CSE', code: 'CS-304', name: 'Theory of Computation', faculty: 'Prof. Amitav Ghosh', roomType: 'Lecture Hall', credits: 3, type: 'THEORY' },
    { dept: 'ECE', code: 'EC-201', name: 'Digital Electronics', faculty: 'Dr. Meenakshi Iyer', roomType: 'Lecture Hall', credits: 4, type: 'THEORY' },
    { dept: 'ECE', code: 'EC-202', name: 'Signals and Systems', faculty: 'Prof. Vikram Sarabhai', roomType: 'Lecture Hall', credits: 4, type: 'THEORY' },
    { dept: 'ECE', code: 'EC-203', name: 'Microprocessor & Controller', faculty: 'Dr. S. Chatterjee', roomType: 'Electronics Lab', credits: 3, type: 'LAB' },
    { dept: 'ECE', code: 'EC-204', name: 'Analog Communications', faculty: 'Prof. Neha Kapoor', roomType: 'Lecture Hall', credits: 3, type: 'THEORY' },
    { dept: 'ME', code: 'ME-101', name: 'Thermodynamics', faculty: 'Dr. G. Viswanathan', roomType: 'Lecture Hall', credits: 4, type: 'THEORY' },
    { dept: 'ME', code: 'ME-102', name: 'Strength of Materials', faculty: 'Prof. Hitesh Mehra', roomType: 'Lecture Hall', credits: 3, type: 'THEORY' },
    { dept: 'ME', code: 'ME-103', name: 'Manufacturing Processes', faculty: 'Dr. Anil Kulkarni', roomType: 'Workshop/Lab', credits: 3, type: 'LAB' },
    { dept: 'ME', code: 'ME-104', name: 'Fluid Mechanics', faculty: 'Prof. Sanjay Deshmukh', roomType: 'Lecture Hall', credits: 4, type: 'THEORY' }
];

// Function to add subjects via API
async function addSubjectsFromData() {
    const API_URL = 'http://localhost:8080';
    
    try {
        // Get authentication token
        const token = localStorage.getItem('token');
        if (!token) {
            console.error('Please login first');
            return;
        }

        // Get existing faculty to map names to IDs
        const facultyResponse = await fetch(`${API_URL}/api/admin/users`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const allFaculty = await facultyResponse.json();
        const facultyMap = {};
        allFaculty.forEach(f => {
            facultyMap[f.name] = f.id;
        });

        // Add each subject
        for (const subject of subjectData) {
            const facultyId = facultyMap[subject.faculty];
            if (!facultyId) {
                console.warn(`Faculty not found: ${subject.faculty}`);
                continue;
            }

            const subjectData = {
                name: subject.name,
                code: subject.code,
                department: subject.dept,
                type: subject.type,
                sessionsPerWeek: subject.credits, // Use credits as sessions per week
                requiresLab: subject.type === 'LAB',
                isElective: false,
                faculty: [facultyId]
            };

            try {
                const response = await fetch(`${API_URL}/api/admin/subjects`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`
                    },
                    body: JSON.stringify(subjectData)
                });

                if (response.ok) {
                    console.log(`Successfully added: ${subject.name}`);
                } else {
                    console.error(`Failed to add ${subject.name}:`, await response.text());
                }
            } catch (error) {
                console.error(`Error adding ${subject.name}:`, error);
            }
        }

        console.log('Subject addition process completed');
    } catch (error) {
        console.error('Error in addSubjectsFromData:', error);
    }
}

console.log('Run addSubjectsFromData() in browser console after logging in');
