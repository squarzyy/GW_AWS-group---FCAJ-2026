import { execFileSync } from "node:child_process";

const ports = process.argv.slice(2);

if (ports.length === 0 || ports.some(port => !/^\d+$/.test(port))) {
  console.error("Usage: node scripts/free-dev-port.js <port> [...ports]");
  process.exit(1);
}

function listenerPids(port) {
  try {
    return execFileSync("lsof", ["-nP", `-tiTCP:${port}`, "-sTCP:LISTEN"], {
      encoding: "utf8"
    })
      .trim()
      .split("\n")
      .filter(Boolean)
      .map(Number)
      .filter(pid => Number.isInteger(pid) && pid !== process.pid);
  } catch (error) {
    if (error.status === 1) return [];
    throw error;
  }
}

for (const port of ports) {
  const pids = listenerPids(port);

  for (const pid of pids) {
    console.log(`Stopping previous development process on port ${port} (PID ${pid}).`);
    process.kill(pid, "SIGTERM");
  }
}

const deadline = Date.now() + 5_000;

while (Date.now() < deadline) {
  const occupied = ports.some(port => listenerPids(port).length > 0);

  if (!occupied) process.exit(0);

  await new Promise(resolve => setTimeout(resolve, 100));
}

console.error(`Could not free development port(s): ${ports.join(", ")}.`);
process.exit(1);
