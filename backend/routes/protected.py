from functools import wraps
from flask import request
import jwt
from config import Config


def token_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        auth = request.headers.get("Authorization")

        if not auth:
            return {"error": "Token missing"}, 401

        try:
            token = auth.split(" ")[1]
            data = jwt.decode(token, Config.JWT_SECRET, algorithms=["HS256"])

            # IMPORTANT — return payload exactly
            user = {
                "id": data["id"],
                "role": data["role"]
            }

        except Exception as e:
            print("TOKEN ERROR:", e)
            return {"error": "Invalid token"}, 401

        return f(user, *args, **kwargs)

    return decorated
