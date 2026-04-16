import bcrypt
import jwt
from bson.objectid import ObjectId
from flask import Blueprint, request

from config import Config
from models.db import users
from routes.protected import token_required

auth_bp = Blueprint("auth", __name__)


@auth_bp.route("/register", methods=["POST"])
def register():
    data = request.json or {}

    role = data.get("role")
    if role not in {"student", "organizer"}:
        if role == "admin":
            return {"error": "Admin registration is disabled"}, 403
        return {"error": "Invalid role"}, 400

    if users.find_one({"email": data["email"]}):
        return {"error": "Email already registered"}, 409

    users.insert_one(
        {
            "name": data["name"],
            "email": data["email"],
            "password": bcrypt.hashpw(data["password"].encode(), bcrypt.gensalt()),
            "role": role,
            "year": data.get("year", "") if role == "student" else "",
            "department": data.get("department", "") if role == "student" else "",
        }
    )

    return {"message": "Registered"}


@auth_bp.route("/login", methods=["POST"])
def login():
    data = request.json or {}
    user = users.find_one({"email": data["email"]})

    if not user:
        return {"error": "User not found"}, 401

    if not bcrypt.checkpw(data["password"].encode(), user["password"]):
        return {"error": "Incorrect password"}, 401

    token = jwt.encode(
        {"id": str(user["_id"]), "role": user["role"]},
        Config.JWT_SECRET,
        algorithm="HS256",
    )

    return {"token": token, "role": user["role"], "user_id": str(user["_id"])}


@auth_bp.route("/profile", methods=["GET"])
@token_required
def get_profile(user):
    user_doc = users.find_one({"_id": ObjectId(user["id"])})
    if not user_doc:
        return {"error": "User not found"}, 404

    return {
        "profile": {
            "name": user_doc.get("name", ""),
            "email": user_doc.get("email", ""),
            "role": user_doc.get("role", ""),
            "year": user_doc.get("year", ""),
            "department": user_doc.get("department", ""),
        }
    }


@auth_bp.route("/profile", methods=["PUT"])
@token_required
def update_profile(user):
    data = request.json or {}
    updates = {
        "name": data.get("name", ""),
        "year": data.get("year", ""),
        "department": data.get("department", ""),
    }
    users.update_one({"_id": ObjectId(user["id"])}, {"$set": updates})
    return {"message": "Profile updated"}
