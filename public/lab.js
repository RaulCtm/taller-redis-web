"use strict";

const el = (id) => document.getElementById(id);
const controls = [...document.querySelectorAll("[data-send]"), el("append"), el("history")];
const panels = ["pub-rx", "pub-tx", "stream-rx", "stream-tx"];
const fragment = new URLSearchParams(location.hash.slice(1));
let room = "";
let classKey = "";
let socket = null;
el("key").value = fragment.get("clave") ?? "";
el("room").value = fragment.get("pareja") ?? "";

function log(panel, message, type = "") {
    const output = el(panel);
    const row = document.createElement("div");
    row.textContent = message;
    row.className = type;
    output.append(row);
    if (output.children.length > 35) output.firstElementChild.remove();
    output.scrollTop = output.scrollHeight;
}

async function request(path, key, message) {
    const headers = { "Lab-Key": key };
    const options = { headers, cache: "no-store" };
    if (message) {
        headers["Content-Type"] = "application/json";
        options.method = "POST";
        options.body = JSON.stringify(message);
    }
    const response = await fetch(path, options);
    const result = await response.json();
    if (!response.ok) {
        throw new Error(typeof result.detail === "string" ? result.detail : "No se pudo completar el paso.");
    }
    return result;
}

function state(message, canJoin, canLeave) {
    el("state").textContent = message;
    el("listen").disabled = !canJoin;
    el("leave").disabled = !canLeave;
}

el("setup").addEventListener("submit", async (event) => {
    event.preventDefault();
    const submit = event.submitter;
    submit.disabled = true;
    el("setup-error").textContent = "";
    const key = el("key").value.trim();
    try {
        await request("/api/check", key);
        classKey = key;
        room = el("room").value.trim().toUpperCase();
        el("setup").hidden = true;
        el("workshop").hidden = false;
        el("room-label").textContent = "Pareja " + room;
        el("room-label").setAttribute("tabindex", "-1");
        el("room-label").focus();
    } catch (error) {
        el("setup-error").textContent = error.message;
    } finally {
        submit.disabled = false;
    }
});

el("change-room").addEventListener("click", () => {
    if (socket) {
        socket.close();
        socket = null;
    }
    el("workshop").hidden = true;
    el("setup").hidden = false;
    panels.forEach((id) => el(id).replaceChildren());
    state("Fuera", true, false);
    el("room").focus();
});

el("listen").addEventListener("click", () => {
    state("Conectando…", false, false);
    log("pub-rx", "> SUBSCRIBE lab:" + room + ":panel", "command");
    const url = new URL("/listen", location.href);
    url.protocol = location.protocol === "https:" ? "wss:" : "ws:";
    const connection = new WebSocket(url);
    socket = connection;
    connection.addEventListener("open", () => connection.send(JSON.stringify({ room, key: classKey })));
    connection.addEventListener("message", ({ data }) => {
        if (socket !== connection) return;
        const reply = JSON.parse(data);
        if (reply.type === "ready") {
            state("Escuchando", false, true);
            log("pub-rx", "Suscripción activa.");
        }
        if (reply.type === "left") {
            state("Fuera", true, false);
            log("pub-rx", "Suscripción cerrada. Ya puede publicar B.");
        }
        if (reply.type === "event") log("pub-rx", "Recibido: " + reply.event);
        if (reply.type === "error") log("pub-rx", reply.message, "error");
    });
    connection.addEventListener("error", () => {
        if (socket === connection) log("pub-rx", "La conexión se interrumpió.", "error");
    });
    connection.addEventListener("close", () => {
        if (socket === connection) {
            socket = null;
            state("Fuera", true, false);
        }
    });
});

el("leave").addEventListener("click", () => {
    if (socket?.readyState !== WebSocket.OPEN) return;
    state("Desconectando…", false, false);
    log("pub-rx", "> UNSUBSCRIBE lab:" + room + ":panel", "command");
    socket.send("leave");
});

async function execute(button, panel, command, run) {
    const currentRoom = room;
    button.disabled = true;
    log(panel, "> " + command, "command");
    try {
        const lines = await run();
        if (room === currentRoom && !el("workshop").hidden) lines.forEach((line) => log(panel, line));
    } catch (error) {
        if (room === currentRoom && !el("workshop").hidden) log(panel, error.message, "error");
    } finally {
        button.disabled = false;
    }
}

controls.filter((button) => button.dataset.send).forEach((button) => {
    button.addEventListener("click", () => {
        const event = button.dataset.send;
        execute(button, "pub-tx", "PUBLISH lab:" + room + ":panel " + event, async () => {
            const { listeners } = await request("/api/publish", classKey, { room, event });
            return ["(integer) " + listeners + (listeners === 1 ? " · 1 receptor" : " · " + listeners + " receptores")];
        });
    });
});

el("append").addEventListener("click", () => {
    const event = "visita-2";
    execute(el("append"), "stream-tx", "XADD lab:" + room + ":visitas MAXLEN 20 * evento " + event, async () => {
        const { id } = await request("/api/stream", classKey, { room, event });
        return ["ID guardado: " + id];
    });
});

el("history").addEventListener("click", () => {
    execute(el("history"), "stream-rx", "XRANGE lab:" + room + ":visitas - +", async () => {
        const { entries } = await request("/api/stream/" + room, classKey);
        return entries.length ? entries.map(({ id, event }) => id + " · evento: " + event) : ["(historial vacío)"];
    });
});
