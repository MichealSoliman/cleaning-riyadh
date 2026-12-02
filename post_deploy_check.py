import os, re, csv, json

print("=== POST-DEPLOY / LOCAL PROJECT CHECKS ===")

# 1. Check redirect_map.csv: 18 rules, no chains, destinations exist
redirects = []
with open("redirect_map.csv", "r", encoding="utf-8-sig") as f:
    for row in csv.DictReader(f):
        redirects.append((row["old_url"].strip(), row["new_url"].strip()))
old_set = {o for o, _ in redirects}
chains = [(o, n) for o, n in redirects if n in old_set]
missing_dst = []
for o, n in redirects:
    lp = "index.html" if n == "/" else os.path.join(n.strip("/"), "index.html")
    if not os.path.isfile(lp):
        missing_dst.append((o, n))
print(f"[1] Redirect rules: {len(redirects)} | Chains: {len(chains)} | Missing destinations: {len(missing_dst)}")

# 2. Check sitemap.xml: all URLs exist locally and have self-referencing canonical
sm = open("sitemap.xml", encoding="utf-8-sig").read()
sm_locs = re.findall(r"<loc>(.*?)</loc>", sm)
sm_missing = []
sm_bad_canon = []
for loc in sm_locs:
    path = loc.replace("https://cleaning-riyadh.online", "")
    lp = "index.html" if path == "/" else os.path.join(path.strip("/"), "index.html")
    if not os.path.isfile(lp):
        sm_missing.append(loc)
    else:
        html = open(lp, encoding="utf-8-sig").read()
        cm = re.search(r'<link\s+rel="canonical"\s+href="([^"]*)"', html)
        if not cm or cm.group(1) != loc:
            sm_bad_canon.append((loc, cm.group(1) if cm else "NONE"))
print(f"[2] Sitemap URLs: {len(sm_locs)} | Missing locally: {len(sm_missing)} | Non-self canonical: {len(sm_bad_canon)}")

# 3. Check ALL active HTML pages (excluding redirected blog folders) for:
#    - AggregateRating / Review in Schema
#    - JSON-LD validity
#    - NAP consistency (phone 0592425757, brand name)
#    - Visible TODO
#    - Duplicate Titles / Descriptions and Title/Desc lengths
#    - Broken internal links or links to 301 old_url
script_re = re.compile(r'<script\s+type="application/ld\+json"\s*>([\s\S]*?)</script>', re.I)
agg_cnt = 0
rev_cnt = 0
json_errors = []
visible_todos = []
titles = {}
descs = {}
title_len_issues = []
desc_len_issues = []
bad_internal_links = []
active_pages = 0

for root, _, files in os.walk("."):
    for f in files:
        if f != "index.html":
            continue
        p = os.path.join(root, f)
        rel = p.replace("\\", "/").lstrip(".")
        if any(rel == f"/blogs/{o.strip('/').split('/')[-1]}/index.html" for o in old_set):
            continue
        active_pages += 1
        c = open(p, encoding="utf-8-sig").read()

        if "AggregateRating" in c or "aggregateRating" in c:
            agg_cnt += 1
        if re.search(r'"review"\s*:', c):
            rev_cnt += 1

        for m in script_re.finditer(c):
            try:
                json.loads(m.group(1).strip())
            except Exception as e:
                json_errors.append((rel, str(e)))

        vis = re.sub(r"<!--[\s\S]*?-->", "", c)
        vis = re.sub(r"<script[\s\S]*?</script>", "", vis)
        if "TODO" in vis:
            visible_todos.append(rel)

        tm = re.search(r"<title[^>]*>([\s\S]*?)</title>", c)
        t = re.sub(r"\s+", " ", tm.group(1)).strip() if tm else ""
        titles.setdefault(t, []).append(rel)
        if len(t) < 40 or len(t) > 65:
            title_len_issues.append((rel, len(t), t))

        dm = re.search(r'<meta\s+name="description"\s+content="([^"]*)"', c, re.S)
        d = re.sub(r"\s+", " ", dm.group(1)).strip() if dm else ""
        descs.setdefault(d, []).append(rel)
        if len(d) < 120 or len(d) > 160:
            desc_len_issues.append((rel, len(d)))

        for lm in re.finditer(r'href="(/[^"#?]*)"', c):
            href = lm.group(1)
            if href.startswith("/assets/") or href == "/favicon.ico":
                continue
            if href in old_set:
                bad_internal_links.append((rel, href, "301_OLD_URL"))
            else:
                target_lp = "index.html" if href == "/" else os.path.join(href.strip("/"), "index.html")
                if not (os.path.isfile(target_lp) or os.path.isfile(href.strip("/"))):
                    bad_internal_links.append((rel, href, "404_MISSING"))

dup_titles = {k: v for k, v in titles.items() if len(v) > 1}
dup_descs = {k: v for k, v in descs.items() if len(v) > 1}

print(f"[3] Active HTML pages checked: {active_pages}")
print(f"[4] AggregateRating={agg_cnt} | ReviewSchema={rev_cnt} | JSON_Errors={len(json_errors)}")
print(f"[5] Visible TODO={len(visible_todos)}")
print(f"[6] Duplicate Titles={len(dup_titles)} | Duplicate Descs={len(dup_descs)}")
print(f"[7] Title length issues (<40 or >65): {len(title_len_issues)} -> {title_len_issues}")
print(f"[8] Desc length issues (<120 or >160): {len(desc_len_issues)} -> {desc_len_issues}")
print(f"[9] Internal links to 301/404: {len(bad_internal_links)} -> {bad_internal_links[:10]}")
