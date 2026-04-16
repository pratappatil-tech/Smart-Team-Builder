import bcrypt
from pymongo import MongoClient

client = MongoClient("mongodb://localhost:27017/")
db = client["smart_team_builder"]

db.users.insert_one({
    "name": "Admin",
    "email": "admin@test.com",
    "password": bcrypt.hashpw("admin123".encode(), bcrypt.gensalt()),
    "role": "admin"
})

print("Admin created")
