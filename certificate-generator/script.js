document.addEventListener('DOMContentLoaded', () => {
    // --- CONFIGURATION & DOM ELEMENTS ---
    
    // ⚠️ IMPORTANT: Paste your published CSV link here.
    const GOOGLE_SHEET_CSV_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vQUc7MLcTQ7eXItAlfO0wtm2i49VfK9wxsmF_U3gAF9Qa_-0Yk3SiKdkMKcGzmcds4z6ZouOlwm3SWt/pub?output=csv'; 

    const form = document.getElementById('certificate-form');
    const fullNameInput = document.getElementById('fullName');
    const emailInput = document.getElementById('email');
    const nameError = document.getElementById('nameError');
    const emailError = document.getElementById('emailError');

    let sanitizedAttendees = []; // Holds the fetched data
    const certificateTemplate = 'certificate-template.jpg';

    // --- 1. CSV PARSING HELPER ---
    const parseCSV = (csvText) => {
        const rows = csvText.trim().split('\n');
        // Skips the header row (i=1)
        const data = [];

        for (let i = 1; i < rows.length; i++) {
            const cols = rows[i].split(',');
            if (cols.length >= 2) {
                // Assumes Name (index 0) and Email (index 1)
                data.push({
                    fullName: cols[0].trim(),
                    email: cols[1].trim().toLowerCase()
                });
            }
        }
        return data;
    };

    // --- 2. DATA FETCHING FUNCTION ---
    const fetchAttendeeData = async () => {
        try {
            const response = await fetch(GOOGLE_SHEET_CSV_URL);
            if (!response.ok) {
                throw new Error(`HTTP error! Status: ${response.status}`);
            }
            const csvText = await response.text();
            
            const attendees = parseCSV(csvText); 
            
            // Clean and store data globally
            sanitizedAttendees = attendees.map(a => ({
                fullName: a.fullName.trim(),
                email: a.email.trim().toLowerCase()
            }));
            
            console.log(`Successfully loaded ${sanitizedAttendees.length} attendees.`);

        } catch (error) {
            console.error('Error loading attendee data:', error);
            alert('Could not load the attendee list. Please check the published CSV link and internet connection.');
        }
    };
    
    // Fetch data immediately when the page loads
    fetchAttendeeData();

    // --- 3. VALIDATION AND SEARCH FUNCTION ---
    const validateAndSearch = (event) => {
        event.preventDefault(); 
        
        nameError.textContent = '';
        emailError.textContent = '';

        const name = fullNameInput.value.trim();
        const email = emailInput.value.trim().toLowerCase();
        let isValid = true;
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        // Basic Input Validation (omitted for brevity, but should be added for production)
        if (name.length < 3) { nameError.textContent = 'Full name required.'; isValid = false; }
        if (!emailRegex.test(email)) { emailError.textContent = 'Invalid email.'; isValid = false; }
        if (!isValid) return; 

        // Check if data is loaded
        if (sanitizedAttendees.length === 0) {
            alert("Attendee list is still loading or failed to load. Please wait a moment and try again.");
            return;
        }

        // CRITICAL VALIDATION: Case-insensitive name match AND exact email match (case-insensitive)
        const foundAttendee = sanitizedAttendees.find(
            a => a.fullName.toUpperCase() === name.toUpperCase() && a.email === email
        );

        if (foundAttendee) {
            // Match found! Generate certificate.
            generateCertificate(foundAttendee.fullName);
        } else {
            // No match found! Access denied.
            alert("Sorry, your name and email combination was not found in the official attendance list. Access Denied.");
        }
    };

    // --- 4. CERTIFICATE GENERATION FUNCTION (Canvas Drawing) ---
    const generateCertificate = (name) => {
        const canvas = document.getElementById('certificate-canvas');
        const ctx = canvas.getContext('2d');
        const img = new Image();

        img.onload = () => {
            // Draw Background (Template)
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

            // Configure Text
            ctx.fillStyle = '#212121';
            ctx.textAlign = 'center';
            ctx.font = 'bold 70px Roboto, sans-serif'; 
            
            // Placement 
            const x = canvas.width / 2;
            const y = 390; // *** ADJUST THIS Y-COORDINATE IF NAME IS NOT CENTERED ON TEMPLATE ***
            
            ctx.fillText(name.toUpperCase(), x, y);

            // Automatic Download
            const dataURL = canvas.toDataURL('image/png');
            const downloadLink = document.createElement('a');
            downloadLink.href = dataURL;
            downloadLink.download = `DevFest_Certificate_${name.replace(/\s/g, '_')}.png`;

            document.body.appendChild(downloadLink);
            downloadLink.click();
            document.body.removeChild(downloadLink);
            
            alert(`Certificate for ${name} has been successfully generated and downloaded!`);
        };

        img.onerror = () => {
            alert(`Error: The certificate template image "${certificateTemplate}" could not be loaded. Ensure the file is named "certificate-template.jpg".`);
        };

        img.src = certificateTemplate;
    };

    // --- Event Listener ---
    form.addEventListener('submit', validateAndSearch);
});