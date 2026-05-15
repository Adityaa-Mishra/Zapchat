# API Documentation

## Auth

### POST /api/auth/signup
Create a new user.

Request body:
- username (string, required)
- password (string, required)
- gender (male|female, required)
- interestedIn (male|female|both, required)
- bio (string, optional)
- interests (array of strings, optional)
- avatarUrl (string, optional)

### POST /api/auth/login
Authenticate and return JWT.

Request body:
- username (string, required)
- password (string, required)

### GET /api/auth/me
Get current user profile.

## Profile

### GET /api/profile/me
Return authenticated user profile.

### PUT /api/profile/me
Update profile fields: bio, interests, avatarUrl, interestedIn.

### GET /api/profile/:id
Fetch another user's public profile.

## History

### GET /api/history
Fetch paginated call history for authenticated user.
Query: page, limit

### DELETE /api/history/:id
Delete a history item belonging to the authenticated user.

## Reports

### POST /api/reports
Report another user.
Request body:
- reportedUserId (string, required)
- reason (string, required)

### GET /api/reports
Fetch own report submissions.
