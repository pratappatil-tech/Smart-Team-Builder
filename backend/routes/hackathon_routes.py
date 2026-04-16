from datetime import datetime

import jwt
from bson.objectid import ObjectId
from flask import Blueprint, request

from ai_engine.matcher import DOMAIN_ROLES, build_teams, compatibility_score
from config import Config
from models.db import hackathons, locked_teams, registrations, teams, users
from routes.protected import token_required

hackathon_bp = Blueprint("hackathons", __name__)


def get_user():
    auth = request.headers.get("Authorization", "")
    if not auth:
        return None

    try:
        token = auth.split(" ")[1]
        return jwt.decode(token, Config.JWT_SECRET, algorithms=["HS256"])
    except Exception:
        return None


def parse_object_id(value):
    try:
        return ObjectId(value)
    except Exception:
        return None


def normalize_skills(raw_skills):
    if isinstance(raw_skills, list):
        values = raw_skills
    elif isinstance(raw_skills, str):
        values = raw_skills.split(",")
    else:
        values = []

    cleaned = []
    for skill in values:
        normalized = str(skill).strip().lower()
        if normalized and normalized not in cleaned:
            cleaned.append(normalized)
    return cleaned


def serialize_hackathon(hackathon_doc, include_organizer=False):
    hackathon = dict(hackathon_doc)
    hackathon["_id"] = str(hackathon["_id"])
    hackathon["domain"] = hackathon.get("domain") or hackathon.get("theme", "general")

    if include_organizer:
        organizer = users.find_one({"_id": parse_object_id(hackathon.get("organizer_id"))})
        hackathon["organizer_name"] = organizer["name"] if organizer else "Unknown"

    return hackathon


def build_member_details(member_ids, registration_map=None):
    details = []
    registration_map = registration_map or {}

    for member_id in member_ids:
        user_doc = users.find_one({"_id": parse_object_id(member_id)})
        registration_doc = registration_map.get(member_id) or {}
        details.append(
            {
                "id": member_id,
                "name": user_doc["name"] if user_doc else "Unknown",
                "skills": registration_doc.get("skills", []),
                "year": user_doc.get("year", ""),
                "department": user_doc.get("department", ""),
            }
        )

    return details


def get_registration_map(hackathon_id, member_ids):
    result = {}
    for registration in registrations.find(
        {"hackathon_id": hackathon_id, "student_id": {"$in": member_ids}}
    ):
        result[registration["student_id"]] = registration
    return result


def serialize_team(team_doc):
    team = dict(team_doc)
    team["_id"] = str(team["_id"])
    team["accepted"] = team.get("accepted", team.get("members", []))
    team["member_details"] = build_member_details(
        team.get("members", []),
        get_registration_map(team["hackathon_id"], team.get("members", [])),
    )
    team["member_names"] = [member["name"] for member in team["member_details"]]
    hackathon = hackathons.find_one({"_id": parse_object_id(team.get("hackathon_id"))})
    if hackathon:
        team["hackathon_name"] = hackathon.get("name", "")
        team["hackathon_domain"] = hackathon.get("domain") or hackathon.get("theme", "general")
    return team


def lock_team_document(team_doc):
    team_id = str(team_doc["_id"])
    confirmed_team = dict(team_doc)
    confirmed_team.pop("_id", None)
    confirmed_team["accepted"] = list(team_doc.get("members", []))
    confirmed_team["status"] = "confirmed"
    confirmed_team["original_team_id"] = team_id
    confirmed_team["locked_at"] = datetime.utcnow().isoformat()

    if not locked_teams.find_one({"original_team_id": team_id}):
        locked_teams.insert_one(confirmed_team)

    teams.delete_one({"_id": team_doc["_id"]})
    return team_id


