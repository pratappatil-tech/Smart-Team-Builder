from pymongo import MongoClient

client = MongoClient("mongodb://localhost:27017/")
db = client["smart_team_builder"]

users = db["users"]
hackathons = db["hackathons"]
registrations = db["registrations"]
teams = db["teams"]
locked_teams = db["locked_teams"]
