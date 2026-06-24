from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

import os
import uuid
import logging
import bcrypt
import jwt
import aiofiles
from datetime import datetime, timezone, timedelta
from typing import Annotated, List, Optional, Any

from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request, Response, UploadFile, File
from fastapi.staticfiles import StaticFiles
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, BeforeValidator, ConfigDict, Field, EmailStr, field_validator
from bson import ObjectId

# ---------------------- DB ----------------------
mongo_url = os.environ["MONGO_URL"]
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ["DB_NAME"]]

JWT_SECRET = os.environ["JWT_SECRET"]
JWT_ALG = "HS256"

UPLOAD_DIR = ROOT_DIR / "uploads"
UPLOAD_DIR.mkdir(exist_ok=True)

# ---------------------- Helpers ----------------------
def hash_password(p: str) -> str:
    return bcrypt.hashpw(p.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")

def verify_password(plain: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))
    except Exception:
        return False

def create_access_token(user_id: str, email: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "type": "access",
        "exp": datetime.now(timezone.utc) + timedelta(days=7),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALG)

PyObjectId = Annotated[str, BeforeValidator(lambda v: str(v) if isinstance(v, ObjectId) else v)]

# ---------------------- Models ----------------------
class LoginInput(BaseModel):
    email: EmailStr
    password: str

class UserOut(BaseModel):
    id: str
    email: str
    role: str

class GalleryItem(BaseModel):
    url: str
    caption: str = ""


def _norm_gallery(items):
    out = []
    for it in (items or []):
        if isinstance(it, str):
            out.append({"url": it, "caption": ""})
        elif isinstance(it, dict):
            out.append({"url": it.get("url", ""), "caption": it.get("caption", "")})
    return out

class ProjectBase(BaseModel):
    title: str
    category: str
    location: Optional[str] = ""
    area: Optional[str] = ""
    year: Optional[str] = ""
    status: Optional[str] = ""
    concept: Optional[str] = ""
    hero_image: Optional[str] = ""
    thumbnail: Optional[str] = ""
    gallery: List[GalleryItem] = Field(default_factory=list)
    video_url: Optional[str] = ""
    pdf_url: Optional[str] = ""
    span: Optional[str] = "small"  # "large" | "small" controls grid emphasis
    order: int = 0

    @field_validator("gallery", mode="before")
    @classmethod
    def _coerce_gallery(cls, v):
        return _norm_gallery(v)

class ProjectOut(ProjectBase):
    id: str
    created_at: str

class ContactModel(BaseModel):
    architect_name: str = "Alessandro Moretti"
    title: str = "Architect & Spatial Designer"
    intro: str = (
        "Crafting spaces of quiet precision — where light, material, and form converge into "
        "architecture that endures beyond style."
    )
    email: str = "studio@moretti.archi"
    phone: str = "+39 02 4815 0322"
    photo_url: str = ""
    instagram: str = "https://instagram.com/"
    linkedin: str = "https://linkedin.com/"
    behance: str = "https://behance.net/"
    skills: List[str] = Field(default_factory=lambda: [
        "AutoCAD", "Revit", "Rhinoceros 3D", "Grasshopper",
        "SketchUp", "V-Ray", "Lumion", "Enscape",
        "Adobe Suite", "Figma", "BIM Coordination", "Sustainable Design"
    ])

class PortfolioFileModel(BaseModel):
    url: str = ""
    name: str = ""

# ---------------------- App ----------------------
app = FastAPI(title="Architectural Portfolio CMS")
api = APIRouter(prefix="/api")

# ---------------------- Auth ----------------------
async def get_current_admin(request: Request) -> dict:
    token = None
    auth = request.headers.get("Authorization", "")
    if auth.startswith("Bearer "):
        token = auth[7:]
    if not token:
        token = request.cookies.get("access_token")
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALG])
        if payload.get("type") != "access":
            raise HTTPException(status_code=401, detail="Invalid token type")
        user = await db.users.find_one({"_id": ObjectId(payload["sub"])})
        if not user or user.get("role") != "admin":
            raise HTTPException(status_code=401, detail="Admin only")
        return {"id": str(user["_id"]), "email": user["email"], "role": user["role"]}
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

