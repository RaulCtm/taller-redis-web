"use strict";

const el = (id) => document.getElementById(id);
const panels = ["set-log", "string-log", "hash-log", "pub-rx", "pub-tx", "stream-rx", "stream-tx"];
const sections = ["data", "pub", "stream"];
const fragment = new URLSearchParams(location.hash.slice(1));
let room = "";
let classKey = "";
let socket = null;
let session = 0;
el("key").value = fragment.get("clave") ?? "";
el("room").value = fragment.get("pareja") ?? "";

const activate = (name, focus = true) => {
    for (const page of sections) {
        el(page + "-page").hidden = page !== name;
    }
    for (const button of document.querySelectorAll("#practice-nav [data-page]")) {
        if (button.dataset.page === name) {
            button.setAttribute("aria-current", "step");
        } else {
            button.removeAttribute("aria-current");
        }
    }
    if (focus) el(name + "-title").focus();
};

for (const button of document.querySelectorAll("[data-page]")) {
    button.addEventListener("click", () => activate(button.dataset.page));
}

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
    const result = await response.json().catch(() => ({}));
    if (!response.ok || !Object.keys(result).length) {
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
        session++;
        activate("data");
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
    session++;
    classKey = "";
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
    const currentSession = session;
    button.disabled = true;
    if (command) log(panel, "> " + command, "command");
    try {
        const lines = await run();
        if (session === currentSession) {
            lines.forEach((line) => log(panel, ...(Array.isArray(line) ? line : [line])));
        }
    } catch (error) {
        if (session === currentSession) log(panel, error.message, "error");
    } finally {
        button.disabled = false;
    }
}

document.querySelectorAll("[data-send]").forEach((button) => {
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


const sampleMembers = { lunes: "ana, luis, marta", martes: "ana, diego" };
const fieldValues = { plan: ["basico", "pro"], pais: ["ES", "MX", "BO"] };
el("set-day").addEventListener("change", (event) => {
    el("members").value = sampleMembers[event.target.value];
});
el("field").addEventListener("change", (event) => {
    el("field-value").replaceChildren(...fieldValues[event.target.value].map((value) => new Option(value)));
});

const dataActions = {
    set: ["string-log", () => el("counter").value],
    get: ["string-log"],
    incr: ["string-log"],
    hset: ["hash-log", () => el("field-value").value],
    hgetall: ["hash-log"],
    sadd: ["set-log", () => el("members").value],
    smembers: ["set-log"],
    sismember: ["set-log", () => el("member").value],
    sinter: ["set-log"],
};

function formatData(operation, result) {
    if (operation === "sadd") return result === 1 ? "(integer) 1 · 1 miembro nuevo" : "(integer) " + result + " · " + result + " miembros nuevos";
    if (operation === "sismember") return "(integer) " + result + (result ? " · Sí pertenece al conjunto" : " · No pertenece al conjunto");
    if (operation === "hset") return "(integer) " + result + (result ? " · Campo nuevo" : " · El campo ya existía");
    if (result === null) return "(nil) · Todavía no hay un valor guardado";
    if (Array.isArray(result)) return result.length ? result.join(", ") : "(conjunto vacío)";
    if (typeof result === "object") {
        const pairs = Object.entries(result);
        return pairs.length ? pairs.map(([key, value]) => key + " = " + value).join(" · ") : "(perfil vacío)";
    }
    return String(result);
}

function runExercise(button) {
    const operation = button.dataset.op;
    const [panel, readValue] = dataActions[operation];
    const values = { room, operation, group: el("set-day").value, field: el("field").value, value: readValue?.() ?? "" };
    execute(button, panel, null, async () => {
        const { command, result } = await request("/api/data", classKey, values);
        return [["> " + command, "command"], formatData(operation, result)];
    });
}

for (const form of document.querySelectorAll("form.exercise-form")) {
    form.addEventListener("submit", (event) => {
        event.preventDefault();
        runExercise(event.submitter ?? form.querySelector("[type=submit]"));
    });
}
for (const button of document.querySelectorAll("[data-op][type=button]")) {
    button.addEventListener("click", () => runExercise(button));
}
