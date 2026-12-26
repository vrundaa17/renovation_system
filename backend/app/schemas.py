from typing import List, Optional
from pydantic import BaseModel


class Region(BaseModel):
    label: str
    points: List[float]  
    material_id: Optional[str] = None
    rate_snapshot: Optional[dict] = None


class RegionsIn(BaseModel):
    regions: List[Region]