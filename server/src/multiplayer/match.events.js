const AIM_INTERVAL = 50;

const normalizeCode = code => String(code || "").trim().toUpperCase();

export function registerMatchEvents({ socket, matchManager, handleEvent }) {
  let lastAimAt = 0;

  /* ======================================
     START MATCH
  ====================================== */

  handleEvent("match:start-request", async ({ code }) => {
    code = normalizeCode(code);

    await matchManager.startMatch(socket, code);
  });

  /* ======================================
     CHARACTER DIRECTION
  ====================================== */

  handleEvent("player:direction", async payload => {
    const code = normalizeCode(payload.code);

    try {
      await matchManager.setDirection(socket, code, payload);
    } catch {
      // Ignore outdated direction events after a turn change.
    }
  });

  /* ======================================
     AIM PREVIEW
  ====================================== */

  handleEvent("player:aim", async payload => {
    const now = Date.now();

    if (now - lastAimAt < AIM_INTERVAL) return;

    lastAimAt = now;

    const code = normalizeCode(payload.code);

    try {
      await matchManager.relayAim(socket, code, payload);
    } catch {
      // Ignore outdated aim previews after a turn change.
    }
  });

  /* ======================================
     THROW REQUEST
  ====================================== */

  handleEvent("throw:request", async payload => {
    const code = normalizeCode(payload.code);

    try {
      await matchManager.requestThrow(socket, code, payload);
    } catch (error) {
      socket.emit("throw:rejected", {
        code,
        message: error.message || "Unable to throw the ball."
      });
    }
  });

  /* ======================================
     NEXT LEVEL
  ====================================== */

  handleEvent("level:next-request", async ({ code }) => {
    code = normalizeCode(code);

    await matchManager.nextLevel(socket, code);
  });
}
