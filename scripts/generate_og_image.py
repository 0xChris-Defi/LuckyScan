#!/usr/bin/env python3
"""
OG Image Generator for LuckyScan
Usage: python3 generate_og_image.py <output_path> <json_data>
"""

import sys
import json
from PIL import Image, ImageDraw, ImageFont
import math

def draw_hexagram_lines(draw, x, y, lines, width=60, height=10, gap=10, color_yang="#facc15", color_yin="#888888"):
    """绘制卦象的六爻线"""
    for i, line_type in enumerate(lines):
        line_y = y + i * (height + gap)
        if line_type == "yang":
            # 阳爻：实线
            draw.rectangle([x, line_y, x + width, line_y + height], fill=color_yang)
        else:
            # 阴爻：断开的两段
            segment_width = (width - 12) // 2
            draw.rectangle([x, line_y, x + segment_width, line_y + height], fill=color_yin)
            draw.rectangle([x + width - segment_width, line_y, x + width, line_y + height], fill=color_yin)

def create_og_image(data, output_path):
    """生成 OG Image"""
    # 创建画布
    width, height = 1200, 630
    img = Image.new('RGB', (width, height), color='#0a0a0a')
    draw = ImageDraw.Draw(img)
    
    # 加载字体（使用 Noto Sans CJK 支持中文）
    try:
        # 中文字体
        noto_regular = "/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc"
        noto_bold = "/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc"
        
        font_title = ImageFont.truetype(noto_bold, 24)
        font_symbol = ImageFont.truetype(noto_bold, 24)
        font_name = ImageFont.truetype(noto_regular, 14)
        font_price = ImageFont.truetype(noto_bold, 20)
        font_score_big = ImageFont.truetype(noto_bold, 80)
        font_score_level = ImageFont.truetype(noto_bold, 32)
        font_score_small = ImageFont.truetype(noto_bold, 20)
        font_card_title = ImageFont.truetype(noto_bold, 18)
        font_card_content = ImageFont.truetype(noto_bold, 16)
        font_small = ImageFont.truetype(noto_regular, 14)
        font_tiny = ImageFont.truetype(noto_regular, 12)
        font_logo = ImageFont.truetype(noto_bold, 16)
    except Exception as e:
        print(f"Warning: Failed to load Noto fonts: {e}", file=sys.stderr)
        # 如果字体加载失败，使用默认字体
        font_title = ImageFont.load_default()
        font_symbol = font_title
        font_name = font_title
        font_price = font_title
        font_score_big = font_title
        font_score_level = font_title
        font_score_small = font_title
        font_card_title = font_title
        font_card_content = font_title
        font_small = font_title
        font_tiny = font_title
        font_logo = font_title
    
    # 绘制分隔线
    draw.line([(450, 0), (450, height)], fill=(255, 255, 255, 13), width=1)
    
    # ========== 左侧：代币信息 + 综合评分 ==========
    
    # 代币 Logo (渐变背景用纯色代替)
    logo_x, logo_y = 20, 20
    draw.rectangle([logo_x, logo_y, logo_x + 48, logo_y + 48], fill='#8b5cf6')
    # Logo 文字
    logo_text = data['tokenSymbol'][0] if data['tokenSymbol'] else "?"
    logo_bbox = draw.textbbox((0, 0), logo_text, font=font_symbol)
    logo_text_width = logo_bbox[2] - logo_bbox[0]
    logo_text_height = logo_bbox[3] - logo_bbox[1]
    draw.text((logo_x + 24 - logo_text_width // 2, logo_y + 24 - logo_text_height // 2), logo_text, fill='white', font=font_symbol)
    
    # 代币符号和名称
    draw.text((80, 28), data['tokenSymbol'], fill='white', font=font_symbol)
    draw.text((80, 56), data['tokenName'], fill=(255, 255, 255, 102), font=font_name)
    
    # 价格和涨跌幅
    price_text = f"${data['tokenPrice']}"
    change_text = f"{data['priceChangeSign']}{data['priceChange24h']}%"
    price_bbox = draw.textbbox((0, 0), price_text, font=font_price)
    price_width = price_bbox[2] - price_bbox[0]
    draw.text((430 - price_width, 28), price_text, fill='white', font=font_price)
    change_bbox = draw.textbbox((0, 0), change_text, font=font_small)
    change_width = change_bbox[2] - change_bbox[0]
    draw.text((430 - change_width, 56), change_text, fill=data['priceChangeColor'], font=font_small)
    
    # 图表占位
    draw.rectangle([20, 80, 430, 180], fill='#111111')
    draw.text((180, 120), "24h Price Chart", fill=(255, 255, 255, 77), font=font_tiny)
    
    # 分隔线
    draw.line([(0, 200), (450, 200)], fill=(255, 255, 255, 13), width=1)
    
    # 综合评分标题
    title_bbox = draw.textbbox((0, 0), "综合评分", font=font_title)
    title_width = title_bbox[2] - title_bbox[0]
    draw.text((225 - title_width // 2, 230), "综合评分", fill='white', font=font_title)
    
    # 圆环评分
    circle_center = (225, 380)
    circle_radius = 90
    circle_width = 16
    
    # 背景圆环
    draw.ellipse(
        [circle_center[0] - circle_radius, circle_center[1] - circle_radius,
         circle_center[0] + circle_radius, circle_center[1] + circle_radius],
        outline='#1a1a1a', width=circle_width
    )
    
    # 进度圆环 (简化版，使用多个短弧线模拟)
    progress = data['finalScore'] / 100
    num_segments = int(360 * progress)
    for i in range(num_segments):
        angle = math.radians(i - 90)
        x1 = circle_center[0] + (circle_radius - circle_width // 2) * math.cos(angle)
        y1 = circle_center[1] + (circle_radius - circle_width // 2) * math.sin(angle)
        x2 = circle_center[0] + (circle_radius + circle_width // 2) * math.cos(angle)
        y2 = circle_center[1] + (circle_radius + circle_width // 2) * math.sin(angle)
        draw.line([(x1, y1), (x2, y2)], fill='#fb923c', width=2)
    
    # 分数
    score_text = str(data['finalScore'])
    score_bbox = draw.textbbox((0, 0), score_text, font=font_score_big)
    score_width = score_bbox[2] - score_bbox[0]
    score_height = score_bbox[3] - score_bbox[1]
    draw.text((circle_center[0] - score_width // 2, circle_center[1] - score_height - 10), score_text, fill='#06b6d4', font=font_score_big)
    
    # 评级
    level_text = f"{data['levelEmoji']} {data['level']}"
    level_bbox = draw.textbbox((0, 0), level_text, font=font_score_level)
    level_width = level_bbox[2] - level_bbox[0]
    draw.text((circle_center[0] - level_width // 2, circle_center[1] + 10), level_text, fill='#fb923c', font=font_score_level)
    
    # 分项评分
    scores = [
        (data['liuyaoScore'], "六爻", "#f87171", 90),
        (data['meihuaScore'], "梅花", "#4ade80", 180),
        (data['tarotScore'], "塔罗", "#4ade80", 270),
        (data['diceScore'], "骰子", "#facc15", 360),
    ]
    for score, label, color, x_pos in scores:
        score_text = str(score)
        score_bbox = draw.textbbox((0, 0), score_text, font=font_score_small)
        score_width = score_bbox[2] - score_bbox[0]
        draw.text((x_pos - score_width // 2, 500), score_text, fill=color, font=font_score_small)
        label_bbox = draw.textbbox((0, 0), label, font=font_tiny)
        label_width = label_bbox[2] - label_bbox[0]
        draw.text((x_pos - label_width // 2, 525), label, fill=(255, 255, 255, 102), font=font_tiny)
    
    # 底部标语分隔线
    draw.line([(0, 570), (450, 570)], fill=(255, 255, 255, 13), width=1)
    
    # Logo 和标语
    logo_text = "LuckyScan"
    logo_bbox = draw.textbbox((0, 0), logo_text, font=font_logo)
    logo_width = logo_bbox[2] - logo_bbox[0]
    draw.text((225 - logo_width // 2, 585), logo_text, fill='#06b6d4', font=font_logo)
    
    tagline = "融合古今智慧 · 分析加密未来"
    tagline_bbox = draw.textbbox((0, 0), tagline, font=font_tiny)
    tagline_width = tagline_bbox[2] - tagline_bbox[0]
    draw.text((225 - tagline_width // 2, 608), tagline, fill=(255, 255, 255, 51), font=font_tiny)
    
    # ========== 右侧：占卜元素 ==========
    
    right_x = 470
    
    # 六爱卦象
    draw.rectangle([right_x, 20, right_x + 340, 305], fill='#111111')
    draw.text((right_x + 16, 36), "六爱卦象", fill='white', font=font_card_title)
    
    # 本卦
    draw.text((right_x + 80, 80), data['liuyaoOriginalName'], fill='#4ade80', font=font_small)
    draw_hexagram_lines(draw, right_x + 60, 110, data['liuyaoOriginalLines'])
    
    # 变卦
    draw.text((right_x + 220, 80), data['liuyaoChangedName'], fill='#4ade80', font=font_small)
    draw_hexagram_lines(draw, right_x + 200, 110, data['liuyaoChangedLines'])
    
    # 梅花易数
    draw.rectangle([right_x + 360, 20, right_x + 720, 305], fill='#111111')
    draw.text((right_x + 376, 36), "梅花易数", fill='white', font=font_card_title)
    
    # 三个卦盒（简化版，只显示标签）
    for i, label in enumerate(["本卦", "互卦", "变卦"]):
        box_x = right_x + 400 + i * 90
        draw.rectangle([box_x, 100, box_x + 70, 200], fill='#0a0a0a')
        
        # 绘制简化的三爱卦象（上下两个三爱卦）
        # 上卦
        draw_hexagram_lines(draw, box_x + 5, 110, ["yang", "yin", "yang"], width=60, height=8, gap=6, color_yang="#facc15", color_yin="#888888")
        # 下卦
        draw_hexagram_lines(draw, box_x + 5, 160, ["yin", "yang", "yin"], width=60, height=8, gap=6, color_yang="#facc15", color_yin="#888888")
        
        label_bbox = draw.textbbox((0, 0), label, font=font_small)
        label_width = label_bbox[2] - label_bbox[0]
        draw.text((box_x + 35 - label_width // 2, 220), label, fill=(255, 255, 255, 128), font=font_small)
    
    # 塔罗牌
    draw.rectangle([right_x, 325, right_x + 480, 610], fill='#111111')
    draw.text((right_x + 16, 341), "塔罗牌", fill='white', font=font_card_title)
    
    # 塔罗牌（最多 3 张）
    tarot_cards = data.get('tarotCards', [])
    num_cards = min(len(tarot_cards), 3)  # 最多显示 3 张
    
    for i in range(num_cards):
        card_x = right_x + 30 + i * 150
        draw.rectangle([card_x, 385, card_x + 130, 585], fill='#0a0a0a')
        
        # 牌名
        name = tarot_cards[i].get('name', '未知')
        name_bbox = draw.textbbox((0, 0), name, font=font_card_content)
        name_width = name_bbox[2] - name_bbox[0]
        draw.text((card_x + 65 - name_width // 2, 470), name, fill='white', font=font_card_content)
        
        # 正逆位
        position = tarot_cards[i].get('position', '正位')
        pos_bbox = draw.textbbox((0, 0), position, font=font_small)
        pos_width = pos_bbox[2] - pos_bbox[0]
        draw.text((card_x + 65 - pos_width // 2, 510), position, fill='#4ade80', font=font_small)
    
    # 占星骰子
    draw.rectangle([right_x + 500, 325, right_x + 720, 610], fill='#111111')
    draw.text((right_x + 516, 341), "占星骰子", fill='white', font=font_card_title)
    
    # 三个骰子项
    dice_items = [
        ("行星", data['astroPlanet'], 405),
        ("星座", data['astroZodiac'], 475),
        ("宫位", data['astroHouse'], 545),
    ]
    for label, value, y_pos in dice_items:
        draw.rectangle([right_x + 516, y_pos, right_x + 704, y_pos + 50], fill='#0a0a0a')
        draw.text((right_x + 530, y_pos + 15), label, fill=(255, 255, 255, 128), font=font_tiny)
        value_bbox = draw.textbbox((0, 0), value, font=font_card_content)
        value_width = value_bbox[2] - value_bbox[0]
        draw.text((right_x + 690 - value_width, y_pos + 12), value, fill='#06b6d4', font=font_card_content)
    
    # 保存图片
    img.save(output_path, 'PNG')
    print(f"OG Image generated: {output_path}")

def main():
    if len(sys.argv) < 3:
        print("Usage: python3 generate_og_image.py <output_path> <json_data>")
        sys.exit(1)
    
    output_path = sys.argv[1]
    json_data = sys.argv[2]
    
    try:
        data = json.loads(json_data)
        create_og_image(data, output_path)
    except Exception as e:
        print(f"Error: {e}", file=sys.stderr)
        sys.exit(1)

if __name__ == "__main__":
    main()
