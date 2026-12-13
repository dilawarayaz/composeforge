"use client";
import { useEffect, useMemo, useState } from "react";
import { PRESETS, TEMPLATES, blankService, defaultStack, envExample, fromPreset, generateYaml, validate, type Service } from "../lib/compose";

const KEY = "composeforge-v1";

function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
  const a = document.createElement("a");
  a.href = url; a.download = name; a.click();
  URL.revokeObjectURL(url);
}

export default function Home() {
  const [project, setProject] = useState("myapp");
  const [services, setServices] = useState<Service[]>(() => defaultStack());
  const [openId, setOpenId] = useState<string>("");
  const [copied, setCopied] = useState("");
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const data = JSON.parse(raw);
        if (Array.isArray(data.services) && data.services.length) { setServices(data.services); setProject(data.project || "myapp"); }
      }
    } catch {}
    setLoaded(true);
  }, []);
  useEffect(() => { if (loaded) try { localStorage.setItem(KEY, JSON.stringify({ project, services })); } catch {} }, [project, services, loaded]);

  const yaml = useMemo(() => generateYaml(project, services), [project, services]);
  const env = useMemo(() => envExample(services), [services]);
  const issues = useMemo(() => validate(services), [services]);
  const errors = issues.filter((i) => i.level === "error").length;
  const exposed = services.filter((s) => s.hostPort && s.containerPort);

  const update = (id: string, patch: Partial<Service>) =>
    setServices((prev) => {
      const old = prev.find((s) => s.id === id);
      return prev.map((s) => {
        if (s.id === id) return { ...s, ...patch };
        // keep depends_on in sync when a service is renamed
        if (old && patch.name && patch.name !== old.name)
          return { ...s, dependsOn: s.dependsOn.map((d) => (d === old.name ? patch.name! : d)) };
        return s;
      });
    });

  const copy = async (label: string, text: string) => {
    try { await navigator.clipboard.writeText(text); setCopied(label); setTimeout(() => setCopied(""), 2000); } catch {}
  };

  const applyTemplate = (idx: number) => {
    const t = TEMPLATES[idx];
    let next: Service[] = [];
    for (const label of t.presets) next = [...next, fromPreset(PRESETS.find((p) => p.label === label)!, next)];
    setServices(next.map((s) => ({ ...s, dependsOn: t.deps[s.name] || [] })));
    setOpenId("");
  };

  const move = (id: string, dir: -1 | 1) =>
    setServices((prev) => {
      const i = prev.findIndex((s) => s.id === id); const j = i + dir;
      if (i < 0 || j < 0 || j >= prev.length) return prev;
      const copyArr = [...prev]; [copyArr[i], copyArr[j]] = [copyArr[j], copyArr[i]]; return copyArr;
    });

  const input = "w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 outline-none focus:border-cyan-400";
  const label = "mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-400";

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-gradient-to-r from-cyan-950 via-slate-950 to-emerald-950">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
          <p className="text-sm font-bold uppercase tracking-widest text-cyan-300">🐳 Docker Compose, without the YAML headaches</p>
          <h1 className="mt-2 text-4xl font-black sm:text-5xl">Compose<span className="text-cyan-400">Forge</span></h1>
          <p className="mt-3 max-w-2xl text-slate-300">Pick your services, tweak ports and environment variables, and get a clean, validated <code className="rounded bg-slate-800 px-1.5 py-0.5 text-cyan-200">docker-compose.yml</code> plus a matching <code className="rounded bg-slate-800 px-1.5 py-0.5 text-cyan-200">.env.example</code> — instantly, free, nothing uploaded.</p>
          <div className="mt-5 flex flex-wrap gap-2 text-sm">
            <span className="rounded-full bg-slate-800 px-3 py-1">🧩 {services.length} service{services.length !== 1 ? "s" : ""}</span>
            <span className="rounded-full bg-slate-800 px-3 py-1">🔌 {exposed.length} exposed port{exposed.length !== 1 ? "s" : ""}</span>
            <span className={`rounded-full px-3 py-1 font-semibold ${errors ? "bg-red-900 text-red-200" : "bg-emerald-900 text-emerald-200"}`}>{errors ? `⚠️ ${errors} error${errors !== 1 ? "s" : ""} to fix` : "✅ Valid stack"}</span>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-8 sm:px-6 lg:grid-cols-2">
        {/* LEFT: builder */}
        <section className="space-y-6">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
            <h2 className="font-bold">🚀 Start from a template</h2>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {TEMPLATES.map((t, i) => (
                <button key={t.label} onClick={() => applyTemplate(i)} className="rounded-xl border border-slate-700 bg-slate-900 p-3 text-left transition hover:border-cyan-400">
                  <span className="font-semibold">{t.emoji} {t.label}</span>
                  <span className="mt-0.5 block text-xs text-slate-400">{t.desc}</span>
                </button>
              ))}
            </div>
            <div className="mt-4">
              <label className={label} htmlFor="project">Project name</label>
              <input id="project" className={input} value={project} onChange={(e) => setProject(e.target.value.replace(/[^a-zA-Z0-9_-]/g, ""))} placeholder="myapp" />
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
            <h2 className="font-bold">➕ Add a service</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {PRESETS.map((p) => (
                <button key={p.label} title={p.blurb} onClick={() => { const s = fromPreset(p, services); setServices([...services, s]); setOpenId(s.id); }}
                  className="rounded-full border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm transition hover:border-cyan-400 hover:text-cyan-200">
                  {p.emoji} {p.label}
                </button>
              ))}
              <button onClick={() => { const s = blankService(services); setServices([...services, s]); setOpenId(s.id); }}
                className="rounded-full border border-dashed border-slate-600 px-3 py-1.5 text-sm text-slate-300 transition hover:border-cyan-400">＋ Custom</button>
            </div>
          </div>

          <div className="space-y-3">
            {services.map((s, idx) => (
              <article key={s.id} className="rounded-2xl border border-slate-800 bg-slate-900/60">
                <button className="flex w-full items-center gap-3 p-4 text-left" onClick={() => setOpenId(openId === s.id ? "" : s.id)}>
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cyan-950 text-lg">{PRESETS.find((p) => p.image && p.image === s.image)?.emoji || "🧩"}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-bold">{s.name}</span>
                    <span className="block truncate text-xs text-slate-400">{s.build ? `build: ${s.build}` : s.image || "no image"}{s.hostPort && s.containerPort ? ` · localhost:${s.hostPort} → ${s.containerPort}` : ""}{s.dependsOn.length ? ` · waits for ${s.dependsOn.join(", ")}` : ""}</span>
                  </span>
                  <span className="text-slate-400">{openId === s.id ? "▲" : "▼"}</span>
                </button>
                {openId === s.id && (
                  <div className="space-y-4 border-t border-slate-800 p-4">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div><label className={label}>Service name</label><input className={input} value={s.name} onChange={(e) => update(s.id, { name: e.target.value })} /></div>
                      <div><label className={label}>Restart policy</label>
                        <select className={input} value={s.restart} onChange={(e) => update(s.id, { restart: e.target.value })}>
                          <option value="unless-stopped">unless-stopped</option><option value="always">always</option><option value="on-failure">on-failure</option><option value="no">no</option>
                        </select></div>
                      <div><label className={label}>Image (leave empty if building)</label><input className={input} value={s.image} onChange={(e) => update(s.id, { image: e.target.value })} placeholder="postgres:16-alpine" /></div>
                      <div><label className={label}>Build path (optional)</label><input className={input} value={s.build} onChange={(e) => update(s.id, { build: e.target.value })} placeholder=". or ./api" /></div>
                      <div><label className={label}>Host port (your machine)</label><input className={input} inputMode="numeric" value={s.hostPort} onChange={(e) => update(s.id, { hostPort: e.target.value })} placeholder="3000" /></div>
                      <div><label className={label}>Container port</label><input className={input} inputMode="numeric" value={s.containerPort} onChange={(e) => update(s.id, { containerPort: e.target.value })} placeholder="3000" /></div>
                      <div className="sm:col-span-2"><label className={label}>Command (optional)</label><input className={input} value={s.command} onChange={(e) => update(s.id, { command: e.target.value })} placeholder="redis-server --appendonly yes" /></div>
                      <div className="sm:col-span-2"><label className={label}>Volume — name:/path (optional)</label><input className={input} value={s.volume} onChange={(e) => update(s.id, { volume: e.target.value })} placeholder="pgdata:/var/lib/postgresql/data" /></div>
                      <div className="sm:col-span-2"><label className={label}>Environment — one KEY=value per line</label>
                        <textarea className={`${input} font-mono`} rows={3} value={s.env} onChange={(e) => update(s.id, { env: e.target.value })} placeholder={"NODE_ENV=production\nDATABASE_URL=postgresql://app:${POSTGRES_PASSWORD}@db:5432/app"} />
                        <p className="mt-1 text-xs text-slate-500">Tip: use <code>${"{SECRET}"}</code> placeholders — they are collected into .env.example automatically. Services reach each other by name (e.g. <code>db:5432</code>).</p>
                      </div>
                    </div>
                    {services.length > 1 && (
                      <div>
                        <span className={label}>Depends on (starts after)</span>
                        <div className="flex flex-wrap gap-2">
                          {services.filter((x) => x.id !== s.id).map((x) => {
                            const on = s.dependsOn.includes(x.name);
                            return <button key={x.id} onClick={() => update(s.id, { dependsOn: on ? s.dependsOn.filter((d) => d !== x.name) : [...s.dependsOn, x.name] })}
                              className={`rounded-full px-3 py-1 text-sm ${on ? "bg-cyan-500 font-semibold text-slate-950" : "border border-slate-700 text-slate-300"}`}>{on ? "✓ " : ""}{x.name}</button>;
                          })}
                        </div>
                      </div>
                    )}
                    <div className="flex flex-wrap gap-2 pt-1 text-sm">
                      <button className="rounded-lg border border-slate-700 px-3 py-1.5 hover:border-cyan-400" onClick={() => move(s.id, -1)} disabled={idx === 0}>↑ Move up</button>
                      <button className="rounded-lg border border-slate-700 px-3 py-1.5 hover:border-cyan-400" onClick={() => move(s.id, 1)} disabled={idx === services.length - 1}>↓ Move down</button>
                      <button className="rounded-lg border border-slate-700 px-3 py-1.5 hover:border-cyan-400" onClick={() => { const c = { ...s, id: Math.random().toString(36).slice(2), name: s.name + "-copy", hostPort: s.hostPort ? String(Number(s.hostPort) + 1) : "" }; setServices([...services, c]); }}>⧉ Duplicate</button>
                      <button className="rounded-lg border border-red-900 px-3 py-1.5 text-red-300 hover:bg-red-950" onClick={() => setServices(services.filter((x) => x.id !== s.id))}>🗑 Delete</button>
                    </div>
                  </div>
                )}
              </article>
            ))}
            {!services.length && <p className="rounded-2xl border border-dashed border-slate-700 p-6 text-center text-slate-400">No services yet — add one above or pick a template.</p>}
          </div>
        </section>

        {/* RIGHT: output */}
        <section className="space-y-6 lg:sticky lg:top-6 lg:self-start">
          {issues.length > 0 && (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
              <h2 className="font-bold">🔍 Checks</h2>
              <ul className="mt-2 space-y-1.5 text-sm">
                {issues.map((i, n) => <li key={n} className={i.level === "error" ? "text-red-300" : "text-amber-300"}>{i.level === "error" ? "⛔" : "⚠️"} {i.text}</li>)}
              </ul>
            </div>
          )}

          <div className="overflow-hidden rounded-2xl border border-slate-800">
            <div className="flex flex-wrap items-center gap-2 bg-slate-900 px-4 py-3">
              <span className="font-mono text-sm font-bold text-cyan-300">docker-compose.yml</span>
              <span className="flex-1" />
              <button onClick={() => copy("yaml", yaml)} className="rounded-lg bg-cyan-500 px-3 py-1.5 text-sm font-semibold text-slate-950 hover:bg-cyan-400">{copied === "yaml" ? "✓ Copied!" : "📋 Copy"}</button>
              <button onClick={() => download("docker-compose.yml", yaml)} className="rounded-lg border border-slate-600 px-3 py-1.5 text-sm hover:border-cyan-400">⬇ Download</button>
            </div>
            <pre className="max-h-[520px] overflow-auto bg-slate-950 p-4 font-mono text-[13px] leading-relaxed text-slate-200">{yaml}</pre>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-800">
            <div className="flex flex-wrap items-center gap-2 bg-slate-900 px-4 py-3">
              <span className="font-mono text-sm font-bold text-emerald-300">.env.example</span>
              <span className="flex-1" />
              <button onClick={() => copy("env", env)} className="rounded-lg bg-emerald-500 px-3 py-1.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400">{copied === "env" ? "✓ Copied!" : "📋 Copy"}</button>
              <button onClick={() => download(".env.example", env)} className="rounded-lg border border-slate-600 px-3 py-1.5 text-sm hover:border-emerald-400">⬇ Download</button>
            </div>
            <pre className="overflow-auto bg-slate-950 p-4 font-mono text-[13px] leading-relaxed text-slate-200">{env}</pre>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
            <h2 className="font-bold">⌨️ Run your stack</h2>
            <pre className="mt-3 overflow-auto rounded-xl bg-slate-950 p-4 font-mono text-[13px] leading-relaxed text-slate-200">{`cp .env.example .env   # fill in real secrets\ndocker compose up -d --build\ndocker compose ps\ndocker compose logs -f\ndocker compose down        # stop (keeps data)\ndocker compose down -v     # stop + delete volumes`}</pre>
            {exposed.length > 0 && (
              <>
                <h3 className="mt-4 font-semibold">🌍 Then open</h3>
                <ul className="mt-1 space-y-1 text-sm text-slate-300">
                  {exposed.map((s) => <li key={s.id}><code className="text-cyan-300">http://localhost:{s.hostPort}</code> — {s.name}</li>)}
                </ul>
              </>
            )}
            <button onClick={() => { setServices(defaultStack()); setProject("myapp"); setOpenId(""); }} className="mt-4 rounded-lg border border-slate-700 px-3 py-1.5 text-sm hover:border-red-400 hover:text-red-300">↺ Reset to template</button>
          </div>
        </section>
      </div>

      <footer className="border-t border-slate-800 py-8 text-center text-sm text-slate-500">
        Built by <a className="text-cyan-300 hover:underline" href="https://github.com/dilawarayaz" target="_blank" rel="noreferrer">Dilawar Ayaz</a> · Next.js + TypeScript + Tailwind · Your stack auto-saves in this browser only.
      </footer>
    </main>
  );
}
