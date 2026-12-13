export type Service = {
  id: string;
  name: string;
  image: string;
  build: string;
  hostPort: string;
  containerPort: string;
  restart: string;
  command: string;
  env: string; // KEY=value per line
  volume: string; // name:/path
  dependsOn: string[]; // service names
};

export type Preset = Omit<Service, "id" | "dependsOn"> & { label: string; emoji: string; blurb: string };

let counter = 0;
export const uid = () => `s${Date.now().toString(36)}${(counter++).toString(36)}`;

export const PRESETS: Preset[] = [
  { label: "Next.js App", emoji: "▲", blurb: "Your web app, built from Dockerfile", name: "web", image: "", build: ".", hostPort: "3000", containerPort: "3000", restart: "unless-stopped", command: "", env: "NODE_ENV=production\nDATABASE_URL=postgresql://app:${POSTGRES_PASSWORD}@db:5432/app", volume: "", },
  { label: "Node API", emoji: "🟢", blurb: "Express / Nest backend service", name: "api", image: "", build: "./api", hostPort: "4000", containerPort: "4000", restart: "unless-stopped", command: "", env: "NODE_ENV=production\nPORT=4000\nREDIS_URL=redis://cache:6379", volume: "" },
  { label: "PostgreSQL", emoji: "🐘", blurb: "Relational database", name: "db", image: "postgres:16-alpine", build: "", hostPort: "5432", containerPort: "5432", restart: "unless-stopped", command: "", env: "POSTGRES_USER=app\nPOSTGRES_PASSWORD=${POSTGRES_PASSWORD}\nPOSTGRES_DB=app", volume: "pgdata:/var/lib/postgresql/data" },
  { label: "MySQL", emoji: "🐬", blurb: "MySQL 8 database", name: "mysql", image: "mysql:8.4", build: "", hostPort: "3306", containerPort: "3306", restart: "unless-stopped", command: "", env: "MYSQL_DATABASE=app\nMYSQL_USER=app\nMYSQL_PASSWORD=${MYSQL_PASSWORD}\nMYSQL_ROOT_PASSWORD=${MYSQL_ROOT_PASSWORD}", volume: "mysqldata:/var/lib/mysql" },
  { label: "MongoDB", emoji: "🍃", blurb: "Document database", name: "mongo", image: "mongo:7", build: "", hostPort: "27017", containerPort: "27017", restart: "unless-stopped", command: "", env: "MONGO_INITDB_ROOT_USERNAME=admin\nMONGO_INITDB_ROOT_PASSWORD=${MONGO_PASSWORD}", volume: "mongodata:/data/db" },
  { label: "Redis", emoji: "🔴", blurb: "Cache & queues", name: "cache", image: "redis:7-alpine", build: "", hostPort: "6379", containerPort: "6379", restart: "unless-stopped", command: "redis-server --appendonly yes", env: "", volume: "redisdata:/data" },
  { label: "Nginx", emoji: "🌐", blurb: "Reverse proxy / static server", name: "nginx", image: "nginx:1.27-alpine", build: "", hostPort: "8080", containerPort: "80", restart: "unless-stopped", command: "", env: "", volume: "./nginx.conf:/etc/nginx/conf.d/default.conf:ro" },
  { label: "WordPress", emoji: "📝", blurb: "WordPress + needs a MySQL service", name: "wordpress", image: "wordpress:6-php8.3-apache", build: "", hostPort: "8081", containerPort: "80", restart: "unless-stopped", command: "", env: "WORDPRESS_DB_HOST=mysql:3306\nWORDPRESS_DB_USER=app\nWORDPRESS_DB_PASSWORD=${MYSQL_PASSWORD}\nWORDPRESS_DB_NAME=app", volume: "wpdata:/var/www/html" },
  { label: "Mailpit", emoji: "📬", blurb: "Catch test emails locally", name: "mailpit", image: "axllent/mailpit:latest", build: "", hostPort: "8025", containerPort: "8025", restart: "unless-stopped", command: "", env: "", volume: "" },
  { label: "MinIO (S3)", emoji: "🪣", blurb: "S3-compatible object storage", name: "minio", image: "minio/minio:latest", build: "", hostPort: "9000", containerPort: "9000", restart: "unless-stopped", command: "server /data --console-address :9001", env: "MINIO_ROOT_USER=admin\nMINIO_ROOT_PASSWORD=${MINIO_PASSWORD}", volume: "miniodata:/data" },
  { label: "Adminer", emoji: "🗄️", blurb: "Tiny database admin UI", name: "adminer", image: "adminer:latest", build: "", hostPort: "8082", containerPort: "8080", restart: "unless-stopped", command: "", env: "", volume: "" },
  { label: "RabbitMQ", emoji: "🐰", blurb: "Message broker + management UI", name: "rabbitmq", image: "rabbitmq:3-management-alpine", build: "", hostPort: "5672", containerPort: "5672", restart: "unless-stopped", command: "", env: "RABBITMQ_DEFAULT_USER=app\nRABBITMQ_DEFAULT_PASS=${RABBITMQ_PASSWORD}", volume: "rabbitmqdata:/var/lib/rabbitmq" },
];

