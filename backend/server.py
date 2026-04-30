"""
Main FastAPI application for Atelier Visuel — SaaS produit photo.

Provides:
- Email/password JWT authentication (bcrypt, httpOnly cookies + Bearer header)
- Emergent Object Storage integration for uploaded + generated images
- Gemini Nano Banana image pipeline (4 variants per upload)
- MongoDB persistence for users + generation history
"""

from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

import os
import asyncio
import base64
import logging
import uuid
from datetime import datetime, timezone, timedelta
from typing import List, Optional

import bcrypt
import jwt as pyjwt
import requests
from fastapi import (
    APIRouter,
    Depends,
    FastAPI,
    File,
    Header,
    HTTPException,
    Query,
    Request,
    Response,
    UploadFile,
)
from fastapi.responses import Response as FastAPIResponse
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, ConfigDict, EmailStr, Field

from emergentintegrations.llm.chat import LlmChat, UserMessage, ImageContent

# ----------------------------------------------------------------------
# Configuration
# ----------------------------------------------------------------------
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

APP_NAME = os.environ.get('APP_NAME', 'atelier-visuel')
STORAGE_URL = "https://integrations.emergentagent.com/objstore/api/v1/storage"
EMERGENT_KEY = os.environ.get('EMERGENT_LLM_KEY')
JWT_SECRET = os.environ.get('JWT_SECRET', 'change-me')
JWT_ALGORITHM = "HS256"
FREE_TIER_LIMIT = 3  # number of free generations per user

FRONTEND_URL = os.environ.get('FRONTEND_URL', '*')
CORS_ORIGINS_RAW = os.environ.get('CORS_ORIGINS', '*')

# Session-scoped storage key (set by init_storage())
storage_key: Optional[str] = None

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
)
logger = logging.getLogger("atelier")

# ----------------------------------------------------------------------
# Object Storage helpers
# ----------------------------------------------------------------------
def init_storage() -> str:
    """Initialize storage session. Called once at startup."""
    global storage_key
    if storage_key:
        return storage_key
    resp = requests.post(
        f"{STORAGE_URL}/init",
        json={"emergent_key": EMERGENT_KEY},
        timeout=30,
    )
    resp.raise_for_status()
    storage_key = resp.json()["storage_key"]
    return storage_key


def put_object(path: str, data: bytes, content_type: str) -> dict:
    """Upload bytes to storage. Returns path/size/etag dict."""
    key = init_storage()
    resp = requests.put(
        f"{STORAGE_URL}/objects/{path}",
        headers={"X-Storage-Key": key, "Content-Type": content_type},
        data=data,
        timeout=120,
    )
    resp.raise_for_status()
    return resp.json()


def get_object(path: str) -> tuple[bytes, str]:
    """Download bytes from storage. Returns (content, content_type)."""
    key = init_storage()
    resp = requests.get(
        f"{STORAGE_URL}/objects/{path}",
        headers={"X-Storage-Key": key},
        timeout=60,
    )
    resp.raise_for_status()
    return resp.content, resp.headers.get(
        "Content-Type", "application/octet-stream"
    )


# ----------------------------------------------------------------------
# Password + JWT helpers
# ----------------------------------------------------------------------
def hash_password(password: str) -> str:
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(password.encode("utf-8"), salt).decode("utf-8")


def verify_password(plain: str, hashed: str) -> bool:
    return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))


def create_access_token(user_id: str, email: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "exp": datetime.now(timezone.utc) + timedelta(minutes=60 * 24),
        "type": "access",
    }
    return pyjwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


def create_refresh_token(user_id: str) -> str:
    payload = {
        "sub": user_id,
        "exp": datetime.now(timezone.utc) + timedelta(days=7),
        "type": "refresh",
    }
    return pyjwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


def set_auth_cookies(response: Response, access: str, refresh: str):
    response.set_cookie(
        key="access_token",
        value=access,
        httponly=True,
        secure=True,
        samesite="none",
        max_age=60 * 60 * 24,
        path="/",
    )
    response.set_cookie(
        key="refresh_token",
        value=refresh,
        httponly=True,
        secure=True,
        samesite="none",
        max_age=60 * 60 * 24 * 7,
        path="/",
    )