@hackathon_bp.route("/create", methods=["POST", "OPTIONS"])
def create_hackathon():
    if request.method == "OPTIONS":
        return {}, 200

    user = get_user()
    if not user or user["role"] != "organizer":
        return {"error": "Forbidden"}, 403

    data = request.json or {}
    domain = (data.get("domain") or data.get("theme") or "general").strip().lower()

    hackathon = {
        "organizer_id": user["id"],
        "name": data["name"],
        "theme": domain,
        "domain": domain,
        "team_size": int(data["team_size"]),
        "max_students": int(data["max_students"]),
        "description": data.get("description", ""),
        "registration_start": data.get("registration_start", ""),
        "registration_end": data.get("registration_end", ""),
        "hackathon_day": data.get("hackathon_day", ""),
        "start_date": data.get("start_date") or data.get("hackathon_day", ""),
        "end_date": data.get("end_date") or data.get("hackathon_day", ""),
        "status": "pending",
        "created_at": datetime.utcnow().isoformat(),
    }

    hackathons.insert_one(hackathon)
    return {"message": "Hackathon created (pending admin approval)"}


@hackathon_bp.route("/update/<hackathon_id>", methods=["PUT", "OPTIONS"])
def update_hackathon(hackathon_id):
    if request.method == "OPTIONS":
        return {}, 200

    user = get_user()
    if not user or user["role"] != "organizer":
        return {"error": "Forbidden"}, 403

    object_id = parse_object_id(hackathon_id)
    if not object_id:
        return {"error": "Invalid hackathon id"}, 400

    existing = hackathons.find_one({"_id": object_id, "organizer_id": user["id"]})
    if not existing:
        return {"error": "Hackathon not found"}, 404

    data = request.json or {}
    domain = (data.get("domain") or data.get("theme") or existing.get("domain", "general")).strip().lower()

    update_data = {
        "name": data.get("name", existing.get("name")),
        "description": data.get("description", existing.get("description", "")),
        "team_size": int(data.get("team_size", existing.get("team_size", 1))),
        "max_students": int(data.get("max_students", existing.get("max_students", 1))),
        "theme": domain,
        "domain": domain,
        "registration_start": data.get("registration_start", existing.get("registration_start", "")),
        "registration_end": data.get("registration_end", existing.get("registration_end", "")),
        "hackathon_day": data.get("hackathon_day", existing.get("hackathon_day", "")),
        "start_date": data.get("start_date", existing.get("start_date", existing.get("hackathon_day", ""))),
        "end_date": data.get("end_date", existing.get("end_date", existing.get("hackathon_day", ""))),
    }

    hackathons.update_one({"_id": object_id}, {"$set": update_data})
    return {"message": "Hackathon updated"}


@hackathon_bp.route("/mine", methods=["GET"])
def my_hackathons():
    user = get_user()
    if not user or user["role"] != "organizer":
        return {"error": "Forbidden"}, 403

    results = [serialize_hackathon(h) for h in hackathons.find({"organizer_id": user["id"]})]
    return {"hackathons": results}


@hackathon_bp.route("/pending", methods=["GET"])
def pending_hackathons():
    user = get_user()
    if not user or user["role"] != "admin":
        return {"error": "Forbidden"}, 403

    data = [serialize_hackathon(h, include_organizer=True) for h in hackathons.find({"status": "pending"})]
    return {"hackathons": data}


@hackathon_bp.route("/active/admin", methods=["GET"])
def active_hackathons_admin():
    user = get_user()
    if not user or user["role"] != "admin":
        return {"error": "Forbidden"}, 403

    data = [serialize_hackathon(h, include_organizer=True) for h in hackathons.find({"status": "approved"})]
    return {"hackathons": data}


@hackathon_bp.route("/approve/<hackathon_id>", methods=["POST", "OPTIONS"])
def approve_hackathon(hackathon_id):
    if request.method == "OPTIONS":
        return {}, 200

    user = get_user()
    if not user or user["role"] != "admin":
        return {"error": "Forbidden"}, 403

    object_id = parse_object_id(hackathon_id)
    if not object_id:
        return {"error": "Invalid hackathon id"}, 400

    hackathons.update_one({"_id": object_id}, {"$set": {"status": "approved"}})
    return {"message": "Hackathon approved"}


