"""One-time media preparation for the Devansh Creative Arts website.

Pulls real photographs, film stills, logos and reels from the earlier project
folders next to this one, resizes them for the web, and writes a .jpg plus a
.webp copy of each into src/assets/img/. The build script automatically serves
the .webp when it finds one beside the .jpg.

Re-run only if the source folders change:  python tools/prepare-media.py
To optimise a NEW photo you have dropped into src/assets/img/, run:
    python tools/prepare-media.py --optimise src/assets/img/path/to/photo.jpg
"""
import os, subprocess, sys
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.dirname(HERE)
ROOT = os.path.dirname(SITE)
IMG = os.path.join(SITE, "src", "assets", "img")
VID = os.path.join(SITE, "src", "assets", "video")


def save(im, rel, max_w=1600, q=80):
    out = os.path.join(IMG, rel)
    os.makedirs(os.path.dirname(out), exist_ok=True)
    im = im.convert("RGB")
    if im.width > max_w:
        im = im.resize((max_w, round(im.height * max_w / im.width)), Image.LANCZOS)
    im.save(out, "JPEG", quality=q, optimize=True, progressive=True)
    im.save(os.path.splitext(out)[0] + ".webp", "WEBP", quality=q - 4, method=6)
    print(f"{rel:55s} {im.width}x{im.height}  {os.path.getsize(out)//1024} KB jpg")


def photo(src, rel, max_w=1600, crop=None):
    im = Image.open(os.path.join(ROOT, src))
    if crop:
        im = im.crop(crop)
    save(im, rel, max_w)


def frame(video, t, rel):
    """Grab one frame from a 9:16 reel, cropping off the title and blur bars."""
    tmp = os.path.join(IMG, "_frame.png")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(t), "-i", os.path.join(ROOT, video),
                    "-frames:v", "1", "-vf", "crop=720:880:0:195", tmp], check=True)
    save(Image.open(tmp), rel, 900, q=84)
    os.remove(tmp)


def krishnayan_poster():
    w, h = 1200, 1500
    bg = Image.new("RGB", (w, h), (8, 14, 30))
    glow = Image.new("L", (w, h), 0)
    ImageDraw.Draw(glow).ellipse((120, 150, w - 120, h - 350), fill=150)
    glow = glow.filter(ImageFilter.GaussianBlur(220))
    bg = Image.composite(Image.new("RGB", (w, h), (28, 56, 120)), bg, glow)
    art = Image.open(os.path.join(ROOT, "assets/img/logo-full.png")).convert("RGBA")
    tw = int(w * 0.62)
    art = art.resize((tw, round(art.height * tw / art.width)), Image.LANCZOS)
    bg.paste(art, ((w - tw) // 2, (h - art.height) // 2), art)
    save(bg, "shows/krishnayan/poster.jpg", 1200, q=86)


def reel(src, rel):
    out = os.path.join(VID, rel)
    os.makedirs(os.path.dirname(out), exist_ok=True)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", os.path.join(ROOT, src),
                    "-vf", "scale=540:-2", "-c:v", "libx264", "-crf", "29", "-preset", "slow",
                    "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "96k", "-movflags", "+faststart", out], check=True)
    print(f"{rel:55s} {os.path.getsize(out)//1024} KB mp4")


def main():
    if len(sys.argv) == 3 and sys.argv[1] == "--optimise":
        p = os.path.abspath(sys.argv[2])
        save(Image.open(p), os.path.relpath(p, IMG))
        return

    J = "journey-of-sindhis/assets/img/"
    D = "devansh-entertainment/assets/img/"
    B = "bhajan-clubbing/public/"

    # Brand
    os.makedirs(os.path.join(IMG, "brand"), exist_ok=True)
    Image.open(os.path.join(ROOT, D + "devansh-logo.png")).save(os.path.join(IMG, "brand", "devansh-logo.png"), optimize=True)
    fav = Image.open(os.path.join(ROOT, D + "favicon.png")).convert("RGBA")
    tile = Image.new("RGBA", fav.size, (11, 18, 32, 255)); tile.alpha_composite(fav)
    tile.resize((180, 180), Image.LANCZOS).save(os.path.join(IMG, "brand", "favicon.png"), optimize=True)

    # Home + About
    photo(J + "perform-bhopal.jpg", "home/hero.jpg")
    photo(J + "gallery-8.jpg", "home/audience.jpg", 1200)
    photo(B + "images/presenter-mohit-shewani.jpg", "about/mohit-shewani.jpg", 1000, crop=(0, 0, 1000, 1090))
    photo(J + "perform-mumbai.jpg", "about/mohit-on-stage.jpg", 1200)
    photo(J + "gallery-1.jpg", "about/audience.jpg", 1200)

    # Journey of Sindhis
    photo(J + "concept-struggles.jpg", "shows/journey-of-sindhis/poster.jpg", 1400)
    photo(J + "perform-mumbai.jpg", "shows/journey-of-sindhis/narration.jpg", 1200)
    photo(J + "concept-independence.jpg", "shows/journey-of-sindhis/stage-wide.jpg", 1400)
    photo(J + "tabla-closeup.jpg", "shows/journey-of-sindhis/tabla.jpg", 1200)
    photo(J + "concept-youth.jpg", "shows/journey-of-sindhis/band.jpg", 1200)
    photo(J + "perform-chandarpur.jpg", "shows/journey-of-sindhis/archive-screen.jpg", 1400)
    photo(J + "gallery-8.jpg", "shows/journey-of-sindhis/audience.jpg", 1200)
    photo(J + "story-intro.jpg", "shows/journey-of-sindhis/auditorium.jpg", 1120)

    # Krishnayan
    krishnayan_poster()

    # Bhajan Clubbing (frames taken from the two reels)
    r1, r2 = B + "videos/reel-1.mp4", B + "videos/reel-2.mp4"
    frame(r2, 23.6, "shows/bhajan-clubbing/poster.jpg")
    frame(r2, 15.0, "shows/bhajan-clubbing/crowd.jpg")
    frame(r2, 26.2, "shows/bhajan-clubbing/singers.jpg")
    frame(r2, 36.6, "shows/bhajan-clubbing/stage.jpg")
    frame(r2, 18.4, "shows/bhajan-clubbing/flute.jpg")
    frame(r1, 33.5, "shows/bhajan-clubbing/vocalist.jpg")
    frame(r1, 37.2, "shows/bhajan-clubbing/mohit.jpg")
    frame(r1, 0.6, "shows/bhajan-clubbing/reel-1-poster.jpg")
    frame(r2, 1.0, "shows/bhajan-clubbing/reel-2-poster.jpg")
    reel(r1, "bhajan-clubbing-reel-1.mp4")
    reel(r2, "bhajan-clubbing-reel-2.mp4")

    # AI film stills
    for src, name in [
        ("partition-01-flag.jpg", "partition-it-begins"),
        ("partition-02-dadaji.jpg", "partition-dadajis-flashback"),
        ("partition-03-voyage.jpg", "partition-the-dark-voyage"),
        ("partition-04-comeback.jpg", "partition-the-comeback"),
        ("janmashtami.jpg", "janmashtami"),
        ("ganesh-chaturthi.jpg", "ganesh-chaturthi"),
        ("janme-hai-ram.jpg", "janme-hai-ram"),
        ("ma-song.jpg", "ma"),
        ("sacho-satram-rakhi.jpg", "sacho-satram-rakhi"),
    ]:
        photo(D + src, f"work/{name}.jpg", 1200)


if __name__ == "__main__":
    main()
