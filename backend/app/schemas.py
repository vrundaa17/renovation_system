from typing import List, Optional
from pydantic import BaseModel


class Region(BaseModel):
    label: str
    points: List[float]  
    material_id: Optional[str] = None
    rate_snapshot: Optional[dict] = None


class RegionsIn(BaseModel):
    regions: List[Region]
    
class ScaleIn(BaseModel):
    x1: float
    y1: float
    x2: float
    y2: float
    known_width_ft: float
    reference : str = "Door"
    is_default:bool = False
    
    
    
class RatesIn(BaseModel):
    rate: float
    labour_rate: float