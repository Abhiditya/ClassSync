// Main Application JavaScript

document.addEventListener('DOMContentLoaded', function() {
    // Redirect to login if not authenticated
    if (!isAuthenticated()) {
        window.location.href = '/login.html';
        return;
    }
    
    // Redirect based on role
    redirectBasedOnRole();
});
