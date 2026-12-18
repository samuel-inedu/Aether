"""Import every ORM model so Base.metadata is complete (Alembic, tests). Each team adds its
module's models here when it adds tables; Team D reviews (handover §14.3)."""

from app.core import models as _core  # noqa: F401
from app.core.db import Base
from app.modules.auth import models as _auth  # noqa: F401
from app.modules.brands import models as _brands  # noqa: F401
from app.modules.exports import models as _exports  # noqa: F401
from app.modules.projects import models as _projects  # noqa: F401
from app.modules.workspaces import models as _workspaces  # noqa: F401

metadata = Base.metadata
