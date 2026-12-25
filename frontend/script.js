
const API_URL = "http://localhost:5000/api";

const requestForm = document.getElementById("requestForm");

if (requestForm) {
    const successMessage = document.getElementById("successMessage");
    const applicationIdText = document.getElementById("applicationId");

    requestForm.addEventListener("submit", async function(event) {
        event.preventDefault();
      

        const button = requestForm.querySelector('button[type="submit"]');
        const gender = document.querySelector('input[name="gender"]:checked');

        button.disabled = true;
        button.textContent = "Submitting...";

        try {
            const response = await fetch(`${API_URL}/applications`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    name: document.getElementById("name").value.trim(),
                    phone: document.getElementById("phone").value.trim(),
                    gender: gender.value,
                    city: document.getElementById("city").value.trim(),
                    state: document.getElementById("state").value
                })
            });

            const data = await response.json();
            
            if (!response.ok) {
                throw new Error(data.message || "Submission failed");
            }

            applicationIdText.textContent = "Application ID: " + data.applicationId;

            successMessage.hidden = false;
            successMessage.removeAttribute("hidden");
            successMessage.style.display = "block";
           
            button.textContent = "Submitted Successfully";

        } catch (error) {
            alert(error.message);
            button.textContent = "Submit Request";
        } finally {
    button.disabled = false;
   
}
    });
}
// TRACK APPLICATION

const trackForm = document.getElementById("trackForm");

if (trackForm) {
    trackForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        const applicationID = document.getElementById("applicationID").value.trim();
        const trackResult = document.getElementById("trackResult");
        const trackError = document.getElementById("trackError");

        trackResult.hidden = true;
        trackError.hidden = true;

        try {
            const response = await fetch(
                `${API_URL}/applications/track/${encodeURIComponent(applicationID)}`
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Application not found");
            }

            document.getElementById("resultID").textContent = data.applicationId;
            document.getElementById("resultName").textContent = data.name;
            document.getElementById("resultStatus").textContent = data.status;
            document.getElementById("resultDate").textContent = data.submittedAt;

            trackResult.hidden = false;

        } catch (error) {
            trackError.textContent = error.message;
            trackError.hidden = false;
        }
    });
}
// VERIFY CERTIFICATE

const verifyForm = document.getElementById("verifyForm");

if (verifyForm) {
    verifyForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        const certificateId = document.getElementById("certificateId").value.trim();
        const verifyResult = document.getElementById("verifyResult");
        const verifyError = document.getElementById("verifyError");

        verifyResult.style.display = "none";
        verifyError.textContent = "";

        try {
            const response = await fetch(
                `${API_URL}/certificates/verify/${encodeURIComponent(certificateId)}`
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Certificate not found");
            }

            document.getElementById("verifyName").textContent = data.name;
            document.getElementById("verifyPhone").textContent = data.phone;
            document.getElementById("verifyDate").textContent = data.issuedOn;
            document.getElementById("verifyStatus").textContent = data.status;

            verifyResult.style.display = "block";

        } catch (error) {
            verifyError.textContent = error.message;
        }
    });
}
// ADMIN LOGIN

const adminLoginForm = document.getElementById("adminLoginForm");

if (adminLoginForm) {
    adminLoginForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        const username = document.getElementById("adminUsername").value.trim();
        const password = document.getElementById("adminPassword").value;
        const loginMessage = document.getElementById("loginMessage");

        loginMessage.textContent = "Logging in...";
        loginMessage.style.color = "blue";

        try {
            const response = await fetch(`${API_URL}/admin/login`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ username, password })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Login failed");
            }

            sessionStorage.setItem("adminToken", data.token);

            loginMessage.textContent = "Login successful!";
            loginMessage.style.color = "green";

            window.location.href = "admin-dashboard.html";

        } catch (error) {
            loginMessage.textContent = error.message;
            loginMessage.style.color = "red";
        }
    });
}

// ADMIN DASHBOARD

const applicationsList = document.getElementById("applicationsList");
const certificatesList = document.getElementById("certificatesList");
const logoutButton = document.getElementById("logoutButton");

if (applicationsList && certificatesList) {
    const token = sessionStorage.getItem("adminToken");

    if (!token) {
        window.location.href = "admin.html";
    }

    async function loadDashboard() {
        try {
            const headers = {
                Authorization: `Bearer ${token}`
            };

            const [appResponse, certResponse] = await Promise.all([
                fetch(`${API_URL}/admin/applications`, { headers }),
                fetch(`${API_URL}/admin/certificates`, { headers })
            ]);

            const applications = await appResponse.json();
            const certificates = await certResponse.json();

            if (!appResponse.ok) {
                throw new Error(applications.message || "Applications loading failed");
            }

            if (!certResponse.ok) {
                throw new Error(certificates.message || "Certificates loading failed");
            }

            applicationsList.textContent = "";

            applications.forEach(app => {
                const item = document.createElement("div");
                const details = document.createElement("p");

                details.textContent =
                    `${app.name} | ${app.applicationId} | ${app.status}`;

                item.appendChild(details);

                if (app.status === "Pending") {
                    const approveButton = document.createElement("button");
                    approveButton.textContent = "Approve";

                    approveButton.addEventListener("click", () => {
                        updateApplication(app.applicationId, "approve");
                    });

                    const rejectButton = document.createElement("button");
                    rejectButton.textContent = "Reject";

                    rejectButton.addEventListener("click", () => {
                        updateApplication(app.applicationId, "reject");
                    });

                    item.appendChild(approveButton);
                    item.appendChild(rejectButton);
                }

                applicationsList.appendChild(item);
            });

            certificatesList.textContent = "";

            certificates.forEach(cert => {
    const item = document.createElement("div");

    const details = document.createElement("p");
    details.textContent = `${cert.certificateId} | ${cert.status}`;
    item.appendChild(details);

    if (cert.status === "Valid") {
        const revokeButton = document.createElement("button");
        revokeButton.textContent = "Revoke";

        revokeButton.addEventListener("click", () => {
            revokeCertificate(cert.certificateId);
        });

        item.appendChild(revokeButton);
    }

    certificatesList.appendChild(item);
});
        } catch (error) {
            applicationsList.textContent = error.message;
            certificatesList.textContent = error.message;
        }
    }

    async function updateApplication(applicationId, action) {
    try {
        const response = await fetch(
            `${API_URL}/admin/applications/${applicationId}/${action}`,
            {
                method: "PATCH",
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Update failed");
        }

        alert(data.message || "Application updated successfully!");
        loadDashboard();

    } catch (error) {
        alert(error.message);
    }
}

async function revokeCertificate(certificateId) {
    if (!confirm("Are you sure you want to revoke this certificate?")) {
        return;
    }

    try {
        const response = await fetch(
            `${API_URL}/admin/certificates/${certificateId}/revoke`,
            {
                method: "PATCH",
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Revocation failed");
        }

        alert("Certificate revoked successfully!");
        loadDashboard();

    } catch (error) {
        alert(error.message);
    }
}
    loadDashboard();
}

if (logoutButton) {
    logoutButton.addEventListener("click", function() {
        sessionStorage.removeItem("adminToken");
        window.location.href = "admin.html";
    });
}
