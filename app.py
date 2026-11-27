import asyncio
from contextlib import asynccontextmanager
from pathlib import Path
import os
import secrets
from typing import Annotated, Literal

from fastapi import FastAPI, Header, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.responses import FileResponse, PlainTextResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, StringConstraints
from redis.asyncio import Redis
from redis.exceptions import RedisError


PUBLIC = Path(__file__).parent / "public"
CLASS_KEY = os.environ["LAB_KEY"]
ROOM = Annotated[str, StringConstraints(pattern=r"^[A-Z0-9]{2,10}$")]
ACCESS_KEY = Annotated[str, StringConstraints(max_length=160)]
STREAM_TTL = 3600
STREAM_MAXLEN = 20


@asynccontextmanager
async def connect_redis(app: FastAPI):
    worker = None
    url = os.environ.get("REDIS_URL")
    if not url:
        url = "redis://127.0.0.1:6379/0"
        worker = await asyncio.create_subprocess_exec(
            "redis-server", "--bind", "127.0.0.1", "--protected-mode", "yes",
            "--save", "", "--appendonly", "no", "--maxmemory", "32mb",
            "--maxmemory-policy", "noeviction", "--maxclients", "128",
        )
    redis = Redis.from_url(url, decode_responses=True, max_connections=100, socket_connect_timeout=3)
    try:
        for attempt in range(40):
            try:
                await redis.ping()
                break
            except RedisError:
                if attempt == 39 or (worker and worker.returncode is not None):
                    raise
                await asyncio.sleep(0.15)
        app.state.redis = redis
        yield
    finally:
        await redis.aclose()
        if worker and worker.returncode is None:
            worker.terminate()
            await worker.wait()


app = FastAPI(lifespan=connect_redis, docs_url=None, redoc_url=None, openapi_url=None)
app.mount("/assets", StaticFiles(directory=PUBLIC), name="assets")


class Subscriber(BaseModel):
    room: ROOM
    key: ACCESS_KEY


class Message(BaseModel):
    room: ROOM
    event: Literal["visita-1", "visita-2", "visita-3"]


def allowed(key: str) -> bool:
    return secrets.compare_digest(key.encode(), CLASS_KEY.encode())


def authorize(lab_key: str) -> None:
    if not allowed(lab_key):
        raise HTTPException(403, "La clave de clase no coincide.")


@app.get("/", include_in_schema=False)
async def index():
    return FileResponse(PUBLIC / "index.html")


@app.get("/healthz", response_class=PlainTextResponse)
async def health():
    await app.state.redis.ping()
    return "ok"


@app.get("/api/check")
async def check_key(lab_key: Annotated[str, Header(max_length=160)] = ""):
    authorize(lab_key)
    return {"ok": True}


@app.post("/api/publish")
async def publish(message: Message, lab_key: Annotated[str, Header(max_length=160)] = ""):
    authorize(lab_key)
    channel = f"lab:{message.room}:panel"
    try:
        count = await app.state.redis.publish(channel, message.event)
    except RedisError as error:
        raise HTTPException(503, "Redis no pudo publicar la visita.") from error
    return {"listeners": count}


@app.post("/api/stream")
async def add_stream(message: Message, lab_key: Annotated[str, Header(max_length=160)] = ""):
    authorize(lab_key)
    stream = f"lab:{message.room}:visitas"
    try:
        async with app.state.redis.pipeline(transaction=True) as pipe:
            pipe.xadd(stream, {"evento": message.event}, maxlen=STREAM_MAXLEN, approximate=False)
            pipe.expire(stream, STREAM_TTL)
            entry_id, _ = await pipe.execute()
    except RedisError as error:
        raise HTTPException(503, "Redis no pudo guardar la visita.") from error
    return {"id": entry_id}


@app.get("/api/stream/{room}")
async def read_stream(room: ROOM, lab_key: Annotated[str, Header(max_length=160)] = ""):
    authorize(lab_key)
    try:
        result = await app.state.redis.xrange(f"lab:{room}:visitas")
    except RedisError as error:
        raise HTTPException(503, "Redis no pudo leer el historial.") from error
    return {"entries": [{"id": entry_id, "event": fields["evento"]} for entry_id, fields in result]}


@app.websocket("/listen")
async def listen(websocket: WebSocket):
    await websocket.accept()
    try:
        async with asyncio.timeout(6):
            subscriber = Subscriber.model_validate(await websocket.receive_json())
        if not allowed(subscriber.key):
            await websocket.send_json({"type": "error", "message": "La clave de clase no coincide."})
            await websocket.close(code=1008)
            return

        async with app.state.redis.pubsub() as pubsub:
            async with asyncio.timeout(5):
                await pubsub.subscribe(f"lab:{subscriber.room}:panel")
                reply = await pubsub.get_message(timeout=4)
                if not reply or reply["type"] != "subscribe":
                    raise TimeoutError
            await websocket.send_json({"type": "ready"})

            browser = asyncio.create_task(websocket.receive_text())
            try:
                while not browser.done():
                    message = await pubsub.get_message(timeout=0.25)
                    if message and message["type"] == "message":
                        await websocket.send_json({"type": "event", "event": message["data"]})
                browser.result()
            finally:
                browser.cancel()
                await asyncio.gather(browser, return_exceptions=True)
            # Redis confirms removal before the receiver shows "Fuera".
            async with asyncio.timeout(3):
                await pubsub.unsubscribe(f"lab:{subscriber.room}:panel")
                while True:
                    message = await pubsub.get_message(timeout=1)
                    if message and message["type"] == "unsubscribe":
                        break
        await websocket.send_json({"type": "left"})
        await websocket.close()
    except (WebSocketDisconnect, OSError):
        return
    except (RedisError, ValueError, TimeoutError):
        try:
            await websocket.send_json({"type": "error", "message": "No se pudo abrir o cerrar la suscripción. Inténtalo de nuevo."})
            await websocket.close(code=1011)
        except (WebSocketDisconnect, RuntimeError, OSError):
            return
