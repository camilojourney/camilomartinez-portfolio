"""
System operation routers for health checks, monitoring, and debugging.
"""

from datetime import datetime

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.config.database import get_db_session
from app.config.settings import settings
from app.utils.auth import verify_admin_request

router = APIRouter()


@router.get("/health")
async def health_check():
    """Simple health check endpoint."""
    return {
        "status": "healthy",
        "timestamp": datetime.utcnow().isoformat(),
        "version": settings.VERSION,
        "service": "camilo-ai-analytics-backend"
    }


@router.get("/health/detailed", dependencies=[Depends(verify_admin_request)])
async def detailed_health_check(db: AsyncSession = Depends(get_db_session)):
    """Detailed health check with database connectivity."""

    health_data = {
        "status": "healthy",
        "timestamp": datetime.utcnow().isoformat(),
        "version": settings.VERSION,
        "service": "camilo-ai-analytics-backend",
        "checks": {}
    }

    # Database connectivity check
    try:
        # Simple query to test database
        await db.execute("SELECT 1")
        health_data["checks"]["database"] = {
            "status": "healthy",
            "message": "Database connection successful"
        }
    except Exception as e:
        health_data["status"] = "unhealthy"
        health_data["checks"]["database"] = {
            "status": "unhealthy",
            "message": f"Database connection failed: {str(e)}"
        }

    # Redis connectivity check (if configured)
    try:
        from app.config.redis import get_redis
        redis_client = await get_redis()
        await redis_client.ping()
        health_data["checks"]["redis"] = {
            "status": "healthy",
            "message": "Redis connection successful"
        }
    except Exception as e:
        health_data["checks"]["redis"] = {
            "status": "degraded",
            "message": f"Redis connection failed: {str(e)} (non-critical)"
        }

    return health_data


@router.get("/status")
async def system_status():
    """System status information."""
    return {
        "service": "camilo-ai-analytics-backend",
        "version": settings.VERSION,
        "environment": "development" if settings.DEBUG else "production",
        "timestamp": datetime.utcnow().isoformat(),
        "uptime": "N/A",  # TODO: Track actual uptime
        "features": {
            "rate_limiting": True,
            "ai_services": False,  # Will be True when implemented
            "strava_integration": False,  # Will be True when implemented
            "whoop_integration": False,  # Will be True when implemented
            "authentication": False  # Will be True when implemented
        }
    }
