#!/usr/bin/env python3
"""VelozaGo: lisenziyalı kataloq illüstrasiyalarının yerli hazırlanması.
Real satış şəkilləri kimi istifadə edilmir. API şifrələri yalnız environment-dən oxunur.
"""
import argparse, hashlib, io, json, os, re, sys
from pathlib import Path
from urllib.parse import urlparse
import requests
from PIL import Image, ImageOps
ROOT = Path(__file__).resolve().parent
LICENSES = {"pexels": "https://www.pexels.com/license/", "pixabay": "https://pixabay.com/service/license-summary/"}
HOSTS = {"pexels": {"images.pexels.com"}, "pixabay": {"cdn.pixabay.com", "pixabay.com"}}
MAX_BYTES = 20 * 1024 * 1024

def slug(text): return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")[:80] or "model"

def get_json(url, **kw):
    response = requests.get(url, timeout=(10, 40), **kw)
    if response.status_code != 200:
        raise RuntimeError(f"API xətası: HTTP {response.status_code}")
    return response.json()

def search(provider, query, limit):
    if provider == "pexels":
        key = os.environ["PEXELS_API_KEY"]
        data = get_json("https://api.pexels.com/v1/search", headers={"Authorization":key},
                        params={"query": query, "per_page": limit, "orientation":"landscape"})
        for p in data.get("photos", []):
            yield p["id"], p["src"]["large"], p["url"], p["photographer"], p.get("alt","")
    else:
        key = os.environ["PIXABAY_API_KEY"]
        data = get_json("https://pixabay.com/api/", params={"key":key,"q":query,"image_type":"photo",
                       "orientation":"horizontal","safesearch":"true","per_page":max(3,limit)})
        for p in data.get("hits", [])[:limit]:
            yield p["id"], p["largeImageURL"], p["pageURL"], p["user"], p.get("tags","")

def write_photo(provider, url, dest):
    parsed = urlparse(url)
    if parsed.scheme != "https" or parsed.hostname not in HOSTS[provider] or parsed.username or parsed.password:
        raise ValueError("API-nin media ünvanı icazəli deyil.")
    with requests.get(url, stream=True, allow_redirects=False, timeout=(10,45)) as res:
        if res.status_code != 200: raise RuntimeError(f"Media HTTP {res.status_code}")
        if int(res.headers.get("Content-Length", "0")) > MAX_BYTES: raise ValueError("Media həddi")
        data = bytearray()
        for chunk in res.iter_content(65536):
            data.extend(chunk)
            if len(data) > MAX_BYTES: raise ValueError("Media həddi")
    with Image.open(io.BytesIO(data)) as im:
        if im.format not in {"JPEG","PNG","WEBP"} or im.width*im.height > 40_000_000:
            raise ValueError("Şəkil formatı və ya ölçü")
        im = ImageOps.exif_transpose(im).convert("RGB")
        im.thumbnail((1800,1800))
        dest.parent.mkdir(parents=True, exist_ok=True)
        tmp = dest.with_suffix(".tmp")
        im.save(tmp, "WEBP", quality=85)
        tmp.replace(dest)
    return hashlib.sha256(dest.read_bytes()).hexdigest()

def download(args):
    plan = json.loads(args.plan.read_text(encoding="utf-8"))
    if not isinstance(plan,list) or not len(plan) <= 50: raise ValueError("1–50 model planı.")
    result = []
    seen = set()
    for row in plan[:args.models]:
        query = row["query"]
        try:
            for pid,url,page,author,caption in search(args.provider,query,args.per_model):
                pid = str(pid)
                if not pid.isdigit() or pid in seen: continue
                seen.add(pid)
                rk = "/".join(["catalog",slug(row["vehicle_category"]),slug(row["brand"]),
                               slug(row["model"]),args.provider+"-"+pid+".webp"])
                dest = args.out / rk
                sha = write_photo(args.provider,url,dest)
                result.append({**row,"provider":args.provider,"id":pid,"key":rk,"sha256":sha,
                               "source_page":page,"author":author,"caption":caption,
                               "license_url":LICENSES[args.provider],"reviewed":False,
                               "illustration_only":True})
        except (RuntimeError, ValueError, KeyError, requests.RequestException, OSError) as e:
            print(f"{query}: {type(e).__name__} (keçildi)",file=sys.stderr)
    (args.out / "manifest.json").write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding="utf-8")
    print(f"{len(result)} namizəd, {args.out / 'manifest.json'}")
    if not result: raise SystemExit(1)

def upload(args):
    import boto3
    manifest = json.loads((args.out/"manifest.json").read_text(encoding="utf-8"))
    client = boto3.client("s3",endpoint_url="https://"+os.environ["R2_ACCOUNT_ID"]+".r2.cloudflarestorage.com",
        aws_access_key_id=os.environ["R2_ACCESS_KEY_ID"],aws_secret_access_key=os.environ["R2_SECRET_ACCESS_KEY"],
        region_name="auto")
    bucket = os.environ.get("R2_BUCKET","avtovip-media")
    n = 0
    for row in manifest:
        if row.get("reviewed") is not True or row.get("illustration_only") is not True: continue
        key = row["key"]
        if not re.fullmatch(r"catalog/[a-z0-9-]+/[a-z0-9-]+/[a-z0-9-]+/(pexels|pixabay)-[0-9]+[.]webp",key):
            raise ValueError("Qovluq açarı yanlışdır")
        path = (args.out/key).resolve()
        if not path.is_relative_to(args.out.resolve()) or not path.is_file(): raise ValueError("Fayl yoxdur")
        if hashlib.sha256(path.read_bytes()).hexdigest() != row["sha256"]: raise ValueError("Fayl dəyişdirilib")
        client.upload_file(str(path),bucket,key,ExtraArgs={"ContentType":"image/webp"})
        n += 1
    print(f"{n} təsdiqli illüstrasiya R2-də catalog/ qovluğuna yükləndi. Elan bazasına yazılmadı.")

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("command",choices=["download","upload-reviewed"])
    parser.add_argument("--provider",choices=["pexels","pixabay"],default="pexels")
    parser.add_argument("--plan",type=Path,default=ROOT/"vg-search-plan.json")
    parser.add_argument("--out",type=Path,default=Path("vg-catalog-media"))
    parser.add_argument("--models",type=int,default=50,choices=range(1,51),metavar="1–50")
    parser.add_argument("--per-model",type=int,default=2,choices=range(1,4),metavar="1–3")
    args = parser.parse_args()
    args.out.mkdir(parents=True,exist_ok=True)
    try:
        if args.command=="download":
            if (args.out/"manifest.json").exists(): raise ValueError("Yeni --out qovluğu seçin; mövcud manifest qorunur.")
            download(args)
        else: upload(args)
    except KeyError as e: raise SystemExit(f"Environment dəyişəni yoxdur: {e.args[0]}")
    except (RuntimeError,ValueError,OSError) as e: raise SystemExit(str(e))
if __name__=="__main__": main()
