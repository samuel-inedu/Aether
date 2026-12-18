"""Layout family `editorial_stack` v1: accent bar, large display headline, body copy, CTA pill and
a wordmark. Geometry is proportional to the canvas so square and portrait both work. Sizes are
upper bounds; the shared renderer shrinks text to fit and flags overflow (never hides text)."""

from __future__ import annotations

from typing import Any

VERSION = "editorial_stack/1"


def build(brief: dict[str, Any], brand_name: str, variant: int) -> list[dict[str, Any]]:
    w, h = brief["canvas"]["width"], brief["canvas"]["height"]
    msg = brief["message"]
    align = "left" if variant == 0 else "center"
    m = round(w * 0.074)
    inner = w - 2 * m
    has_body, has_cta = bool(msg.get("body")), bool(msg.get("call_to_action"))

    els: list[dict[str, Any]] = [
        {
            "id": "background",
            "name": "Background",
            "type": "shape",
            "shape": "rectangle",
            "x": 0,
            "y": 0,
            "width": w,
            "height": h,
            "fill_token": "brand.background",
        },
    ]
    bar_w, bar_h = round(w * 0.15), max(6, round(w * 0.012))
    bar_x = m if align == "left" else (w - bar_w) / 2
    els.append(
        {
            "id": "accent-bar",
            "name": "Accent bar",
            "type": "shape",
            "shape": "rectangle",
            "x": bar_x,
            "y": m,
            "width": bar_w,
            "height": bar_h,
            "fill_token": "brand.primary",
        }
    )

    footer_h = round(h * 0.06)
    footer_y = h - m - footer_h
    cta_h = round(w * 0.085) if has_cta else 0
    cta_y = footer_y - round(h * 0.04) - cta_h
    top = m + bar_h + round(h * 0.045)
    bottom_limit = (cta_y if has_cta else footer_y) - round(h * 0.04)
    available = bottom_limit - top
    head_h = round(available * (0.62 if has_body else 1.0))

    els.append(
        {
            "id": "headline",
            "name": "Headline",
            "type": "text",
            "text": msg["headline"],
            "x": m,
            "y": top,
            "width": inner,
            "height": head_h,
            "font_role": "display",
            "color_token": "brand.text",
            "font_size": round(w * 0.11),
            "min_font_size": round(w * 0.045),
            "line_height": 1.05,
            "align": align,
            "vertical_align": "top",
        }
    )
    if has_body:
        body_y = top + head_h + round(h * 0.025)
        els.append(
            {
                "id": "body",
                "name": "Body",
                "type": "text",
                "text": msg["body"],
                "x": m,
                "y": body_y,
                "width": inner,
                "height": bottom_limit - body_y,
                "font_role": "body",
                "color_token": "brand.text",
                "font_size": round(w * 0.034),
                "min_font_size": round(w * 0.022),
                "line_height": 1.35,
                "align": align,
                "vertical_align": "top",
            }
        )
    if has_cta:
        cta_w = round(w * 0.42)
        cta_x = m if align == "left" else (w - cta_w) / 2
        pad = round(cta_h * 0.22)
        els.append(
            {
                "id": "cta-pill",
                "name": "CTA button",
                "type": "shape",
                "shape": "rectangle",
                "x": cta_x,
                "y": cta_y,
                "width": cta_w,
                "height": cta_h,
                "fill_token": "brand.primary",
                "corner_radius": cta_h / 2,
            }
        )
        els.append(
            {
                "id": "cta-label",
                "name": "CTA label",
                "type": "text",
                "text": msg["call_to_action"],
                "x": cta_x + pad * 2,
                "y": cta_y + pad,
                "width": cta_w - pad * 4,
                "height": cta_h - 2 * pad,
                "font_role": "body",
                "color_token": "brand.on_primary",
                "font_size": round(cta_h * 0.42),
                "min_font_size": round(cta_h * 0.28),
                "line_height": 1.0,
                "align": "center",
                "vertical_align": "middle",
                "text_case": "upper",
                "letter_spacing": 1.5,
            }
        )
    els.append(
        {
            "id": "wordmark",
            "name": "Brand wordmark",
            "type": "text",
            "text": brand_name,
            "x": m,
            "y": footer_y,
            "width": inner,
            "height": footer_h,
            "font_role": "display",
            "color_token": "brand.primary",
            "font_size": round(w * 0.03),
            "min_font_size": round(w * 0.02),
            "line_height": 1.0,
            "align": "left" if align == "left" else "center",
            "vertical_align": "bottom",
        }
    )
    return els
