import cv2, numpy as np, av
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from fractions import Fraction
import math, json, os

# Paths
RAW_VIDEO_PATH = "/Volumes/Storage/reels/raw footage/repo.m4v"
OUTPUT_PATH = "/Volumes/Storage/reels/Export/ai_seo_agents_style_matched_reel.mp4"
TIMESTAMPS_PATH = "/tmp/word_timestamps.json"

WIDTH, HEIGHT = 1080, 1920
FPS = Fraction(30000, 1001)

# Large, Ultra-Readable Mobile Fonts (No small text!)
FONT_HERO = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial Bold.ttf", 64)
FONT_TITLE = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial Bold.ttf", 48)
FONT_HEADING = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial Bold.ttf", 40)
FONT_SUB = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial Bold.ttf", 34)
FONT_REG = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial.ttf", 30)
FONT_MONO = ImageFont.truetype("/System/Library/Fonts/Supplemental/Courier New.ttf", 26)
FONT_CAPTION = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial Bold.ttf", 40)

# Colors matching style reference
COL_BG = (248, 249, 251)         # Clean soft off-white
COL_WHITE = (255, 255, 255)
COL_DARK = (20, 24, 35)           # Deep charcoal black
COL_GRAY = (110, 118, 135)
COL_BORDER = (230, 234, 240)
COL_BLUE = (37, 99, 235)          # Royal Blue (#2563EB)
COL_ORANGE = (255, 91, 34)        # Claude / Ahrefs Orange
COL_GREEN = (16, 185, 129)        # Mint Green (#10B981)
COL_PURPLE = (147, 51, 234)
COL_CYAN = (6, 182, 212)
COL_YELLOW = (245, 158, 11)

# Load Word Timestamps
with open(TIMESTAMPS_PATH) as f:
    ts_data = json.load(f)

word_list = []
word_fixes = {
    "hitagre": "handle",
    "rep": "repos",
    "geosue": "GEO SEO",
    "dev2's": "DevTools",
    "tms": "Direct",
    "center": "Message"
}

for s in ts_data['segments']:
    for w in s['words']:
        raw_w = w['word'].strip().strip('.,!?\"')
        clean_w = word_fixes.get(raw_w.lower(), raw_w)
        if clean_w:
            word_list.append({
                'word': clean_w,
                'start': w['start'],
                'end': w['end']
            })

def get_active_word(t_sec):
    for item in word_list:
        if item['start'] <= t_sec <= item['end']:
            return item['word']
    return None

# Drawing Helpers
_shadow_cache = {}
def draw_card_with_shadow(draw, base_img, bbox, radius=36, fill=COL_WHITE, outline=COL_BORDER, shadow_blur=28):
    x1, y1, x2, y2 = bbox
    w, h = x2 - x1, y2 - y1
    key = (w, h, radius, shadow_blur)
    if key not in _shadow_cache:
        pad = shadow_blur * 2
        sm = Image.new("RGBA", (w + pad * 2, h + pad * 2), (0, 0, 0, 0))
        sd = ImageDraw.Draw(sm)
        sd.rounded_rectangle([pad, pad + 16, pad + w, pad + h + 16], radius=radius, fill=(0, 0, 0, 42))
        _shadow_cache[key] = (sm.filter(ImageFilter.GaussianBlur(shadow_blur)), pad)
    
    shadow_img, pad = _shadow_cache[key]
    base_img.paste(shadow_img, (x1 - pad, y1 - pad), shadow_img)
    draw.rounded_rectangle(bbox, radius=radius, fill=fill, outline=outline, width=3)