@hackathon_bp.route("/active", methods=["GET"])
def active_hackathons():
    results = [serialize_hackathon(h) for h in hackathons.find({"status": "approved"})]
    return {"hackathons": results}


@hackathon_bp.route("/register/<hackathon_id>", methods=["POST"])
def register_hackathon(hackathon_id):
    user = get_user()
    if not user or user["role"] != "student":
        return {"error": "Only students can register"}, 403

    hackathon = hackathons.find_one({"_id": parse_object_id(hackathon_id), "status": "approved"})
    if not hackathon:
        return {"error": "Hackathon not found"}, 404

    if registrations.find_one({"hackathon_id": hackathon_id, "student_id": user["id"]}):
        return {"error": "You have already registered for this hackathon"}, 409

    current_count = registrations.count_documents({"hackathon_id": hackathon_id})
    if current_count >= int(hackathon.get("max_students", 0)):
        return {"error": "Hackathon registration is full"}, 400

    skills = normalize_skills((request.json or {}).get("skills", []))
    registrations.insert_one(
        {"hackathon_id": hackathon_id, "student_id": user["id"], "skills": skills}
    )

    return {"message": "Registered successfully"}


@hackathon_bp.route("/registrations/<hackathon_id>", methods=["GET"])
def hackathon_registrations(hackathon_id):
    user = get_user()
    if not user or user["role"] != "organizer":
        return {"error": "Forbidden"}, 403

    hackathon = hackathons.find_one({"_id": parse_object_id(hackathon_id)})
    if not hackathon or hackathon.get("organizer_id") != user["id"]:
        return {"error": "Forbidden"}, 403

    results = []
    for registration in registrations.find({"hackathon_id": hackathon_id}):
        student = users.find_one({"_id": parse_object_id(registration["student_id"])})
        results.append(
            {
                "student_id": registration["student_id"],
                "name": student["name"] if student else "Unknown",
                "skills": registration.get("skills", []),
                "year": student.get("year", "") if student else "",
                "department": student.get("department", "") if student else "",
            }
        )

    return {"students": results}


@hackathon_bp.route("/generate-teams/<hackathon_id>", methods=["POST"])
def generate_teams(hackathon_id):
    user = get_user()
    if not user or user["role"] != "organizer":
        return {"error": "Forbidden"}, 403

    hackathon = hackathons.find_one({"_id": parse_object_id(hackathon_id)})
    if not hackathon or hackathon.get("organizer_id") != user["id"]:
        return {"error": "Forbidden"}, 403

    team_size = max(1, int(hackathon.get("team_size", 1)))
    domain = (hackathon.get("domain") or hackathon.get("theme") or "general").strip().lower()
    locked_member_ids = set()
    unlocked_team_ids = []
    for locked_team in locked_teams.find({"hackathon_id": hackathon_id}):
        locked_member_ids.update(locked_team.get("members", []))

    # Sweep any already-accepted teams into the locked collection before regenerating.
    for existing_team in teams.find({"hackathon_id": hackathon_id}):
        members = existing_team.get("members", [])
        accepted_members = existing_team.get("accepted", [])
        if members and len(accepted_members) >= len(members):
            lock_team_document(existing_team)
            locked_member_ids.update(members)
            continue
        unlocked_team_ids.append(existing_team["_id"])

    registrations_query = {
        "hackathon_id": hackathon_id,
        "student_id": {"$nin": list(locked_member_ids)},
    }

    registration_docs = list(registrations.find(registrations_query))
    unique_registrations = {}
    for registration in registration_docs:
        student_id = registration.get("student_id")
        if student_id and student_id not in unique_registrations:
            unique_registrations[student_id] = registration

    students = []
    for registration in unique_registrations.values():
        students.append(
            {
                "_id": registration["student_id"],
                "skills": normalize_skills(registration.get("skills", [])),
            }
        )

    generated = build_teams(students, domain, team_size)
    if unlocked_team_ids:
        teams.delete_many({"_id": {"$in": unlocked_team_ids}})

    created_count = 0
    skipped_count = 0
    for generated_team in generated:
        bounded_team = generated_team[:team_size]
        if len(bounded_team) < team_size:
            skipped_count += len(bounded_team)
            continue

        member_ids = [member["_id"] for member in bounded_team]
        if not member_ids:
            continue

        score = compatibility_score(bounded_team, DOMAIN_ROLES.get(domain, DOMAIN_ROLES["general"]))
        teams.insert_one(
            {
                "hackathon_id": hackathon_id,
                "members": member_ids,
                "compatibility": score,
                "status": "pending",
                "accepted": [],
                "team_size": team_size,
            }
        )
        created_count += 1

    return {"teams_created": created_count, "unassigned_students": skipped_count}


