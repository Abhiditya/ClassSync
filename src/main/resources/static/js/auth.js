// Authentication Utilities
const API_BASE_URL = '';

function getToken() {
    return localStorage.getItem('token');
}

function setToken(token) {
    localStorage.setItem('token', token);
}

function getUser() {
    const userStr = localStorage.getItem('user');
    return userStr ? JSON.parse(userStr) : null;
}

function setUser(user) {
    localStorage.setItem('user', JSON.stringify(user));
}

function isAuthenticated() {
    return !!getToken();
}

function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/login.html';
}

async function apiCall(endpoint, options = {}) {
    const token = getToken();
    const headers = {
        'Content-Type': 'application/json',
        ...options.headers
    };

    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(endpoint, {
        ...options,
        headers
    });

    if (!response.ok) {
        if (response.status === 401) {
            logout();
        }
        const errorText = await response.text().catch(() => 'No error details');
        throw new Error(`API Error ${response.status}: ${response.statusText}. ${errorText}`);
    }

    return response.json();
}

function checkAuth() {
    if (!isAuthenticated()) {
        window.location.href = '/login.html';
        return false;
    }
    return true;
}

function getUserRole() {
    const user = getUser();
    return user ? user.role : null;
}

function redirectBasedOnRole() {
    const role = getUserRole();
    if (!role) {
        window.location.href = '/login.html';
        return;
    }
    
    switch(role) {
        case 'ADMIN':
            window.location.href = '/admin-dashboard.html';
            break;
        case 'FACULTY':
            window.location.href = '/faculty-timetable.html';
            break;
        case 'STUDENT':
            window.location.href = '/student-timetable.html';
            break;
        default:
            window.location.href = '/login.html';
    }
}
