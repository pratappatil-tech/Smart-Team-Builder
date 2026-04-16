# backend/ai_engine/matcher.py

DOMAIN_ROLES = {
    "web development": ["frontend", "backend", "database", "presentation"],
    "ai": ["ml", "data", "backend", "presentation"],
    "data science": ["data", "ml", "backend", "presentation"],
    "cyber security": ["security", "backend", "presentation"],
    "app development": ["android", "backend", "database", "presentation"],
    "general": ["frontend", "backend", "database", "presentation"]
}


def build_teams(students, theme, team_size):
    roles = DOMAIN_ROLES.get(theme, DOMAIN_ROLES["general"])
    teams = []
    used = set()

    while len(used) < len(students):
        team = []

        for role in roles:
            if len(team) >= team_size:
                break

            for s in students:
                if s["_id"] in used:
                    continue

                if role in s["skills"]:
                    team.append(s)
                    used.add(s["_id"])
                    break

        for s in students:
            if len(team) >= team_size:
                break

            if s["_id"] not in used:
                team.append(s)
                used.add(s["_id"])

        if not team:
            break

        teams.append(team[:team_size])

    return teams


def compatibility_score(team, roles):

    skills = []

    for m in team:
        skills.extend(m["skills"])

    matched = 0

    for r in roles:
        if r in skills:
            matched += 1

    return int((matched / len(roles)) * 100)