@hackathon_bp.route("/teams/<hackathon_id>", methods=["GET"])
def get_teams(hackathon_id):
    result = []
    for team_doc in teams.find({"hackathon_id": hackathon_id}):
        member_ids = team_doc.get("members", [])
        team_doc["_id"] = str(team_doc["_id"])
        team_doc["member_details"] = build_member_details(
            member_ids, get_registration_map(hackathon_id, member_ids)
        )
        team_doc["member_names"] = [member["name"] for member in team_doc["member_details"]]
        result.append(team_doc)

    return {"teams": result}


@hackathon_bp.route("/my-team", methods=["GET"])
@token_required
def my_team(user):
    user_id = user["id"]
    pending_teams = [serialize_team(team_doc) for team_doc in teams.find({"members": user_id})]
    confirmed_teams = [serialize_team(team_doc) for team_doc in locked_teams.find({"members": user_id})]
    all_teams = pending_teams + confirmed_teams

    all_teams.sort(key=lambda team: (team.get("status") != "pending", team.get("hackathon_name", "")))

    return {"team": all_teams[0] if all_teams else None, "teams": all_teams}


@hackathon_bp.route("/team/accept/<team_id>", methods=["POST"])
@token_required
def accept_team(user, team_id):
    user_id = str(user["id"])
    object_id = parse_object_id(team_id)
    if not object_id:
        return {"error": "Invalid team id"}, 400

    team_doc = teams.find_one({"_id": object_id})
    if not team_doc:
        locked = locked_teams.find_one({"original_team_id": team_id})
        if locked:
            return {"message": "Team already confirmed", "status": "confirmed"}
        return {"error": "Team not found"}, 404

    if user_id not in team_doc.get("members", []):
        return {"error": "You are not part of this team"}, 403

    teams.update_one({"_id": object_id}, {"$addToSet": {"accepted": user_id}})
    updated_team = teams.find_one({"_id": object_id})

    accepted_members = updated_team.get("accepted", [])
    all_members = updated_team.get("members", [])

    if len(accepted_members) >= len(all_members):
        lock_team_document(updated_team)
        return {"message": "Team confirmed", "status": "confirmed"}

    return {"message": "Team accepted", "status": "pending"}


@hackathon_bp.route("/team/reject/<team_id>", methods=["POST"])
@token_required
def reject_team(user, team_id):
    user_id = str(user["id"])
    object_id = parse_object_id(team_id)
    if not object_id:
        return {"error": "Invalid team id"}, 400

    team_doc = teams.find_one({"_id": object_id})
    if not team_doc:
        return {"error": "Team not found"}, 404

    if user_id not in team_doc.get("members", []):
        return {"error": "You are not part of this team"}, 403

    teams.update_one(
        {"_id": object_id},
        {"$pull": {"members": user_id, "accepted": user_id}, "$set": {"status": "pending"}},
    )

    updated_team = teams.find_one({"_id": object_id})
    if not updated_team or not updated_team.get("members"):
        teams.delete_one({"_id": object_id})

    return {"message": "Rejected"}


@hackathon_bp.route("/my-registrations", methods=["GET"])
@token_required
def my_registrations(user):
    regs = list(registrations.find({"student_id": user["id"]}))
    return {"hackathons": [registration["hackathon_id"] for registration in regs]}
