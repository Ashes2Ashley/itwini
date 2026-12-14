import json,subprocess,pathlib,hashlib,sys
NS="33f57500fb134150a31ff1ae0c038fd6"; ACCT="3d6c06df593089a953cc119dd6faf6be"
base=pathlib.Path.home()/"workspace/goals/separate-runehall-and-kodak-gp-aio-platforms"
html=(base/"files/runehall-kodakgp-max-2026-12-09/index.html").read_text(encoding="utf-8")
# line-boundary chunks <=30000 chars
chunks=[]; cur=""
for line in html.splitlines(True):
    if len(cur)+len(line)>30000 and cur: chunks.append(cur); cur=""
    cur+=line
if cur: chunks.append(cur)
assert "".join(chunks)==html
manifest={"bytes":len(html.encode()),"chars":len(html),"chunks":len(chunks),"sha256":hashlib.sha256(html.encode()).hexdigest(),"chunk_sha256":[hashlib.sha256(c.encode()).hexdigest() for c in chunks]}
(base/"hidden_files/runehall-max-deploy-2026-12-09/manifest.json").write_text(json.dumps(manifest,indent=2))
print(json.dumps(manifest))
def run(code):
    r=subprocess.run(["/opt/hatch/bin/cloudflare","execute","--arguments-json",json.dumps({"code":code,"truncate":False})],capture_output=True,text=True,timeout=600)
    print("rc",r.returncode); print(r.stdout[:4000]); print(r.stderr[:2000],file=sys.stderr)
    if r.returncode!=0: raise SystemExit("cloudflare call failed; outcome check required before retry")
    return r.stdout
# backup current count+chunks (read-only)
code=f"""async () => {{ const count=await cloudflare.request({{method:'GET',path:`/accounts/${{accountId}}/storage/kv/namespaces/{NS}/values/rh_count`}}); const n=parseInt(count.result||count,10); const parts=[]; for(let i=0;i<n;i++){{const v=await cloudflare.request({{method:'GET',path:`/accounts/${{accountId}}/storage/kv/namespaces/{NS}/values/rh${{String(i).padStart(2,'0')}}`}}); parts.push(typeof v==='string'?v:(v.result??v));}} return {{count:n,parts}}; }}"""
out=run(code)
# stdout may contain JSON envelope; save raw for audit without printing page
(base/"hidden_files/runehall-max-deploy-2026-12-09/backup-raw.json").write_text(out)
print("backup saved bytes",len(out))
# bulk write chunks only
for i,c in enumerate(chunks):
    code=f"async () => await cloudflare.request({{method:'PUT',path:`/accounts/${{accountId}}/storage/kv/namespaces/{NS}/values/rh{i:02d}`,body:{json.dumps(c)},contentType:'text/plain'}})"
    run(code); print("wrote chunk",i)
# readback verify hashes in JS (crypto subtle)
code=f"""async () => {{ const out=[]; for(let i=0;i<{len(chunks)};i++){{const v=await cloudflare.request({{method:'GET',path:`/accounts/${{accountId}}/storage/kv/namespaces/{NS}/values/rh${{String(i).padStart(2,'0')}}`}}); const s=typeof v==='string'?v:(v.result??v); const h=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)); out.push({{i,chars:s.length,sha256:[...new Uint8Array(h)].map(b=>b.toString(16).padStart(2,'0')).join('')}});}} return out; }}"""
out=run(code)
for h in manifest["chunk_sha256"]:
    if h not in out: raise SystemExit("readback hash missing "+h)
print("readback hashes verified")
# rh_count last
code=f"async () => await cloudflare.request({{method:'PUT',path:`/accounts/${{accountId}}/storage/kv/namespaces/{NS}/values/rh_count`,body:'{len(chunks)}',contentType:'text/plain'}})"
run(code)
print("DEPLOYED chunks",len(chunks))
