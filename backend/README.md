# CredVault – Certificate Issuing & Verification Platform

## Project Overview
CredVault is a backend application developed to manage certificate requests, approvals, rejections, verification and revocation.

## Technologies Used
- Node.js
- Express.js
- SQLite Database
- JWT Authentication
- bcryptjs
- Postman for API Testing

## Features
- Submit certificate applications
- Track application status
- Admin login authentication
- View all applications
- Approve or reject applications
- Automatically generate certificates after approval
- Verify certificates
- View and revoke certificates

## Database Tables
1. Applications
2. Certificates
3. Admins

## Installation

```bash
npm install
node server.js
```

Server URL: `http://localhost:5000`

## Admin Demo Login
- Username: admin
- Password: Admin@123

## API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| POST | /api/applications | Submit application |
| GET | /api/applications/track/:applicationId | Track application |
| GET | /api/certificates/verify/:certificateId | Verify certificate |
| POST | /api/admin/login | Admin login |
| GET | /api/admin/applications | View applications |
| PATCH | /api/admin/applications/:applicationId/approve | Approve application |
| PATCH | /api/admin/applications/:applicationId/reject | Reject application |
| GET | /api/admin/certificates | View certificates |
| GET | /api/admin/certificates/:certificateId/revoke | Revoke certificate |

## Conclusion
The CredVault backend provides APIs for secure certificate application management and certificate verification.
