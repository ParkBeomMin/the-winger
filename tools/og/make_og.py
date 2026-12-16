# 언어별 링크 미리보기 그림(1200x630) 만들기: 경기장 + 두 라이벌 그림 위에 그 언어 글자를 얹어요.
# 사용: python3 tools/og/make_og.py <글꼴 폴더>   → assets/og-en.jpg, og-zh.jpg, og-ja.jpg
# 한국어 og.jpg는 원본 그대로 둬요. 글꼴: Jua, M PLUS Rounded 1c, ZCOOL KuaiLe, Gowun Dodum (모두 OFL, google/fonts)
import sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter

W, H = 1200, 630
FD = sys.argv[1].rstrip("/") + "/"
GREEN, RED, WHITE, YELLOW = (110, 231, 160), (255, 122, 122), (255, 255, 255), (255, 228, 90)

LANGS = {
    "en": dict(title="The Winger 2", sub=": Rival", l1="Grow up alongside your destined rival",
               l2="Youth → Pro → Ballon d'Or. Play in your browser",
               ft="Jua-Regular.ttf", fb="Jua-Regular.ttf", ts=104, ss=74, bs=30),
    "zh": dict(title="边锋2", sub="宿敌", l1="与命中注定的宿敌一起成长的足球人生",
               l2="青训 → 职业 → 金球奖，浏览器直接玩",
               ft="ZCOOLKuaiLe-Regular.ttf", fb="ZCOOLKuaiLe-Regular.ttf", ts=118, ss=80, bs=32),
    "ja": dict(title="ザ・ウインガー2", sub="〜ライバル〜", l1="運命のライバルと共に歩むサッカー人生",
               l2="ユース → プロ → バロンドール、ブラウザですぐ遊べる",
               ft="MPLUSRounded1c-ExtraBold.ttf", fb="MPLUSRounded1c-Bold.ttf", ts=92, ss=70, bs=30),
}


def base():
    st = Image.open("assets/stadium.webp").convert("RGB")
    s = max(W / st.width, H / st.height)
    st = st.resize((round(st.width * s), round(st.height * s)), Image.LANCZOS)
    st = st.crop(((st.width - W) // 2, (st.height - H) // 2, (st.width - W) // 2 + W, (st.height - H) // 2 + H))
    st = st.filter(ImageFilter.GaussianBlur(2))
    # 두 라이벌: title.webp(900x1200)에서 선수 부분을 잘라 오른쪽에
    tt = Image.open("assets/title.webp").convert("RGB")
    crop = tt.crop((150, 340, 750, 1200))  # 600x860
    sc = 700 / crop.height
    crop = crop.resize((round(crop.width * sc), 700), Image.LANCZOS)
    x0 = W - crop.width + 20
    mask = Image.new("L", crop.size, 255)
    md = ImageDraw.Draw(mask)
    fe = 90
    for i in range(fe):  # 왼쪽·오른쪽 가장자리를 부드럽게
        a = int(255 * i / fe)
        md.line([(i, 0), (i, crop.height)], fill=a)
        md.line([(crop.width - 1 - i, 0), (crop.width - 1 - i, crop.height)], fill=a)
    st.paste(crop, (x0, -10), mask)
    # 글자 쪽 어둡게
    shade = Image.new("L", (W, H), 0)
    sd = ImageDraw.Draw(shade)
    for x in range(W):
        a = 170 if x < 520 else max(0, int(170 * (1 - (x - 520) / 260)))
        sd.line([(x, 0), (x, H)], fill=a)
    st = Image.composite(Image.new("RGB", (W, H), (6, 22, 14)), st, shade)
    return st


FALLBACK = "→"  # Jua·ZCOOL에 없는 글자는 M PLUS로


def text(d, xy, s, font, fill, stroke=4):
    x, y = xy
    fb = ImageFont.truetype(FD + "MPLUSRounded1c-Bold.ttf", int(font.size * 0.95))
    asc = font.getmetrics()[0]
    for ch in s:
        f = fb if ch in FALLBACK else font
        dy = asc - f.getmetrics()[0] if f is fb else 0
        d.text((x, y + dy), ch, font=f, fill=fill, stroke_width=stroke, stroke_fill=(8, 24, 16))
        x += f.getlength(ch)


def fit(s, path, size, maxw):
    while True:
        f = ImageFont.truetype(path, size)
        if f.getlength(s) <= maxw or size < 14:
            return f
        size -= 2


for lang, c in LANGS.items():
    im = base()
    d = ImageDraw.Draw(im)
    ft = fit(c["title"], FD + c["ft"], c["ts"], 640)
    text(d, (72, 150), c["title"], ft, GREEN, 5)
    fs = ImageFont.truetype(FD + c["ft"], c["ss"])
    text(d, (78, 150 + int(c["ts"] * 1.25)), c["sub"], fs, RED, 4)
    f1 = fit(c["l1"], FD + c["fb"], c["bs"], 640)
    f2 = fit(c["l2"], FD + c["fb"], c["bs"] - 4, 640)
    text(d, (80, 400), c["l1"], f1, WHITE, 3)
    text(d, (80, 452), c["l2"], f2, YELLOW, 3)
    im.save(f"assets/og-{lang}.jpg", quality=86, optimize=True, progressive=True)
    print("wrote", f"assets/og-{lang}.jpg")