def draw_squircle_icon(draw, center_x, center_y, size, bg_color, symbol="a"):
    half = size // 2
    x1, y1, x2, y2 = center_x - half, center_y - half, center_x + half, center_y + half
    draw.rounded_rectangle([x1 + 4, y1 + 8, x2 + 4, y2 + 8], radius=size//3, fill=(0, 0, 0, 38))
    draw.rounded_rectangle([x1, y1, x2, y2], radius=size//3, fill=bg_color)
    draw.rounded_rectangle([x1 + 4, y1 + 4, x2 - 4, y1 + size//3], radius=size//4, fill=(255, 255, 255, 45))
    sym_font = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial Bold.ttf", int(size * 0.54))
    bbox = sym_font.getbbox(symbol)
    sw, sh = bbox[2] - bbox[0], bbox[3] - bbox[1]
    draw.text((center_x - sw//2, center_y - sh//2 - 4), symbol, fill=COL_WHITE, font=sym_font)

def draw_mouse_cursor(draw, x, y, scale=1.3, is_clicking=False):
    pts = [(0, 0), (0, 26), (7, 20), (13, 31), (18, 28), (12, 18), (20, 18)]
    if is_clicking:
        scale *= 0.88
    pts_scaled = [(x + px * scale, y + py * scale) for px, py in pts]
    pts_shadow = [(px + 4, py + 6) for px, py in pts_scaled]
    draw.polygon(pts_shadow, fill=(0, 0, 0, 48))
    draw.polygon(pts_scaled, fill=(65, 70, 80), outline=(255, 255, 255))

def draw_kinetic_caption_box(draw, word, center_x=WIDTH//2, center_y=1750):
    if not word:
        return
    word_text = word.strip().lower()
    bbox = FONT_CAPTION.getbbox(word_text)
    tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
    pad_x, pad_y = 36, 16
    bx1 = center_x - tw // 2 - pad_x
    by1 = center_y - th // 2 - pad_y
    bx2 = center_x + tw // 2 + pad_x
    by2 = center_y + th // 2 + pad_y
    draw.rounded_rectangle([bx1 + 2, by1 + 5, bx2 + 2, by2 + 5], radius=14, fill=(0, 0, 0, 45))
    draw.rounded_rectangle([bx1, by1, bx2, by2], radius=14, fill=COL_BLUE)
    draw.text((center_x - tw//2, by1 + pad_y - 2), word_text, fill=COL_WHITE, font=FONT_CAPTION)

# Open Video Capture
cap_raw = cv2.VideoCapture(RAW_VIDEO_PATH)
total_raw_frames = int(cap_raw.get(cv2.CAP_PROP_FRAME_COUNT))

print(f"🎬 Starting Render: {total_raw_frames} frames (No distortion, large text, clear face)")

# Setup PyAV Output
os.makedirs(os.path.dirname(OUTPUT_PATH), exist_ok=True)
out_container = av.open(OUTPUT_PATH, mode="w")
v_out = out_container.add_stream("libx264", rate=FPS)
v_out.width = WIDTH
v_out.height = HEIGHT
v_out.pix_fmt = "yuv420p"
v_out.options = {"crf": "18", "preset": "fast"}

in_audio_container = av.open(RAW_VIDEO_PATH)
in_audio_stream = next(s for s in in_audio_container.streams if s.type == "audio")
a_out = out_container.add_stream("aac", rate=in_audio_stream.rate)
a_out.layout = "stereo"

frame_idx = 0

while True:
    ret, raw_bgr = cap_raw.read()
    if not ret:
        break
    
    t_sec = float(frame_idx) / 29.97
    active_word = get_active_word(t_sec)
    
    raw_rgb = cv2.cvtColor(raw_bgr, cv2.COLOR_BGR2RGB)
    raw_pil = Image.fromarray(raw_rgb)
    
    img = Image.new("RGB", (WIDTH, HEIGHT), COL_BG)
    draw = ImageDraw.Draw(img)
    
    # =========================================================================
    # SCENE 1: HOOK (0.00s -> 5.50s) — FULL SCREEN CREATOR (UNSTRETCHED)
    # =========================================================================
    if t_sec < 5.50:
        # Aspect-ratio preserving punch-zoom at t >= 2.3s
        if t_sec >= 2.30:
            zoom = 1.15
            zw, zh = int(WIDTH / zoom), int(HEIGHT / zoom)
            zx = (WIDTH - zw) // 2
            zy = int((HEIGHT - zh) * 0.25)
            creator_frame = raw_pil.crop((zx, zy, zx + zw, zy + zh)).resize((WIDTH, HEIGHT), Image.BICUBIC)
        else:
            creator_frame = raw_pil
            
        img.paste(creator_frame, (0, 0))
        
        # Top Hook Pill (y = 80 to 165) - Safe above face
        title_main = "The 4 Essential Repos for "
        title_accent = "AI SEO"
        b1 = FONT_HEADING.getbbox(title_main)
        b2 = FONT_HEADING.getbbox(title_accent)
        w1, w2 = b1[2] - b1[0], b2[2] - b2[0]
        tot_w = w1 + w2 + 90
        bx1 = (WIDTH - tot_w) // 2
        bx2 = bx1 + tot_w
        draw.rounded_rectangle([bx1 + 2, 84, bx2 + 2, 170], radius=42, fill=(0, 0, 0, 40))
        draw.rounded_rectangle([bx1, 80, bx2, 166], radius=42, fill=COL_WHITE, outline=COL_BORDER, width=2)
        draw.text((bx1 + 45, 102), title_main, fill=COL_DARK, font=FONT_HEADING)
        draw.text((bx1 + 45 + w1, 102), title_accent, fill=COL_ORANGE, font=FONT_HEADING)
        
        # Kinetic Subtitle Box at bottom safe chest area
        draw_kinetic_caption_box(draw, active_word or "repos", center_y=1680)

    # =========================================================================
    # SCENE 2: REPO CHECKLIST + SPLIT SCREEN (5.50s -> 8.80s)
    # =========================================================================
    elif t_sec < 8.80:
        # Scale creator proportionally by 0.88x (scale_x == scale_y, zero stretching)
        # Shift down to cy = 680 so his head starts at y = 1060, leaving 130px clearance below card
        scale = 0.88
        new_w, new_h = int(WIDTH * scale), int(HEIGHT * scale)
        creator_resized = raw_pil.resize((new_w, new_h), Image.BICUBIC)
        cx = (WIDTH - new_w) // 2
        img.paste(creator_resized, (cx, 680))
        
        # Upper Checklist Card (y = 70 to 930)
        draw_card_with_shadow(draw, img, [70, 70, WIDTH - 70, 930], radius=34)
        
        # Header + 1/4 counter
        draw.text((120, 115), "AI SEO Repos", fill=COL_DARK, font=FONT_TITLE)
        is_ticked = (t_sec >= 7.20)
        tag_text = "1/4" if is_ticked else "0/4"
        tag_cx, tag_cy = WIDTH - 160, 140
        draw.ellipse([tag_cx - 44, tag_cy - 44, tag_cx + 44, tag_cy + 44], fill=COL_BLUE)
        tb = FONT_SUB.getbbox(tag_text)
        draw.text((tag_cx - (tb[2]-tb[0])//2, tag_cy - (tb[3]-tb[1])//2 - 2), tag_text, fill=COL_WHITE, font=FONT_SUB)
        draw.line([120, 200, WIDTH - 120, 200], fill=COL_BORDER, width=2)
        
        items = [
            ("1. Claude SEO", "Complete Audit & Speed", is_ticked),
            ("2. GEO SEO Claude", "AI Overviews Citations", False),
            ("3. DevTools MCP", "In-Browser DOM & Render", False),
            ("4. Search Console MCP", "Hidden Keyword Mining", False)
        ]
        for idx, (title, sub, checked) in enumerate(items):
            iy = 230 + idx * 155
            row_bg = (240, 244, 255) if checked else COL_WHITE
            row_border = COL_BLUE if checked else COL_BORDER
            draw.rounded_rectangle([110, iy, WIDTH - 110, iy + 130], radius=18, fill=row_bg, outline=row_border, width=2)
            
            cb_x, cb_y = 145, iy + 40
            if checked:
                draw.ellipse([cb_x, cb_y, cb_x + 50, cb_y + 50], fill=COL_BLUE)
                draw.line([cb_x + 14, cb_y + 26, cb_x + 22, cb_y + 35], fill=COL_WHITE, width=4)
                draw.line([cb_x + 22, cb_y + 35, cb_x + 36, cb_y + 16], fill=COL_WHITE, width=4)
            else:
                draw.ellipse([cb_x, cb_y, cb_x + 50, cb_y + 50], outline=(180, 190, 205), width=3)
                
            draw.text((225, iy + 26), title, fill=COL_DARK, font=FONT_HEADING)
            draw.text((225, iy + 74), sub, fill=COL_GRAY, font=FONT_SUB)
            
        # Blue Tag "me" above head (y = 960)
        draw.rounded_rectangle([WIDTH//2 - 55, 960, WIDTH//2 + 55, 1010], radius=12, fill=COL_BLUE)
        draw.text((WIDTH//2 - 20, 968), "me", fill=COL_WHITE, font=FONT_SUB)
        
        # Cursor clicking item 1
        p_cur = min(1.0, max(0.0, (t_sec - 5.8) / 1.4))
        cur_x = int(850 + (190 - 850) * p_cur)
        cur_y = int(750 + (295 - 750) * p_cur)
        draw_mouse_cursor(draw, cur_x, cur_y, scale=1.3, is_clicking=(7.0 <= t_sec <= 7.4))
        
        draw_kinetic_caption_box(draw, active_word or "first", center_y=1750)

    # =========================================================================
    # SCENE 3: REPO 1 — CLAUDE SEO (8.80s -> 16.50s) — FULL SCREEN DEDICATED CARD
    # =========================================================================
    elif t_sec < 16.50:
        draw_card_with_shadow(draw, img, [70, 140, WIDTH - 70, 1660], radius=36)
        draw_squircle_icon(draw, 175, 235, 90, COL_ORANGE, "C")
        draw.text((245, 195), "Claude SEO Engine", fill=COL_DARK, font=FONT_TITLE)
        draw.text((245, 260), "Full Website Audit & Speed Optimization", fill=COL_GRAY, font=FONT_SUB)
        
        # Target Website Input
        draw.text((130, 360), "Target Website URL", fill=COL_DARK, font=FONT_HEADING)
        draw.rounded_rectangle([130, 420, WIDTH - 130, 520], radius=20, fill=(245, 247, 250), outline=COL_ORANGE, width=3)
        
        # Live typing
        full_url = "yoursite.com/store"
        type_prog = min(1.0, max(0.0, (t_sec - 9.2) / 1.3))
        typed_len = int(len(full_url) * type_prog)
        typed_str = full_url[:typed_len] + ("|" if int(t_sec * 4) % 2 == 0 else "")
        draw.text((160, 445), typed_str, fill=COL_DARK, font=FONT_TITLE)
        
        # Big Button
        btn_y = 560
        is_clicked = (t_sec >= 11.0)
        btn_fill = (235, 80, 25) if is_clicked else COL_ORANGE
        btn_txt = "Auditing Site & Core Web Vitals..." if is_clicked else "Run Complete SEO Audit"
        draw.rounded_rectangle([130, btn_y, WIDTH - 130, btn_y + 110], radius=24, fill=btn_fill)
        bb = FONT_TITLE.getbbox(btn_txt)
        draw.text(((WIDTH - (bb[2]-bb[0]))//2, btn_y + 30), btn_txt, fill=COL_WHITE, font=FONT_TITLE)
        
        if is_clicked:
            checks = [
                ("Core Web Vitals (LCP: 0.8s)", "RESOLVED"),
                ("Missing Schema Markup", "INJECTED"),
                ("18 Crawl Budget Bottlenecks", "OPTIMIZED")
            ]
            for c_i, (c_name, c_st) in enumerate(checks):
                cy = 720 + c_i * 135
                draw.rounded_rectangle([130, cy, WIDTH - 130, cy + 110], radius=20, fill=(240, 253, 244), outline=COL_GREEN, width=2)
                draw.text((165, cy + 34), f"• {c_name}", fill=(20, 75, 45), font=FONT_SUB)
                draw.text((WIDTH - 370, cy + 34), c_st, fill=COL_GREEN, font=FONT_HEADING)
                
            # Big 98/100 Score Box
            draw.rounded_rectangle([130, 1170, WIDTH - 130, 1540], radius=28, fill=(245, 247, 250), outline=COL_BORDER, width=2)
            draw.text((180, 1210), "OVERALL AUDIT HEALTH SCORE", fill=COL_GRAY, font=FONT_SUB)
            draw.text((180, 1275), "98 / 100", fill=COL_GREEN, font=ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial Bold.ttf", 80))
            draw.text((180, 1420), "• ALL WEBSITE LAG DETECTED & RESOLVED", fill=COL_GREEN, font=FONT_SUB)
            
        if t_sec < 11.5:
            p_cur = min(1.0, max(0.0, (t_sec - 9.5) / 1.5))
            cx = int(250 + (WIDTH//2 - 250) * p_cur)
            cy = int(460 + (610 - 460) * p_cur)
            draw_mouse_cursor(draw, cx, cy, scale=1.4, is_clicking=(10.8 <= t_sec <= 11.2))
            
        draw_kinetic_caption_box(draw, active_word or "website", center_y=1750)

    # =========================================================================
    # SCENE 4: REPO 2 — GEO SEO CLAUDE (16.50s -> 29.50s) — FULL SCREEN DEDICATED
    # =========================================================================
    elif t_sec < 29.50:
        draw_card_with_shadow(draw, img, [70, 120, WIDTH - 70, 1680], radius=36)
        draw_squircle_icon(draw, 175, 215, 90, (234, 67, 53), "G")
        draw.text((245, 175), "GEO SEO Claude", fill=COL_DARK, font=FONT_TITLE)
        draw.text((245, 240), "Rank Inside Google AI Overviews & Citations", fill=COL_GRAY, font=FONT_SUB)
        
        # Venn Diagram: You vs Competitors
        v_y = 560
        c1_x, c2_x = 410, 670
        r = 160
        draw.ellipse([c1_x - r, v_y - r, c1_x + r, v_y + r], fill=(245, 247, 250), outline=COL_BORDER, width=3)
        draw.ellipse([c2_x - r, v_y - r, c2_x + r, v_y + r], fill=(225, 252, 240), outline=COL_GREEN, width=4)
        
        draw.text((c1_x - 50, v_y - r - 60), "You", fill=COL_DARK, font=FONT_TITLE)
        draw.text((c2_x - 110, v_y - r - 60), "Competitors", fill=COL_DARK, font=FONT_TITLE)
        
        # 3D Chain Link Icons
        for offset_x, offset_y in [(-70, -45), (70, -45), (-70, 45), (70, 45)]:
            draw.ellipse([c1_x + offset_x - 24, v_y + offset_y - 24, c1_x + offset_x + 24, v_y + offset_y + 24], outline=(170, 180, 195), width=7)
        for offset_x, offset_y in [(-60, -45), (60, -45), (-60, 45), (60, 45)]:
            draw.ellipse([c2_x + offset_x - 24, v_y + offset_y - 24, c2_x + offset_x + 24, v_y + offset_y + 24], outline=COL_GREEN, width=7)
            
        draw.text((WIDTH//2 - 230, v_y + r + 35), "They have it • you don't", fill=COL_GREEN, font=FONT_HEADING)
        
        # Dynamic Table of AI Citations
        draw.rounded_rectangle([110, 860, WIDTH - 110, 1400], radius=26, fill=(248, 250, 252), outline=COL_BORDER, width=2)
        draw.rounded_rectangle([110, 860, WIDTH - 110, 930], radius=26, fill=(225, 250, 240))
        draw.text((150, 875), "+ Cited In AI Overviews & LLM Answers", fill=(10, 120, 70), font=FONT_HEADING)
        
        ai_sources = [
            ("ChatGPT 4o", "CITED"),
            ("Google Gemini", "FEATURED"),
            ("Claude 3.7", "PRIMARY"),
            ("Perplexity AI", "SOURCE #1")
        ]
        for a_i, (source, status) in enumerate(ai_sources):
            sy = 950 + a_i * 105
            draw.line([130, sy, WIDTH - 130, sy], fill=COL_BORDER, width=2)
            draw.text((150, sy + 30), source, fill=COL_DARK, font=FONT_TITLE)
            draw.ellipse([WIDTH - 360, sy + 44, WIDTH - 340, sy + 64], fill=COL_GREEN)
            draw.text((WIDTH - 320, sy + 30), status, fill=COL_GREEN, font=FONT_SUB)
            
        # Citation Progress Bar
        draw.rounded_rectangle([110, 1440, WIDTH - 110, 1630], radius=24, fill=COL_WHITE, outline=COL_BORDER, width=2)
        draw.text((150, 1470), "AI CITATION PROPORTION", fill=COL_GRAY, font=FONT_SUB)
        draw.text((WIDTH - 300, 1460), "88.4%", fill=COL_GREEN, font=FONT_TITLE)
        draw.rounded_rectangle([150, 1545, WIDTH - 150, 1585], radius=22, fill=(235, 238, 245))
        draw.rounded_rectangle([150, 1545, int(150 + (WIDTH - 300) * 0.884), 1585], radius=22, fill=COL_GREEN)
        
        draw_kinetic_caption_box(draw, active_word or "citations", center_y=1750)

    # =========================================================================
    # SCENE 5: REPO 3 — GOOGLE DEVTOOLS MCP (29.50s -> 40.50s) — FULL SCREEN
    # =========================================================================
    elif t_sec < 40.50:
        draw_card_with_shadow(draw, img, [70, 120, WIDTH - 70, 1680], radius=36)
        draw_squircle_icon(draw, 175, 215, 90, COL_CYAN, "D")
        draw.text((245, 175), "Google DevTools MCP", fill=COL_DARK, font=FONT_TITLE)
        draw.text((245, 240), "Real-Time In-Browser DOM & CSS Rendering", fill=COL_GRAY, font=FONT_SUB)
        
        # Browser Viewport Window with macOS Dots
        vx1, vy1, vx2, vy2 = 110, 320, WIDTH - 110, 1160
        draw.rounded_rectangle([vx1, vy1, vx2, vy2], radius=26, fill=(245, 247, 250), outline=COL_BORDER, width=3)
        # Window bar
        draw.rounded_rectangle([vx1, vy1, vx2, vy1 + 70], radius=26, fill=(235, 238, 245))
        draw.ellipse([vx1 + 30, vy1 + 25, vx1 + 52, vy1 + 47], fill=(255, 95, 87))
        draw.ellipse([vx1 + 65, vy1 + 25, vx1 + 87, vy1 + 47], fill=(254, 188, 46))
        draw.ellipse([vx1 + 100, vy1 + 25, vx1 + 122, vy1 + 47], fill=(40, 201, 64))
        draw.text((vx1 + 150, vy1 + 22), "devtools://inspector / viewport 9:16", fill=COL_GRAY, font=FONT_MONO)
        
        # CSS Box Model
        bx1, by1, bx2, by2 = vx1 + 35, vy1 + 105, vx2 - 35, vy2 - 45
        draw.rounded_rectangle([bx1, by1, bx2, by2], radius=20, fill=(254, 243, 199), outline=(245, 158, 11), width=2)
        draw.text((bx1 + 25, by1 + 18), "MARGIN (32px auto)", fill=(180, 83, 9), font=FONT_MONO)
        
        p1_x, p1_y, p2_x, p2_y = bx1 + 40, by1 + 60, bx2 - 40, by2 - 45
        draw.rounded_rectangle([p1_x, p1_y, p2_x, p2_y], radius=18, fill=(220, 252, 231), outline=COL_GREEN, width=2)
        draw.text((p1_x + 25, p1_y + 18), "PADDING (24px 32px)", fill=(21, 128, 61), font=FONT_MONO)
        
        c1_x, c1_y, c2_x, c2_y = p1_x + 40, p1_y + 60, p2_x - 40, p2_y - 45
        draw.rounded_rectangle([c1_x, c1_y, c2_x, c2_y], radius=16, fill=COL_WHITE, outline=COL_BLUE, width=3)
        draw.text((c1_x + 40, c1_y + 45), "CONTENT: MOBILE VIEWPORT", fill=COL_DARK, font=FONT_HEADING)
        draw.text((c1_x + 40, c1_y + 120), "Resolution: 1080 x 1920 | DPI: 3.0x", fill=COL_BLUE, font=FONT_HEADING)
        draw.text((c1_x + 40, c1_y + 195), "STATUS: PIXEL-PERFECT RENDER", fill=COL_GREEN, font=FONT_SUB)
        
        # Mouse Cursor & Tooltip Card
        draw_mouse_cursor(draw, c1_x + 460, c1_y + 270, scale=1.4)
        tt_x, tt_y = c1_x + 360, c1_y + 310
        draw.rounded_rectangle([tt_x, tt_y, tt_x + 380, tt_y + 75], radius=12, fill=(30, 35, 45))
        draw.text((tt_x + 20, tt_y + 20), "Element: <button.cta>", fill=COL_WHITE, font=FONT_SUB)
        
        # Key Features Box
        draw.rounded_rectangle([110, 1220, WIDTH - 110, 1620], radius=26, fill=(245, 247, 250), outline=COL_BORDER, width=2)
        draw.text((150, 1255), "WHY DEVTOOLS MCP IS ESSENTIAL:", fill=COL_DARK, font=FONT_HEADING)
        dev_points = [
            "• Verifies exactly how Google sees & renders your page",
            "• Detects layout shifts (CLS) & broken CSS styling",
            "• Hands actual DOM elements directly to your AI Agent"
        ]
        for dp_i, pt in enumerate(dev_points):
            draw.text((150, 1335 + dp_i * 85), pt, fill=COL_GRAY, font=FONT_SUB)
            
        draw_kinetic_caption_box(draw, active_word or "devtools", center_y=1750)

    # =========================================================================
    # SCENE 6: REPO 4 — SEARCH CONSOLE MCP (40.50s -> 51.50s) — FULL SCREEN
    # =========================================================================
    elif t_sec < 51.50:
        draw_card_with_shadow(draw, img, [70, 120, WIDTH - 70, 1680], radius=36)
        draw_squircle_icon(draw, 175, 215, 90, COL_PURPLE, "S")
        draw.text((245, 175), "Google Search Console MCP", fill=COL_DARK, font=FONT_TITLE)
        draw.text((245, 240), "Extract Hidden Ranking Keywords & Traffic Data", fill=COL_GRAY, font=FONT_SUB)
        
        # 3 Large Stat Cards
        stats = [("CLICKS", "+18.4K", COL_BLUE), ("IMPRESSIONS", "840K", COL_PURPLE), ("AVG RANK", "4.2", COL_GREEN)]
        for s_i, (s_l, s_v, s_c) in enumerate(stats):
            s_bx = 110 + s_i * 295
            draw.rounded_rectangle([s_bx, 310, s_bx + 270, 460], radius=20, fill=(245, 247, 250), outline=COL_BORDER, width=2)
            draw.text((s_bx + 24, 335), s_l, fill=COL_GRAY, font=FONT_MONO)
            draw.text((s_bx + 24, 385), s_v, fill=s_c, font=FONT_TITLE)
            
        # Growth Trendline Graph
        gy1, gy2 = 490, 950
        draw.rounded_rectangle([110, gy1, WIDTH - 110, gy2], radius=24, fill=(248, 250, 252), outline=COL_BORDER, width=2)
        
        pts = [
            (160, gy2 - 60),
            (310, gy2 - 120),
            (470, gy2 - 180),
            (630, gy2 - 220),
            (790, gy2 - 320),
            (WIDTH - 160, gy2 - 390)
        ]
        for p_idx in range(len(pts) - 1):
            draw.line([pts[p_idx], pts[p_idx + 1]], fill=COL_ORANGE, width=8)
            draw.ellipse([pts[p_idx][0] - 8, pts[p_idx][1] - 8, pts[p_idx][0] + 8, pts[p_idx][1] + 8], fill=COL_BLUE)
        draw.ellipse([pts[-1][0] - 14, pts[-1][1] - 14, pts[-1][0] + 14, pts[-1][1] + 14], fill=COL_GREEN)
        draw.text((WIDTH - 530, gy2 - 435), "+340% TRAFFIC GROWTH", fill=COL_GREEN, font=FONT_SUB)
        
        # Mined Keywords Table
        draw.rounded_rectangle([110, 990, WIDTH - 110, 1620], radius=26, fill=COL_WHITE, outline=COL_BORDER, width=2)
        draw.text((150, 1025), "SECRET UNTAPPED KEYWORDS MINED:", fill=COL_DARK, font=FONT_HEADING)
        
        kws = [
            ("'ai agent backlink automation'", "Vol: 45K", "Rank #1"),
            ("'geo seo claude optimization'", "Vol: 92K", "Rank #1"),
            ("'mcp real time browser tools'", "Vol: 28K", "Rank #2"),
            ("'autonomous seo coding agent'", "Vol: 18K", "Rank #3")
        ]
        for k_i, (k_name, k_vol, k_rk) in enumerate(kws):
            ky = 1090 + k_i * 125
            draw.rounded_rectangle([130, ky, WIDTH - 130, ky + 105], radius=18, fill=(245, 247, 250), outline=COL_BORDER, width=2)
            draw.text((160, ky + 34), k_name, fill=COL_DARK, font=FONT_SUB)
            draw.text((WIDTH - 390, ky + 34), k_vol, fill=COL_ORANGE, font=FONT_SUB)
            draw.text((WIDTH - 240, ky + 34), k_rk, fill=COL_GREEN, font=FONT_SUB)
            
        draw_kinetic_caption_box(draw, active_word or "keywords", center_y=1750)

    # =========================================================================
    # SCENE 7: OUTRO (51.50s -> End) — FULL RAW VIDEO + LOWER THIRD CTA CARD
    # =========================================================================
    else:
        # Full raw video of creator (1080x1920 unscaled, zero distortion)
        img.paste(raw_pil, (0, 0))
        
        # Floating White CTA Card placed strictly in lower area: y = 1340 to 1780
        # Over 140px clearance below chin (y=1200) - NEVER covers face!
        cx1, cy1, cx2, cy2 = 60, 1340, WIDTH - 60, 1780
        draw.rounded_rectangle([cx1 + 4, cy1 + 8, cx2 + 4, cy2 + 8], radius=34, fill=(0, 0, 0, 60))
        draw.rounded_rectangle([cx1, cy1, cx2, cy2], radius=34, fill=COL_WHITE, outline=(230, 235, 245), width=2)
        
        t1 = "Want All 4 AI SEO Repos?"
        b = FONT_TITLE.getbbox(t1)
        draw.text(((WIDTH - (b[2]-b[0]))//2, cy1 + 35), t1, fill=COL_DARK, font=FONT_TITLE)
        
        t2 = "Comment below to get instant links in your DM"
        b2 = FONT_SUB.getbbox(t2)
        draw.text(((WIDTH - (b2[2]-b2[0]))//2, cy1 + 95), t2, fill=(100, 110, 125), font=FONT_SUB)
        
        btn_y = cy1 + 160
        draw.rounded_rectangle([cx1 + 40, btn_y, cx2 - 40, btn_y + 110], radius=24, fill=COL_GREEN)
        cta_text = 'COMMENT "REPO"'
        cb = FONT_HERO.getbbox(cta_text)
        draw.text(((WIDTH - (cb[2]-cb[0]))//2, btn_y + 20), cta_text, fill=COL_WHITE, font=FONT_HERO)
        
        draw.text((WIDTH//2 - 340, cy1 + 310), "1. Claude SEO   2. GEO SEO   3. DevTools   4. GSC", fill=(30, 35, 45), font=FONT_SUB)
        
        # Kinetic Subtitle Box at y = 1820
        draw_kinetic_caption_box(draw, active_word or "repo", center_y=1820)

    # Convert to BGR and encode
    frame_bgr = cv2.cvtColor(np.array(img), cv2.COLOR_RGB2BGR)
    video_frame = av.VideoFrame.from_ndarray(frame_bgr, format="bgr24")
    for packet in v_out.encode(video_frame):
        out_container.mux(packet)
        
    frame_idx += 1
    if frame_idx % 200 == 0 or frame_idx == total_raw_frames:
        prog = (frame_idx / total_raw_frames) * 100
        print(f"[{prog:5.1f}%] Rendered frame {frame_idx}/{total_raw_frames} ({t_sec:.1f}s / 58.5s)")

# Flush video encoder
for packet in v_out.encode():
    out_container.mux(packet)

# Mux audio directly from raw footage
print("Muxing audio track...")
for packet in in_audio_container.demux(in_audio_stream):
    for frame in packet.decode():
        for out_packet in a_out.encode(frame):
            out_container.mux(out_packet)

for out_packet in a_out.encode():
    out_container.mux(out_packet)

out_container.close()
cap_raw.release()
in_audio_container.close()

size_mb = os.path.getsize(OUTPUT_PATH) / (1024 * 1024)
print(f"✅ RENDER COMPLETED! Saved to {OUTPUT_PATH} ({size_mb:.2f} MB)")
