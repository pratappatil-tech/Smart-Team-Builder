# SmartTeam Hackathon System - Codex Instructions

Project Structure:

backend/
  routes/
    auth_routes.py
    hackathon_routes.py
    user_routes.py
  ai_engine/
    matcher.py
  models/
    db.py

frontend/
  src/
    App.js
    components/
      HackathonCard.jsx
      ParticipantPanel.jsx
      OrganizerPanel.jsx
      MyTeamPanel.jsx

Database:
MongoDB

Collections:
users
hackathons
registrations
teams
locked_teams

Roles:
admin
organizer
student


System Flow:

Organizer creates hackathon
Admin approves hackathon
Students register
Teams are generated using skill-based matcher
Students accept team invitation
Once all members accept team → team becomes confirmed
Confirmed teams are moved to locked_teams collection
Locked teams are excluded from further generation


Required Fixes:

1. Teams must be generated based on skills using matcher.py.
2. Enforce team size limit strictly.
3. Show hackathon start date, end date, and domain in UI.
4. Show team member skills in MyTeamPanel.
5. Fix login error handling for incorrect password.
6. Fix team status update after all members accept.
7. Lock teams after all members accept.
8. Add admin view for active hackathons.
9. Implement student profile with year and department.
10. Domain-based skill selection.
11. Fix React buttons: Learn More, Manage, Edit.
12. Display organizer name on admin dashboard.
13. Prevent duplicate hackathon registration.


Important Rules:

Do not change database schema unnecessarily.
Preserve existing API endpoints.
Maintain compatibility with MongoDB ObjectId.
Use React functional components.
Use Flask for backend routes.

Testing Scenario:

15 students
2 organizers
1 admin

Expected behaviour:

Teams contain diverse skills
Team size never exceeds limit
Teams lock after acceptance
Students can see member skills
Admin can view pending and active hackathons