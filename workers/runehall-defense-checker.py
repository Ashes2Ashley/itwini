#!/usr/bin/env python3
import socket
import ssl
import sys
import urllib.request
import urllib.error
from datetime import datetime, timezone

TIMEOUT = 8
UA = "RuneHallDefenseChecker/1.0 (owner read-only check)"

WEB_HOSTS = [
    "runehall.com",
    "www.runehall.com",
    "rh420.xyz",
    "lootwave.com",
    "v2.rh420.xyz",
]

API_HOSTS = [
    "api.runehall.com",
    "api.rh420.xyz",
    "api.lootwave.com",
    "wss.runehall.com",
    "ws.rh420.xyz",
    "wss.lootwave.com",
]

HARDENED_HEADERS = [
    "content-security-policy",
    "cross-origin-embedder-policy",
    "cross-origin-opener-policy",
    "cross-origin-resource-policy",
    "permissions-policy",
    "referrer-policy",
    "x-frame-options",
    "x-content-type-options",
    "cf-mitigated",
]


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    try:
        with urllib.request.urlopen(req, timeout=TIMEOUT) as resp:
            body = resp.read(4096).decode("utf-8", "ignore")
            return resp.status, dict(resp.headers), body
    except urllib.error.HTTPError as e:
        try:
            body = e.read(4096).decode("utf-8", "ignore")
        except Exception:
            body = ""
        return e.code, dict(e.headers), body
    except Exception as e:
        return None, {}, "ERROR: %s" % e


def cert_days_left(host):
    try:
        ctx = ssl.create_default_context()
        with socket.create_connection((host, 443), timeout=TIMEOUT) as sock:
            with ctx.wrap_socket(sock, server_hostname=host) as ssock:
                cert = ssock.getpeercert()
        exp = datetime.strptime(cert["notAfter"], "%b %d %H:%M:%S %Y %Z")
        exp = exp.replace(tzinfo=timezone.utc)
        return (exp - datetime.now(timezone.utc)).days
    except Exception:
        return None


def check_web(host):
    print("== %s ==" % host)
    status, headers, body = fetch("https://" + host + "/")
    if status is None:
        print("  could not reach: %s" % body)
        return
    challenged = status == 403 and ("Just a moment" in body or "cf-challenge" in body.lower())
    print("  status: %s%s" % (status, "  (Cloudflare challenge)" if challenged else "  (NO challenge — front door is open)"))
    lowered = {k.lower(): v for k, v in headers.items()}
    missing = [h for h in HARDENED_HEADERS if h not in lowered]
    if missing:
        print("  missing headers: %s" % ", ".join(missing))
    else:
        print("  headers: full hardened set present")
    days = cert_days_left(host)
    if days is None:
        print("  cert: could not verify by handshake")
    elif days < 0:
        print("  cert: EXPIRED %d days ago" % abs(days))
    elif days <= 30:
        print("  cert: expires in %d days — renew soon" % days)
    else:
        print("  cert: ok, %d days left" % days)


def check_api(host):
    print("== %s ==" % host)
    status, headers, body = fetch("https://" + host + "/")
    if status is None:
        print("  could not reach: %s" % body)
        return
    challenged = status == 403 and ("Just a moment" in body or "cf-challenge" in body.lower())
    lowered = {k.lower(): v for k, v in headers.items()}
    sets_cookie = "set-cookie" in lowered
    print("  status: %s%s" % (status, "  (Cloudflare challenge)" if challenged else "  (NO challenge)"))
    if status == 200 and sets_cookie:
        print("  FLAG: answers unauthenticated AND hands out session cookies")
    elif status == 200:
        print("  answers unauthenticated (200), no session cookie seen")
    elif status == 403:
        print("  blocked by challenge — good")
    else:
        print("  body snippet: %s" % body[:120].replace("\n", " "))


def main():
    print("RuneHall estate defensive check — read-only, %s"
          % datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC"))
    print()
    print("-- front doors --")
    for host in WEB_HOSTS:
        check_web(host)
    print()
    print("-- APIs / sockets --")
    for host in API_HOSTS:
        check_api(host)
    print()
    print("Done. Anything marked NO challenge / FLAG is the same gap from the Dec 1 reports.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