export function fromPreset(p: Preset, existing: Service[]): Service {
  const { label, emoji, blurb, ...rest } = p;
  let name = rest.name;
  let n = 2;
  while (existing.some((s) => s.name === name)) name = `${rest.name}${n++}`;
  // bump host port if taken
  let hostPort = rest.hostPort;
  while (hostPort && existing.some((s) => s.hostPort === hostPort)) hostPort = String(Number(hostPort) + 1);
  return { ...rest, name, hostPort, id: uid(), dependsOn: [] };
}

export function blankService(existing: Service[]): Service {
  let name = "service"; let n = 2;
  while (existing.some((s) => s.name === name)) name = `service${n++}`;
  return { id: uid(), name, image: "alpine:latest", build: "", hostPort: "", containerPort: "", restart: "unless-stopped", command: "", env: "", volume: "", dependsOn: [] };
}

export const TEMPLATES: { label: string; emoji: string; desc: string; presets: string[]; deps: Record<string, string[]> }[] = [
  { label: "Full-Stack Next.js", emoji: "🚀", desc: "Next.js + PostgreSQL + Redis + Mailpit", presets: ["Next.js App", "PostgreSQL", "Redis", "Mailpit"], deps: { web: ["db", "cache"] } },
  { label: "MERN Stack", emoji: "🍃", desc: "Node API + MongoDB + Redis", presets: ["Node API", "MongoDB", "Redis"], deps: { api: ["mongo", "cache"] } },
  { label: "WordPress Site", emoji: "📝", desc: "WordPress + MySQL", presets: ["WordPress", "MySQL"], deps: { wordpress: ["mysql"] } },
  { label: "API + Queue", emoji: "🐰", desc: "Node API + PostgreSQL + RabbitMQ + MinIO", presets: ["Node API", "PostgreSQL", "RabbitMQ", "MinIO (S3)"], deps: { api: ["db", "rabbitmq", "minio"] } },
];

