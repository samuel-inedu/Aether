from fastapi import APIRouter

from app.api.v1 import assets, jobs
from app.modules.auth.routes import router as auth
from app.modules.brands.routes import router as brands
from app.modules.exports.routes import router as exports
from app.modules.projects.routes import router as projects
from app.modules.workspaces.routes import router as workspaces

router = APIRouter(prefix="/api/v1")
for r in (auth, workspaces, brands, projects, exports, jobs.router, assets.router):
    router.include_router(r)