@api.post("/auth/login")
async def login(body: LoginInput, response: Response):
    user = await db.users.find_one({"email": body.email.lower()})
    if not user or not verify_password(body.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    token = create_access_token(str(user["_id"]), user["email"])
    response.set_cookie(
        key="access_token", value=token, httponly=True, secure=False,
        samesite="lax", max_age=604800, path="/",
    )
    return {
        "token": token,
        "user": {"id": str(user["_id"]), "email": user["email"], "role": user["role"]},
    }

@api.post("/auth/logout")
async def logout(response: Response):
    response.delete_cookie("access_token", path="/")
    return {"ok": True}

@api.get("/auth/me")
async def me(admin=Depends(get_current_admin)):
    return admin

# ---------------------- Projects ----------------------
def _serialize_project(p: dict) -> dict:
    return {
        "id": str(p["_id"]),
        "title": p.get("title", ""),
        "category": p.get("category", ""),
        "location": p.get("location", ""),
        "area": p.get("area", ""),
        "year": p.get("year", ""),
        "status": p.get("status", ""),
        "concept": p.get("concept", ""),
        "hero_image": p.get("hero_image", ""),
        "thumbnail": p.get("thumbnail", ""),
        "gallery": _norm_gallery(p.get("gallery", [])),
        "video_url": p.get("video_url", ""),
        "pdf_url": p.get("pdf_url", ""),
        "span": p.get("span", "small"),
        "order": p.get("order", 0),
        "created_at": p.get("created_at", ""),
    }

@api.get("/projects")
async def list_projects():
    docs = await db.projects.find({}).sort([("order", 1), ("created_at", -1)]).to_list(500)
    return [_serialize_project(d) for d in docs]

@api.get("/projects/{project_id}")
async def get_project(project_id: str):
    try:
        oid = ObjectId(project_id)
    except Exception:
        raise HTTPException(status_code=404, detail="Project not found")
    doc = await db.projects.find_one({"_id": oid})
    if not doc:
        raise HTTPException(status_code=404, detail="Project not found")
    return _serialize_project(doc)

@api.post("/projects")
async def create_project(body: ProjectBase, admin=Depends(get_current_admin)):
    doc = body.model_dump()
    doc["created_at"] = datetime.now(timezone.utc).isoformat()
    res = await db.projects.insert_one(doc)
    doc["_id"] = res.inserted_id
    return _serialize_project(doc)

@api.put("/projects/{project_id}")
async def update_project(project_id: str, body: ProjectBase, admin=Depends(get_current_admin)):
    try:
        oid = ObjectId(project_id)
    except Exception:
        raise HTTPException(status_code=404, detail="Project not found")
    update = body.model_dump()
    result = await db.projects.update_one({"_id": oid}, {"$set": update})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Project not found")
    doc = await db.projects.find_one({"_id": oid})
    return _serialize_project(doc)

@api.delete("/projects/{project_id}")
async def delete_project(project_id: str, admin=Depends(get_current_admin)):
    try:
        oid = ObjectId(project_id)
    except Exception:
        raise HTTPException(status_code=404, detail="Project not found")
    result = await db.projects.delete_one({"_id": oid})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Project not found")
    return {"ok": True}

# ---------------------- Contact ----------------------
@api.get("/contact")
async def get_contact():
    defaults = ContactModel().model_dump()
    doc = await db.singletons.find_one({"_id": "contact"})
    if not doc:
        await db.singletons.insert_one({"_id": "contact", **defaults})
        return defaults
    doc.pop("_id", None)
    return {**defaults, **doc}

@api.put("/contact")
async def update_contact(body: ContactModel, admin=Depends(get_current_admin)):
    payload = body.model_dump()
    await db.singletons.update_one({"_id": "contact"}, {"$set": payload}, upsert=True)
    return payload

# ---------------------- Portfolio File ----------------------
@api.get("/portfolio-file")
async def get_portfolio_file():
    doc = await db.singletons.find_one({"_id": "portfolio_file"})
    if not doc:
        return {"url": "", "name": ""}
    return {"url": doc.get("url", ""), "name": doc.get("name", "")}

@api.put("/portfolio-file")
async def update_portfolio_file(body: PortfolioFileModel, admin=Depends(get_current_admin)):
    payload = body.model_dump()
    await db.singletons.update_one({"_id": "portfolio_file"}, {"$set": payload}, upsert=True)
    return payload

# ---------------------- Upload ----------------------
ALLOWED_EXT = {
    "image": {".jpg", ".jpeg", ".png", ".webp", ".gif", ".heic", ".avif"},
    "video": {".mp4", ".mov", ".webm", ".m4v"},
    "pdf": {".pdf"},
}

def _classify(ext: str) -> Optional[str]:
    ext = ext.lower()
    for k, v in ALLOWED_EXT.items():
        if ext in v:
            return k
    return None

@api.post("/upload")
async def upload_file(file: UploadFile = File(...), admin=Depends(get_current_admin)):
    name = file.filename or "file"
    ext = os.path.splitext(name)[1].lower()
    kind = _classify(ext)
    if kind is None:
        raise HTTPException(status_code=400, detail="Unsupported file type")
    new_name = f"{uuid.uuid4().hex}{ext}"
    dest = UPLOAD_DIR / new_name
    async with aiofiles.open(dest, "wb") as f:
        while chunk := await file.read(1024 * 1024):
            await f.write(chunk)
    return {"url": f"/api/uploads/{new_name}", "name": name, "kind": kind}

# ---------------------- Mount ----------------------
app.include_router(api)
# Mount under /api so the platform ingress (which only routes /api/* to the
# backend) reaches static uploads on production. Legacy /uploads/* is kept as
# a fallback for previously-deployed paths in dev environments.
app.mount("/api/uploads", StaticFiles(directory=str(UPLOAD_DIR)), name="uploads")
app.mount("/uploads", StaticFiles(directory=str(UPLOAD_DIR)), name="uploads_legacy")

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get("CORS_ORIGINS", "*").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("portfolio")

# ---------------------- Startup: seed ----------------------
SAMPLE_PROJECTS = [
    {
        "title": "Casa Della Luce",
        "category": "Residential",
        "location": "Lake Como, Italy",
        "area": "640 m²",
        "year": "2024",
        "status": "Completed",
        "concept": (
            "A meditation on light and material. The house unfolds along the lake’s edge as a "
            "sequence of stone volumes carved by shafts of northern light. Travertine walls, "
            "ribbed oak ceilings, and pools of still water dissolve the boundary between "
            "interior and landscape."
        ),
        "hero_image": "https://images.unsplash.com/photo-1614595737476-42487331b8a1?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjAzNDR8MHwxfHNlYXJjaHwxfHxtb2Rlcm4lMjBtaW5pbWFsaXN0JTIwYXJjaGl0ZWN0dXJlJTIwZXh0ZXJpb3J8ZW58MHx8fHwxNzgyMzEwMjA3fDA&ixlib=rb-4.1.0&q=85",
        "thumbnail": "https://images.unsplash.com/photo-1523217582562-09d0def993a6?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjAzNDR8MHwxfHNlYXJjaHwyfHxtb2Rlcm4lMjBtaW5pbWFsaXN0JTIwYXJjaGl0ZWN0dXJlJTIwZXh0ZXJpb3J8ZW58MHx8fHwxNzgyMzEwMjA3fDA&ixlib=rb-4.1.0&q=85",
        "gallery": [
            "https://images.unsplash.com/photo-1682184805271-11671b7ecf4c?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA1Mjh8MHwxfHNlYXJjaHwzfHxpbnRlcmlvciUyMGFyY2hpdGVjdHVyZSUyMGx1eHVyeSUyMG1pbmltYWx8ZW58MHx8fHwxNzgyMzEwMjA3fDA&ixlib=rb-4.1.0&q=85",
            "https://images.pexels.com/photos/12441654/pexels-photo-12441654.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
            "https://images.unsplash.com/photo-1453586857165-eb78d44460ca?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjAzNDR8MHwxfHNlYXJjaHwzfHxtb2Rlcm4lMjBtaW5pbWFsaXN0JTIwYXJjaGl0ZWN0dXJlJTIwZXh0ZXJpb3J8ZW58MHx8fHwxNzgyMzEwMjA3fDA&ixlib=rb-4.1.0&q=85",
        ],
        "video_url": "",
        "pdf_url": "",
        "span": "large",
        "order": 1,
    },
    {
        "title": "Pavilion 04",
        "category": "Cultural",
        "location": "Kyoto, Japan",
        "area": "180 m²",
        "year": "2023",
        "status": "Completed",
        "concept": (
            "Suspended within a moss garden, this contemplation pavilion is a tectonic study in "
            "shadow. Charred cedar columns frame an unbroken horizon — a single room dedicated "
            "to the act of looking slowly."
        ),
        "hero_image": "https://images.unsplash.com/photo-1523217582562-09d0def993a6?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjAzNDR8MHwxfHNlYXJjaHwyfHxtb2Rlcm4lMjBtaW5pbWFsaXN0JTIwYXJjaGl0ZWN0dXJlJTIwZXh0ZXJpb3J8ZW58MHx8fHwxNzgyMzEwMjA3fDA&ixlib=rb-4.1.0&q=85",
        "thumbnail": "https://images.unsplash.com/photo-1453586857165-eb78d44460ca?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjAzNDR8MHwxfHNlYXJjaHwzfHxtb2Rlcm4lMjBtaW5pbWFsaXN0JTIwYXJjaGl0ZWN0dXJlJTIwZXh0ZXJpb3J8ZW58MHx8fHwxNzgyMzEwMjA3fDA&ixlib=rb-4.1.0&q=85",
        "gallery": [
            "https://images.unsplash.com/photo-1453586857165-eb78d44460ca?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjAzNDR8MHwxfHNlYXJjaHwzfHxtb2Rlcm4lMjBtaW5pbWFsaXN0JTIwYXJjaGl0ZWN0dXJlJTIwZXh0ZXJpb3J8ZW58MHx8fHwxNzgyMzEwMjA3fDA&ixlib=rb-4.1.0&q=85",
            "https://images.unsplash.com/photo-1579492450119-80542d516179?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA1ODR8MHwxfHNlYXJjaHwyfHxhcmNoaXRlY3R1cmFsJTIwYWJzdHJhY3QlMjBjb25jcmV0ZSUyMHRleHR1cmV8ZW58MHx8fHwxNzgyMzEwMjA3fDA&ixlib=rb-4.1.0&q=85",
        ],
        "video_url": "",
        "pdf_url": "",
        "span": "small",
        "order": 2,
    },
    {
        "title": "Maison Brut",
        "category": "Residential",
        "location": "Provence, France",
        "area": "420 m²",
        "year": "2023",
        "status": "Completed",
        "concept": (
            "A monolithic concrete villa carved into a hillside. The brief was to make the house "
            "disappear: a single horizontal incision opens to the valley, framing the Mediterranean "
            "sky as the only ornament."
        ),
        "hero_image": "https://images.unsplash.com/photo-1453586857165-eb78d44460ca?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjAzNDR8MHwxfHNlYXJjaHwzfHxtb2Rlcm4lMjBtaW5pbWFsaXN0JTIwYXJjaGl0ZWN0dXJlJTIwZXh0ZXJpb3J8ZW58MHx8fHwxNzgyMzEwMjA3fDA&ixlib=rb-4.1.0&q=85",
        "thumbnail": "https://images.unsplash.com/photo-1682184805271-11671b7ecf4c?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA1Mjh8MHwxfHNlYXJjaHwzfHxpbnRlcmlvciUyMGFyY2hpdGVjdHVyZSUyMGx1eHVyeSUyMG1pbmltYWx8ZW58MHx8fHwxNzgyMzEwMjA3fDA&ixlib=rb-4.1.0&q=85",
        "gallery": [
            "https://images.unsplash.com/photo-1682184805271-11671b7ecf4c?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA1Mjh8MHwxfHNlYXJjaHwzfHxpbnRlcmlvciUyMGFyY2hpdGVjdHVyZSUyMGx1eHVyeSUyMG1pbmltYWx8ZW58MHx8fHwxNzgyMzEwMjA3fDA&ixlib=rb-4.1.0&q=85",
            "https://images.pexels.com/photos/12441654/pexels-photo-12441654.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
        ],
        "video_url": "",
        "pdf_url": "",
        "span": "small",
        "order": 3,
    },
    {
        "title": "Stratum Tower",
        "category": "Commercial",
        "location": "Rotterdam, Netherlands",
        "area": "18,400 m²",
        "year": "2025",
        "status": "Under construction",
        "concept": (
            "A vertical reading of sedimentary geology — alternating bands of cast stone and "
            "ribbed glass create a tower that shifts perceptually with the weather and the hour."
        ),
        "hero_image": "https://images.unsplash.com/photo-1682184805271-11671b7ecf4c?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA1Mjh8MHwxfHNlYXJjaHwzfHxpbnRlcmlvciUyMGFyY2hpdGVjdHVyZSUyMGx1eHVyeSUyMG1pbmltYWx8ZW58MHx8fHwxNzgyMzEwMjA3fDA&ixlib=rb-4.1.0&q=85",
        "thumbnail": "https://images.unsplash.com/photo-1614595737476-42487331b8a1?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjAzNDR8MHwxfHNlYXJjaHwxfHxtb2Rlcm4lMjBtaW5pbWFsaXN0JTIwYXJjaGl0ZWN0dXJlJTIwZXh0ZXJpb3J8ZW58MHx8fHwxNzgyMzEwMjA3fDA&ixlib=rb-4.1.0&q=85",
        "gallery": [
            "https://images.unsplash.com/photo-1614595737476-42487331b8a1?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjAzNDR8MHwxfHNlYXJjaHwxfHxtb2Rlcm4lMjBtaW5pbWFsaXN0JTIwYXJjaGl0ZWN0dXJlJTIwZXh0ZXJpb3J8ZW58MHx8fHwxNzgyMzEwMjA3fDA&ixlib=rb-4.1.0&q=85",
            "https://images.unsplash.com/photo-1579492450119-80542d516179?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA1ODR8MHwxfHNlYXJjaHwyfHxhcmNoaXRlY3R1cmFsJTIwYWJzdHJhY3QlMjBjb25jcmV0ZSUyMHRleHR1cmV8ZW58MHx8fHwxNzgyMzEwMjA3fDA&ixlib=rb-4.1.0&q=85",
        ],
        "video_url": "",
        "pdf_url": "",
        "span": "large",
        "order": 4,
    },
    {
        "title": "The Quiet Library",
        "category": "Cultural",
        "location": "Porto, Portugal",
        "area": "2,200 m²",
        "year": "2022",
        "status": "Completed",
        "concept": (
            "A civic room of books wrapped in limestone. Daylight is delivered through narrow "
            "vertical slots that animate the reading hall like a stone instrument tuned to the sun."
        ),
        "hero_image": "https://images.unsplash.com/photo-1579492450119-80542d516179?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA1ODR8MHwxfHNlYXJjaHwyfHxhcmNoaXRlY3R1cmFsJTIwYWJzdHJhY3QlMjBjb25jcmV0ZSUyMHRleHR1cmV8ZW58MHx8fHwxNzgyMzEwMjA3fDA&ixlib=rb-4.1.0&q=85",
        "thumbnail": "https://images.pexels.com/photos/12441654/pexels-photo-12441654.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
        "gallery": [
            "https://images.pexels.com/photos/12441654/pexels-photo-12441654.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
            "https://images.unsplash.com/photo-1614595737476-42487331b8a1?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjAzNDR8MHwxfHNlYXJjaHwxfHxtb2Rlcm4lMjBtaW5pbWFsaXN0JTIwYXJjaGl0ZWN0dXJlJTIwZXh0ZXJpb3J8ZW58MHx8fHwxNzgyMzEwMjA3fDA&ixlib=rb-4.1.0&q=85",
        ],
        "video_url": "",
        "pdf_url": "",
        "span": "small",
        "order": 5,
    },
    {
        "title": "Atelier Norte",
        "category": "Workspace",
        "location": "Oslo, Norway",
        "area": "950 m²",
        "year": "2024",
        "status": "Completed",
        "concept": (
            "A timber workshop for a sculptor, set against a fjord. The roof folds like a sheet "
            "of paper, gathering the long northern light and bringing it deep into the studio floor."
        ),
        "hero_image": "https://images.unsplash.com/photo-1453586857165-eb78d44460ca?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjAzNDR8MHwxfHNlYXJjaHwzfHxtb2Rlcm4lMjBtaW5pbWFsaXN0JTIwYXJjaGl0ZWN0dXJlJTIwZXh0ZXJpb3J8ZW58MHx8fHwxNzgyMzEwMjA3fDA&ixlib=rb-4.1.0&q=85",
        "thumbnail": "https://images.unsplash.com/photo-1523217582562-09d0def993a6?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjAzNDR8MHwxfHNlYXJjaHwyfHxtb2Rlcm4lMjBtaW5pbWFsaXN0JTIwYXJjaGl0ZWN0dXJlJTIwZXh0ZXJpb3J8ZW58MHx8fHwxNzgyMzEwMjA3fDA&ixlib=rb-4.1.0&q=85",
        "gallery": [
            "https://images.unsplash.com/photo-1523217582562-09d0def993a6?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjAzNDR8MHwxfHNlYXJjaHwyfHxtb2Rlcm4lMjBtaW5pbWFsaXN0JTIwYXJjaGl0ZWN0dXJlJTIwZXh0ZXJpb3J8ZW58MHx8fHwxNzgyMzEwMjA3fDA&ixlib=rb-4.1.0&q=85",
            "https://images.unsplash.com/photo-1682184805271-11671b7ecf4c?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA1Mjh8MHwxfHNlYXJjaHwzfHxpbnRlcmlvciUyMGFyY2hpdGVjdHVyZSUyMGx1eHVyeSUyMG1pbmltYWx8ZW58MHx8fHwxNzgyMzEwMjA3fDA&ixlib=rb-4.1.0&q=85",
        ],
        "video_url": "",
        "pdf_url": "",
        "span": "small",
        "order": 6,
    },
]

@app.on_event("startup")
async def on_startup():
    await db.users.create_index("email", unique=True)
    # Seed admin
    admin_email = os.environ["ADMIN_EMAIL"].lower()
    admin_password = os.environ["ADMIN_PASSWORD"]
    existing = await db.users.find_one({"email": admin_email})
    if existing is None:
        await db.users.insert_one({
            "email": admin_email,
            "password_hash": hash_password(admin_password),
            "role": "admin",
            "created_at": datetime.now(timezone.utc).isoformat(),
        })
        logger.info("Seeded admin user")
    elif not verify_password(admin_password, existing["password_hash"]):
        await db.users.update_one(
            {"email": admin_email},
            {"$set": {"password_hash": hash_password(admin_password)}},
        )

    # Seed contact singleton
    if not await db.singletons.find_one({"_id": "contact"}):
        await db.singletons.insert_one({"_id": "contact", **ContactModel().model_dump()})

    # Seed sample projects
    if await db.projects.count_documents({}) == 0:
        now = datetime.now(timezone.utc).isoformat()
        for p in SAMPLE_PROJECTS:
            await db.projects.insert_one({**p, "created_at": now})
        logger.info("Seeded sample projects")

    # Migrate legacy /uploads/ paths -> /api/uploads/ so the ingress reaches them.
    await migrate_upload_paths()


def _rewrite_upload_path(v: str) -> str:
    if isinstance(v, str) and v.startswith("/uploads/"):
        return "/api" + v
    return v


async def migrate_upload_paths():
    # Projects
    async for proj in db.projects.find({}):
        update = {}
        for field in ("hero_image", "thumbnail", "video_url", "pdf_url"):
            v = proj.get(field, "")
            if isinstance(v, str) and v.startswith("/uploads/"):
                update[field] = _rewrite_upload_path(v)
        gallery = proj.get("gallery", []) or []
        new_gallery = []
        gallery_dirty = False
        for g in gallery:
            if isinstance(g, str):
                rewritten = _rewrite_upload_path(g)
                new_gallery.append({"url": rewritten, "caption": ""})
                gallery_dirty = True
            elif isinstance(g, dict):
                url = g.get("url", "")
                cap = g.get("caption", "")
                new_url = _rewrite_upload_path(url)
                if new_url != url:
                    gallery_dirty = True
                new_gallery.append({"url": new_url, "caption": cap})
        if gallery_dirty:
            update["gallery"] = new_gallery
        if update:
            await db.projects.update_one({"_id": proj["_id"]}, {"$set": update})

    # Contact photo_url
    contact = await db.singletons.find_one({"_id": "contact"})
    if contact:
        photo = contact.get("photo_url", "")
        if isinstance(photo, str) and photo.startswith("/uploads/"):
            await db.singletons.update_one(
                {"_id": "contact"},
                {"$set": {"photo_url": "/api" + photo}},
            )

    # Portfolio file
    pf = await db.singletons.find_one({"_id": "portfolio_file"})
    if pf:
        u = pf.get("url", "")
        if isinstance(u, str) and u.startswith("/uploads/"):
            await db.singletons.update_one(
                {"_id": "portfolio_file"},
                {"$set": {"url": "/api" + u}},
            )

@app.on_event("shutdown")
async def on_shutdown():
    client.close()