const q = (v: string) => (/[:#\[\]{}&*!|>'"%@`,]/.test(v) || v.trim() !== v || v === "" ? JSON.stringify(v) : v);

export function generateYaml(project: string, services: Service[]): string {
  const lines: string[] = [];
  lines.push("# Generated with ComposeForge — https://github.com/dilawarayaz/composeforge");
  if (project.trim()) lines.push(`name: ${project.trim()}`);
  lines.push("services:");
  const namedVolumes = new Set<string>();
  for (const s of services) {
    lines.push(`  ${s.name || "unnamed"}:`);
    if (s.build.trim()) lines.push(`    build: ${s.build.trim()}`);
    if (s.image.trim()) lines.push(`    image: ${s.image.trim()}`);
    lines.push(`    container_name: ${project.trim() ? project.trim() + "-" : ""}${s.name}`);
    if (s.restart && s.restart !== "no") lines.push(`    restart: ${s.restart}`);
    if (s.command.trim()) lines.push(`    command: ${s.command.trim()}`);
    if (s.hostPort.trim() && s.containerPort.trim()) {
      lines.push("    ports:");
      lines.push(`      - "${s.hostPort.trim()}:${s.containerPort.trim()}"`);
    } else if (s.containerPort.trim()) {
      lines.push("    expose:");
      lines.push(`      - "${s.containerPort.trim()}"`);
    }
    const envLines = s.env.split("\n").map((l) => l.trim()).filter(Boolean);
    if (envLines.length) {
      lines.push("    environment:");
      for (const l of envLines) {
        const i = l.indexOf("=");
        if (i > 0) lines.push(`      ${l.slice(0, i).trim()}: ${q(l.slice(i + 1).trim())}`);
        else lines.push(`      ${l}: ""`);
      }
    }
    if (s.volume.trim()) {
      lines.push("    volumes:");
      lines.push(`      - ${s.volume.trim()}`);
      const volName = s.volume.split(":")[0].trim();
      if (volName && !volName.startsWith(".") && !volName.startsWith("/")) namedVolumes.add(volName);
    }
    const deps = s.dependsOn.filter((d) => services.some((x) => x.name === d) && d !== s.name);
    if (deps.length) {
      lines.push("    depends_on:");
      deps.forEach((d) => lines.push(`      - ${d}`));
    }
    lines.push("    networks:");
    lines.push("      - appnet");
  }
  if (namedVolumes.size) {
    lines.push("volumes:");
    [...namedVolumes].sort().forEach((v) => lines.push(`  ${v}:`));
  }
  lines.push("networks:");
  lines.push("  appnet:");
  lines.push("    driver: bridge");
  return lines.join("\n") + "\n";
}

export type Issue = { level: "error" | "warning"; text: string };

export function validate(services: Service[]): Issue[] {
  const issues: Issue[] = [];
  if (!services.length) issues.push({ level: "error", text: "Add at least one service to generate a compose file." });
  const names = new Map<string, number>();
  const ports = new Map<string, string>();
  for (const s of services) {
    names.set(s.name, (names.get(s.name) || 0) + 1);
    if (!/^[a-z0-9][a-z0-9_-]*$/.test(s.name)) issues.push({ level: "error", text: `"${s.name || "(empty)"}" is not a valid service name — use lowercase letters, numbers, - or _.` });
    if (!s.image.trim() && !s.build.trim()) issues.push({ level: "error", text: `${s.name}: give it an image or a build path.` });
    if (s.image.trim().endsWith(":latest")) issues.push({ level: "warning", text: `${s.name}: ":latest" tag can change under you — pin a version for production.` });
    for (const [label, val] of [["host port", s.hostPort], ["container port", s.containerPort]] as const) {
      if (val.trim() && (!/^\d+$/.test(val.trim()) || Number(val) < 1 || Number(val) > 65535))
        issues.push({ level: "error", text: `${s.name}: ${label} "${val}" must be a number between 1 and 65535.` });
    }
    if (s.hostPort.trim()) {
      if (ports.has(s.hostPort.trim())) issues.push({ level: "error", text: `Host port ${s.hostPort} is used by both ${ports.get(s.hostPort.trim())} and ${s.name} — Docker will refuse to start.` });
      else ports.set(s.hostPort.trim(), s.name);
    }
    if (s.hostPort.trim() && !s.containerPort.trim()) issues.push({ level: "warning", text: `${s.name}: host port set but no container port — the port mapping will be skipped.` });
    for (const l of s.env.split("\n").map((x) => x.trim()).filter(Boolean)) {
      if (!/^[A-Za-z_][A-Za-z0-9_]*=/.test(l)) issues.push({ level: "error", text: `${s.name}: environment line "${l}" should look like KEY=value.` });
      else if (/(PASSWORD|SECRET|TOKEN)=(?!\$\{)[^ ]+/i.test(l) && !/=\$\{/.test(l))
        issues.push({ level: "warning", text: `${s.name}: ${l.split("=")[0]} looks hard-coded — use \${${l.split("=")[0]}} and keep the real value in .env.` });
    }
    if (s.volume.trim() && !s.volume.includes(":")) issues.push({ level: "error", text: `${s.name}: volume should look like name:/path/inside/container.` });
    for (const d of s.dependsOn) if (!services.some((x) => x.name === d)) issues.push({ level: "warning", text: `${s.name} depends on "${d}" which no longer exists.` });
  }
  for (const [name, count] of names) if (count > 1) issues.push({ level: "error", text: `Service name "${name}" is used ${count} times — names must be unique.` });
  // cycle check
  const graph = new Map(services.map((s) => [s.name, s.dependsOn]));
  const visiting = new Set<string>(); const done = new Set<string>(); let cycle = "";
  const dfs = (n: string, path: string[]) => {
    if (cycle || done.has(n)) return;
    if (visiting.has(n)) { cycle = [...path, n].join(" → "); return; }
    visiting.add(n);
    (graph.get(n) || []).forEach((d) => dfs(d, [...path, n]));
    visiting.delete(n); done.add(n);
  };
  services.forEach((s) => dfs(s.name, []));
  if (cycle) issues.push({ level: "error", text: `Circular depends_on: ${cycle}. Docker Compose cannot start a cycle.` });
  return issues;
}

export function envExample(services: Service[]): string {
  const vars = new Set<string>();
  for (const s of services) {
    const re = /\$\{([A-Za-z_][A-Za-z0-9_]*)\}/g;
    let m: RegExpExecArray | null;
    const text = s.env + "\n" + s.image + "\n" + s.command;
    while ((m = re.exec(text))) vars.add(m[1]);
  }
  if (!vars.size) return "# No ${VARIABLES} used in this stack — no .env file needed.\n";
  return "# Copy this file to .env and fill in real values. Never commit .env!\n" +
    [...vars].sort().map((v) => `${v}=change-me`).join("\n") + "\n";
}

export function defaultStack(): Service[] {
  const t = TEMPLATES[0];
  let services: Service[] = [];
  for (const label of t.presets) {
    const p = PRESETS.find((x) => x.label === label)!;
    services = [...services, fromPreset(p, services)];
  }
  return services.map((s) => ({ ...s, dependsOn: t.deps[s.name] || [] }));
}
