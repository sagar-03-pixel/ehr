import os
from flask import Flask, redirect, send_from_directory, url_for
from flask_login import current_user
from flask_cors import CORS
import click
from config import config
from extensions import db, login_manager, csrf


def create_app(config_name=None):
    if config_name is None:
        config_name = os.environ.get('FLASK_CONFIG', 'development')

    app = Flask(__name__)
    app.config.from_object(config[config_name])
    CORS(
        app,
        supports_credentials=True,
        origins=app.config.get('CORS_ORIGINS', '*'),
    )

    # Initialize Extensions
    db.init_app(app)
    login_manager.init_app(app)
    csrf.init_app(app)

    # Ensure Uploads & Database folders exist
    os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)
    os.makedirs(os.path.join(app.root_path, 'database'), exist_ok=True)
    os.makedirs(os.path.join(app.root_path, 'trained_models'), exist_ok=True)
    os.makedirs(os.path.join(app.root_path, 'datasets'), exist_ok=True)

    # Register Blueprints
    from routes.auth import auth_bp
    from routes.admin import admin_bp
    from routes.doctor import doctor_bp
    from routes.patient import patient_bp
    from routes.medical_record import record_bp
    from routes.ai import ai_bp
    from routes.analytics import analytics_bp
    from routes.api import api_bp

    app.register_blueprint(api_bp)
    app.register_blueprint(auth_bp)
    app.register_blueprint(admin_bp)
    app.register_blueprint(doctor_bp)
    app.register_blueprint(patient_bp)
    app.register_blueprint(record_bp)
    app.register_blueprint(ai_bp)
    app.register_blueprint(analytics_bp)

    dist_dir = os.path.join(app.root_path, 'dist')

    def _has_spa_build():
        return os.path.isfile(os.path.join(dist_dir, 'index.html'))

    from flask import request

    spa_paths = {
        '/', '/login', '/register', '/dashboard', '/patients',
        '/records', '/ai-prediction', '/analytics', '/settings', '/admin'
    }

    @app.before_request
    def serve_spa_in_production():
        if (
            request.method == 'GET'
            and not app.config.get('TESTING')
            and _has_spa_build()
            and not request.path.startswith('/api/')
            and not request.path.startswith('/static/')
            and not request.path.startswith('/assets/')
        ):
            if request.path in spa_paths or request.path.startswith('/patients/'):
                return send_from_directory(dist_dir, 'index.html')

    @app.route('/')
    def index():
        if _has_spa_build():
            return send_from_directory(dist_dir, 'index.html')
        if current_user.is_authenticated:
            if current_user.is_admin:
                return redirect(url_for('admin.dashboard'))
            return redirect(url_for('doctor.dashboard'))
        return redirect(url_for('auth.login'))

    @app.route('/assets/<path:filename>')
    def spa_assets(filename):
        assets_dir = os.path.join(dist_dir, 'assets')
        if os.path.isdir(assets_dir):
            return send_from_directory(assets_dir, filename)
        return ('Not Found', 404)

    # Auto-initialize tables and seed default data on first boot (non-testing)
    if not app.config.get('TESTING'):
        with app.app_context():
            db.create_all()
            from models import User
            if User.query.count() == 0:
                from services.seed_service import seed_database
                seed_database()

    # CLI Commands
    @app.cli.command("seed-db")
    def seed_db_command():
        """Seeds the database with initial users, patients, and sample data."""
        with app.app_context():
            from services.seed_service import seed_database
            seed_database()
            click.echo("Database seeding complete!")

    @app.cli.command("init-db")
    def init_db_command():
        """Creates database tables."""
        with app.app_context():
            db.create_all()
            click.echo("Database tables created.")

    return app


if __name__ == '__main__':
    app = create_app()
    port = int(os.environ.get('PORT', 5000))
    debug = os.environ.get('FLASK_DEBUG', 'true').lower() == 'true'
    app.run(host='0.0.0.0', port=port, debug=debug)
