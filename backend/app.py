from flask import Flask
from flask_cors import CORS


from routes.auth_routes import auth_bp
from routes.hackathon_routes import hackathon_bp

app = Flask(__name__)

CORS(app, resources={r"/api/*": {"origins": "*"}})

app.register_blueprint(auth_bp, url_prefix="/api/auth")
app.register_blueprint(hackathon_bp, url_prefix="/api/hackathons")


if __name__ == "__main__":
    app.run(debug=True)
