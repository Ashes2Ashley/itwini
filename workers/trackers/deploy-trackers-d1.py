import json, subprocess, pathlib

base = pathlib.Path.home() / "workspace/tracker-deploy"
jobs = [
    ("kodakgp-tracker", base / "kodakgp/worker-d1.js", "6f6ed3de7ecf4da0a641d99e90d802c5"),
    ("cloutscape-tracker", base / "cloutscape/worker-d1.js", "a90b5f0e05164b3287123bbd1a11cc36"),
]

parts = ["async () => {", "  const out = {};"]
for name, path, kv_id in jobs:
    code = path.read_text(encoding="utf-8")
    print(f"{name}: {len(code)} chars", flush=True)
    parts.append(f"  {{ const code = {json.dumps(code)};")
    parts.append(
        '    const metadata = { main_module: "worker.js", compatibility_date: "2026-12-02", bindings: ['
        f'{{ type: "kv_namespace", name: "LOGS", namespace_id: "{kv_id}" }},'
        '{ type: "d1", name: "DB", id: "54b35665-98e8-4e13-ab01-7d018966bf08" }'
        "] };"
    )
    parts.append("    const form = new FormData();")
    parts.append('    form.append("metadata", new Blob([JSON.stringify(metadata)], { type: "application/json" }));')
    parts.append('    form.append("worker.js", new Blob([code], { type: "application/javascript+module" }), "worker.js");')
    parts.append(f'    const r = await cloudflare.request({{ method: "PUT", path: `/accounts/${{accountId}}/workers/scripts/{name}`, body: form }});')
    parts.append(f'    out["{name}"] = {{ modified: r.result && r.result.modified_on, handlers: r.result && r.result.handlers }}; }}')
parts.append("  return out;")
parts.append("}")

args = {"code": "\n".join(parts)}
result = subprocess.run(
    ["/opt/hatch/bin/cloudflare", "execute", "--arguments-json", json.dumps(args)],
    capture_output=True, text=True, timeout=300,
)
print("STDOUT:", result.stdout[:8000])
print("STDERR:", result.stderr[:4000])
print("returncode:", result.returncode)
