import sys
from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from app.core.config import settings

# Attempt PostgreSQL, fallback to SQLite
engine = None
SessionLocal = None

try:
    if "postgresql" in settings.DATABASE_URL:
        # Try creating engine and connecting
        engine = create_engine(
            settings.DATABASE_URL,
            pool_pre_ping=True
        )
        # Test connection
        with engine.connect() as conn:
            pass
        print("Connected to PostgreSQL successfully.")
except Exception as e:
    print(f"PostgreSQL connection failed ({e}). Falling back to SQLite...")
    engine = None

if engine is None:
    # Use SQLite fallback
    engine = create_engine(
        settings.SQLITE_URL,
        connect_args={"check_same_thread": False}
    )
    print("Initialized local SQLite database.")

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
