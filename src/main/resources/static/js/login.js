// Login Page JavaScript
let selectedRole = 'ADMIN';

document.addEventListener('DOMContentLoaded', function() {
    // Role card selection
    const roleCards = document.querySelectorAll('.role-card');
    roleCards.forEach(card => {
        card.addEventListener('click', function() {
            roleCards.forEach(c => c.classList.remove('active'));
            this.classList.add('active');
            selectedRole = this.dataset.role;
            document.getElementById('selectedRoleText').textContent = 
                selectedRole.charAt(0) + selectedRole.slice(1).toLowerCase();
        });
    });
    
    // Select first role by default
    roleCards[0].classList.add('active');
    
    // Login form submission
    const loginForm = document.getElementById('loginForm');
    loginForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        
        console.log('Attempting login with:', email);
        
        try {
            const response = await fetch('/api/auth/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ email, password })
            });
            
            console.log('Response status:', response.status);
            
            if (!response.ok) {
                const errorText = await response.text();
                console.error('Login error:', errorText);
                throw new Error(`Login failed (${response.status}): ${errorText}`);
            }
            
            const data = await response.json();
            console.log('Login successful:', data);
            
            // Check if user role matches selected role
            if (data.user.role !== selectedRole) {
                alert(`You selected ${selectedRole} but your account is ${data.user.role}. Please select the correct role.`);
                return;
            }
            
            // Store token and user info
            setToken(data.token);
            setUser(data.user);
            
            // Redirect based on role
            redirectBasedOnRole();
            
        } catch (error) {
            console.error('Login error:', error);
            alert('Login failed: ' + error.message);
        }
    });
});