def clear_auth_cookies(response: Response):
    response.delete_cookie("access_token", path="/")
    response.delete_cookie("refresh_token", path="/")


async def get_current_user(request: Request) -> dict:
    """Resolve the authenticated user from cookie or Bearer header."""
    token = request.cookies.get("access_token")
    if not token:
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            token = auth_header[7:]
    if not token:
        raise HTTPException(status_code=401, detail="Non authentifié")
    try:
        payload = pyjwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "access":
            raise HTTPException(status_code=401, detail="Type de jeton invalide")
        user = await db.users.find_one(
            {"id": payload["sub"]}, {"_id": 0, "password_hash": 0}
        )
        if not user:
            raise HTTPException(status_code=401, detail="Utilisateur introuvable")
        return user
    except pyjwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Session expirée")
    except pyjwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Jeton invalide")


# ----------------------------------------------------------------------
# Pydantic models
# ----------------------------------------------------------------------
class RegisterInput(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6, max_length=128)
    name: str = Field(min_length=1, max_length=80)


class LoginInput(BaseModel):
    email: EmailStr
    password: str


class UserPublic(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    email: EmailStr
    name: str
    role: str = "user"
    generation_count: int = 0
    created_at: str


class GenerationVariant(BaseModel):
    key: str  # ghost_mannequin / lifestyle / recolor / enhancement
    label: str
    storage_path: str
    status: str  # done | failed
    error: Optional[str] = None


class GenerationPublic(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    user_id: str
    original_path: str
    original_filename: str
    variants: List[GenerationVariant]
    created_at: str
    status: str


# ----------------------------------------------------------------------
# Gemini Nano Banana image pipeline
# ----------------------------------------------------------------------
VARIANT_PROMPTS = {
    "realistic_mannequin": (
        "Place this exact garment or product on a realistic human model with a natural pose "
        "and proportions, in a clean neutral studio environment with even lighting. The model "
        "should look credible and editorial. Preserve every detail of the product — colors, "
        "fabric textures, stitching, labels, logos, and proportions — with absolute fidelity. "
        "Photorealistic e-commerce style. No text, no watermarks, no decorative props."
    ),
    "ghost_mannequin": (
        "Retouch this product photograph. Remove the background completely and replace it "
        "with a clean, seamless, pure white studio backdrop. If the item is an apparel piece, "
        "render it as a ghost mannequin effect (worn shape with invisible wearer). "
        "Preserve the original product colors, fabric textures, stitching, labels, and logos "
        "with absolute fidelity. Do not add text, watermarks, props, or decorative elements. "
        "Deliver a premium e-commerce packshot on white."
    ),
    "lifestyle": (
        "Place this exact product inside a premium lifestyle scene that tells a story: a warm, "
        "natural environment with soft ambient lighting, shallow depth of field, and subtle "
        "contextual props that suit the product. Preserve the product's geometry, colors, and "
        "branding with absolute fidelity. Cinematic editorial feel, photorealistic, no text, "
        "no watermarks, no artificial artifacts."
    ),
    "recolor": (
        "Produce an alternate color variant of this exact product. Change only the main body "
        "color to a bold, desirable alternative shade. Preserve every texture, stitching, "
        "logo, label, reflection, and highlight. Keep the same pose, composition, and lighting. "
        "Photorealistic result, no text, no watermarks."
    ),
    "enhancement": (
        "Enhance this product photograph to studio quality. Improve lighting uniformity, "
        "boost micro-contrast and sharpness, remove imperfections and sensor noise, clean the "
        "background, and upscale fine details. Preserve the product's exact identity, colors, "
        "and composition. Photorealistic result, no text, no watermarks."
    ),
}

VARIANT_LABELS = {
    "realistic_mannequin": "Mannequin réaliste",
    "ghost_mannequin": "Mannequin fantôme",
    "lifestyle": "Mise en scène lifestyle",
    "recolor": "Recolorisation",
    "enhancement": "Embellissement",
}


async def generate_variant(
    variant_key: str,
    image_b64: str,
    session_id: str,
) -> tuple[str, Optional[bytes], Optional[str]]:
    """Call Gemini Nano Banana for a single variant. Returns (key, bytes or None, error or None)."""
    try:
        chat = LlmChat(
            api_key=EMERGENT_KEY,
            session_id=f"{session_id}-{variant_key}",
            system_message=(
                "You are a senior product photography retoucher. "
                "Produce premium, photorealistic e-commerce imagery."
            ),
        )
        chat.with_model("gemini", "gemini-3.1-flash-image-preview").with_params(
            modalities=["image", "text"]
        )
        msg = UserMessage(
            text=VARIANT_PROMPTS[variant_key],
            file_contents=[ImageContent(image_b64)],
        )
        _, images = await chat.send_message_multimodal_response(msg)
        if not images:
            return variant_key, None, "Aucune image générée"
        img_bytes = base64.b64decode(images[0]["data"])
        return variant_key, img_bytes, None
    except Exception as exc:  # noqa: BLE001
        logger.exception("variant %s failed", variant_key)
        return variant_key, None, str(exc)[:240]


# ----------------------------------------------------------------------
# App + Router setup
# ----------------------------------------------------------------------
app = FastAPI(title="Atelier Visuel API")
api_router = APIRouter(prefix="/api")


@api_router.get("/")
async def root():
    return {"service": "atelier-visuel", "status": "ok"}


# --------------------------- Auth routes ------------------------------
@api_router.post("/auth/register")
async def register(payload: RegisterInput, response: Response):
    email = payload.email.lower().strip()
    existing = await db.users.find_one({"email": email}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Un compte existe déjà pour cet email")
    user_id = str(uuid.uuid4())
    now_iso = datetime.now(timezone.utc).isoformat()
    doc = {
        "id": user_id,
        "email": email,
        "name": payload.name.strip(),
        "role": "user",
        "password_hash": hash_password(payload.password),
        "generation_count": 0,
        "created_at": now_iso,
    }
    await db.users.insert_one(doc)
    access = create_access_token(user_id, email)
    refresh = create_refresh_token(user_id)
    set_auth_cookies(response, access, refresh)
    return {
        "id": user_id,
        "email": email,
        "name": payload.name.strip(),
        "role": "user",
        "generation_count": 0,
        "created_at": now_iso,
        "access_token": access,
    }


@api_router.post("/auth/login")
async def login(payload: LoginInput, response: Response):
    email = payload.email.lower().strip()
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(payload.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Identifiants incorrects")
    access = create_access_token(user["id"], email)
    refresh = create_refresh_token(user["id"])
    set_auth_cookies(response, access, refresh)
    return {
        "id": user["id"],
        "email": user["email"],
        "name": user["name"],
        "role": user.get("role", "user"),
        "generation_count": user.get("generation_count", 0),
        "created_at": user["created_at"],
        "access_token": access,
    }


@api_router.post("/auth/logout")
async def logout(response: Response):
    clear_auth_cookies(response)
    return {"ok": True}


@api_router.get("/auth/me", response_model=UserPublic)
async def me(current: dict = Depends(get_current_user)):
    return UserPublic(**current)


@api_router.post("/auth/refresh")
async def refresh_token(request: Request, response: Response):
    rt = request.cookies.get("refresh_token")
    if not rt:
        raise HTTPException(status_code=401, detail="Aucun jeton de rafraîchissement")
    try:
        payload = pyjwt.decode(rt, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "refresh":
            raise HTTPException(status_code=401, detail="Jeton invalide")
        user = await db.users.find_one({"id": payload["sub"]}, {"_id": 0})
        if not user:
            raise HTTPException(status_code=401, detail="Utilisateur introuvable")
        access = create_access_token(user["id"], user["email"])
        response.set_cookie(
            key="access_token",
            value=access,
            httponly=True,
            secure=True,
            samesite="none",
            max_age=60 * 60 * 24,
            path="/",
        )
        return {"access_token": access}
    except pyjwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Jeton invalide")


# ------------------------ Generation routes ---------------------------
async def run_pipeline(gen_id: str, user_id: str, image_b64: str):
    """Background task: generate 4 variants and persist to storage + DB."""
    try:
        tasks = [
            generate_variant(key, image_b64, session_id=gen_id)
            for key in VARIANT_PROMPTS.keys()
        ]
        results = await asyncio.gather(*tasks)

        variants: List[dict] = []
        for key, img_bytes, err in results:
            if img_bytes is None:
                variants.append(
                    {
                        "key": key,
                        "label": VARIANT_LABELS[key],
                        "storage_path": "",
                        "status": "failed",
                        "error": err or "Erreur inconnue",
                    }
                )
                continue
            path = f"{APP_NAME}/generations/{user_id}/{gen_id}/{key}.png"
            try:
                put_object(path, img_bytes, "image/png")
                variants.append(
                    {
                        "key": key,
                        "label": VARIANT_LABELS[key],
                        "storage_path": path,
                        "status": "done",
                        "error": None,
                    }
                )
            except Exception:  # noqa: BLE001
                logger.exception("variant upload %s failed", key)
                variants.append(
                    {
                        "key": key,
                        "label": VARIANT_LABELS[key],
                        "storage_path": "",
                        "status": "failed",
                        "error": "Échec de l'enregistrement",
                    }
                )

        final_status = "done" if any(v["status"] == "done" for v in variants) else "failed"
        await db.generations.update_one(
            {"id": gen_id},
            {"$set": {"variants": variants, "status": final_status}},
        )
        if final_status == "done":
            await db.users.update_one(
                {"id": user_id},
                {"$inc": {"generation_count": 1}},
            )
        logger.info("pipeline %s finished with status %s", gen_id, final_status)
    except Exception:  # noqa: BLE001
        logger.exception("pipeline %s crashed", gen_id)
        await db.generations.update_one(
            {"id": gen_id},
            {"$set": {"status": "failed"}},
        )


@api_router.post("/generations", response_model=GenerationPublic, status_code=202)
async def create_generation(
    file: UploadFile = File(...),
    current: dict = Depends(get_current_user),
):
    # Validate
    allowed = {"image/jpeg", "image/png"}
    if file.content_type not in allowed:
        raise HTTPException(
            status_code=400,
            detail="Format non supporté, veuillez utiliser JPG ou PNG.",
        )

    raw = await file.read()
    if len(raw) > 5 * 1024 * 1024:
        raise HTTPException(
            status_code=400,
            detail="Format non supporté, veuillez utiliser JPG ou PNG.",
        )
    if len(raw) < 1024:
        raise HTTPException(status_code=400, detail="Image invalide ou trop petite.")

    # Upload original to storage
    ext = {
        "image/jpeg": "jpg",
        "image/png": "png",
    }[file.content_type]
    original_path = f"{APP_NAME}/uploads/{current['id']}/{uuid.uuid4()}.{ext}"
    try:
        put_object(original_path, raw, file.content_type)
    except Exception:  # noqa: BLE001
        logger.exception("original upload failed")
        raise HTTPException(status_code=500, detail="Échec de l'enregistrement de l'image")

    # Persist record with placeholder variants (status=processing)
    gen_id = str(uuid.uuid4())
    now_iso = datetime.now(timezone.utc).isoformat()
    placeholder_variants = [
        {
            "key": key,
            "label": VARIANT_LABELS[key],
            "storage_path": "",
            "status": "processing",
            "error": None,
        }
        for key in VARIANT_PROMPTS.keys()
    ]
    record = {
        "id": gen_id,
        "user_id": current["id"],
        "original_path": original_path,
        "original_filename": file.filename or f"upload.{ext}",
        "variants": placeholder_variants,
        "created_at": now_iso,
        "status": "processing",
    }
    await db.generations.insert_one(dict(record))

    # Kick off pipeline in background, return immediately
    image_b64 = base64.b64encode(raw).decode("utf-8")
    asyncio.create_task(run_pipeline(gen_id, current["id"], image_b64))

    return record


@api_router.get("/generations", response_model=List[GenerationPublic])
async def list_generations(current: dict = Depends(get_current_user)):
    docs = (
        await db.generations.find(
            {"user_id": current["id"]}, {"_id": 0}
        )
        .sort("created_at", -1)
        .to_list(200)
    )
    return docs


@api_router.get("/generations/{gen_id}", response_model=GenerationPublic)
async def get_generation(gen_id: str, current: dict = Depends(get_current_user)):
    doc = await db.generations.find_one(
        {"id": gen_id, "user_id": current["id"]}, {"_id": 0}
    )
    if not doc:
        raise HTTPException(status_code=404, detail="Introuvable")
    return doc


# ------------------------ File serving --------------------------------
@api_router.get("/files/{path:path}")
async def serve_file(
    path: str,
    request: Request,
    auth: Optional[str] = Query(None),
):
    # Build a mutable request shim for get_current_user if auth query is provided
    token = request.cookies.get("access_token")
    if not token:
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            token = auth_header[7:]
    if not token and auth:
        token = auth
    if not token:
        raise HTTPException(status_code=401, detail="Non authentifié")

    try:
        payload = pyjwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload["sub"]
    except pyjwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Jeton invalide")

    # Verify the path belongs to this user (paths are prefixed with APP_NAME/.../user_id/...)
    if f"/{user_id}/" not in path:
        raise HTTPException(status_code=403, detail="Accès refusé")

    try:
        data, content_type = get_object(path)
    except requests.HTTPError:
        raise HTTPException(status_code=404, detail="Fichier introuvable")

    return FastAPIResponse(content=data, media_type=content_type)


# ----------------------------------------------------------------------
# Startup events
# ----------------------------------------------------------------------
@app.on_event("startup")
async def startup_event():
    # Init storage
    try:
        init_storage()
        logger.info("Object storage initialized (%s)", APP_NAME)
    except Exception as exc:  # noqa: BLE001
        logger.error("Storage init failed: %s", exc)

    # Indexes
    try:
        await db.users.create_index("email", unique=True)
        await db.users.create_index("id", unique=True)
        await db.generations.create_index("user_id")
        await db.generations.create_index("id", unique=True)
    except Exception as exc:  # noqa: BLE001
        logger.warning("Index creation: %s", exc)

    # Seed admin
    try:
        admin_email = os.environ.get("ADMIN_EMAIL", "admin@atelier-visuel.com")
        admin_password = os.environ.get("ADMIN_PASSWORD", "admin123")
        existing = await db.users.find_one({"email": admin_email})
        if not existing:
            await db.users.insert_one(
                {
                    "id": str(uuid.uuid4()),
                    "email": admin_email,
                    "name": "Administrateur",
                    "role": "admin",
                    "password_hash": hash_password(admin_password),
                    "generation_count": 0,
                    "created_at": datetime.now(timezone.utc).isoformat(),
                }
            )
            logger.info("Admin seeded: %s", admin_email)
        elif not verify_password(admin_password, existing["password_hash"]):
            await db.users.update_one(
                {"email": admin_email},
                {"$set": {"password_hash": hash_password(admin_password)}},
            )
            logger.info("Admin password synced")
    except Exception as exc:  # noqa: BLE001
        logger.error("Admin seeding failed: %s", exc)


@app.on_event("shutdown")
async def shutdown_event():
    client.close()


# CORS — credentials need explicit origin
allowed_origins = [o.strip() for o in CORS_ORIGINS_RAW.split(',') if o.strip()]
if FRONTEND_URL and FRONTEND_URL not in allowed_origins and FRONTEND_URL != '*':
    allowed_origins.append(FRONTEND_URL)
# Browsers reject allow_origins='*' with credentials — keep a single wildcard policy via regex
app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=r".*",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router)
