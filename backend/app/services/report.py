import os
from datetime import date

from PIL import Image as PILImage
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import (
    Image as RLImage,
    PageBreak,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

from app.config import UPLOAD_DIR

APP_NAME = "Exterior Renovation System"


def report_path(project_id: str) -> str:
    return os.path.join(UPLOAD_DIR, f"{project_id}_report.pdf")


def fit_image(path: str, max_w: float, max_h: float):
    """An image scaled to fit the box, keeping its proportions."""
    with PILImage.open(path) as im:
        w, h = im.size
    ratio = min(max_w / w, max_h / h)
    return RLImage(path, width=w * ratio, height=h * ratio)


def make_table(rows: list, col_widths=None, size: int = 9):
    t = Table(rows, colWidths=col_widths, repeatRows=1)
    t.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#DDDDDD")),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, -1), size),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
    ]))
    return t


def shape_names(regions: list) -> dict:
    """Name each shape by index. Labels used more than once get numbers (Pillar 1, Pillar 2)."""
    totals = {}
    for r in regions:
        totals[r["label"]] = totals.get(r["label"], 0) + 1
    seen = {}
    names = {}
    for i, r in enumerate(regions):
        label = r["label"]
        if totals[label] > 1:
            seen[label] = seen.get(label, 0) + 1
            names[i] = f"{label} {seen[label]}"
        else:
            names[i] = label
    return names


def build_report(project_id: str, data: dict) -> str:
    """Create the 5-page PDF. `data` holds the photos and every calculated result."""
    path = report_path(project_id)
    doc = SimpleDocTemplate(
        path, pagesize=A4,
        leftMargin=20 * mm, rightMargin=20 * mm,
        topMargin=20 * mm, bottomMargin=20 * mm,
    )
    s = getSampleStyleSheet()
    story = []
    names = shape_names(data["regions"])

    # Page 1: project overview and original photo
    story += [
        Paragraph(APP_NAME, s["Heading3"]),
        Paragraph("Exterior Renovation Report", s["Title"]),
        Paragraph(f"Project ID: {project_id}", s["BodyText"]),
        Paragraph(f"Report date: {date.today().isoformat()}", s["BodyText"]),
        Spacer(1, 8 * mm),
        fit_image(data["original"], 170 * mm, 170 * mm),
        Paragraph("Original house photograph", s["BodyText"]),
        PageBreak(),
    ]

    # Page 2: redesigned preview, design version and material summary
    story.append(Paragraph("Redesigned preview (conceptual)", s["Heading2"]))
    if data["redesign"]:
        story.append(fit_image(data["redesign"], 170 * mm, 120 * mm))
    else:
        story.append(Paragraph("No preview generated yet.", s["BodyText"]))
    story.append(Paragraph(
        "The preview uses approximate colours and is not a construction-accurate render.",
        s["BodyText"],
    ))
    story.append(Paragraph(
        "Design version: 1. This report covers one design. Comparing several designs is not yet supported.",
        s["BodyText"],
    ))
    story.append(Spacer(1, 4 * mm))
    story.append(Paragraph("Selected materials", s["Heading2"]))
    rows = [["Shape", "Material"]]
    for i, r in enumerate(data["regions"]):
        if r["label"] == "Window":
            material = "Not painted or clad"
        else:
            material = (r.get("rate_snapshot") or {}).get("name", "None")
        rows.append([names[i], material])
    story.append(make_table(rows, [70 * mm, 100 * mm]))
    story.append(PageBreak())

    # Page 3: scale, areas, basis and quantities
    story.append(Paragraph("Area and quantity estimation", s["Heading2"]))
    sc = data["scale"]
    story.append(Paragraph(
        f"Reference: {sc.get('reference', 'Door (reference not recorded)')}, "
        f"width {sc['known_width_ft']} ft. "
        f"Scale: 1 pixel = {sc['ft_per_px']:.4f} ft. "
        f"Scale confidence: {sc.get('confidence', 'not recorded')}.",
        s["BodyText"],
    ))
    story.append(Spacer(1, 4 * mm))

    quantity_by_index = {q["index"]: q for q in data["quantities"]}
    rows = [["Shape", "Gross (sq ft)", "Windows removed (sq ft)", "Net (sq ft)", "Basis", "Material", "Quantity"]]
    for m in data["measurements"]:
        q = quantity_by_index.get(m["index"])
        rows.append([
            names[m["index"]],
            f"{m['gross_area_sqft']}",
            f"{m['windows_area_sqft']}",
            f"{m['net_area_sqft']}",
            m.get("confidence", "not recorded"),
            q["material"] if q else "-",
            f"{q['final_quantity']} {q['unit']}" if q else "-",
        ])
    story.append(make_table(rows, size=8))
    story.append(Spacer(1, 4 * mm))

    # Wastage actually used, one line per material
    used = {}
    for q in data["quantities"]:
        used[q["material"]] = q["wastage_pct"]
    if used:
        wastage_text = ", ".join(f"{name} {pct}%" for name, pct in used.items())
        story.append(Paragraph(f"Wastage used: {wastage_text}.", s["BodyText"]))
    story.append(Paragraph(
        "Paint uses 2 coats by default and is rounded up to whole litres. "
        "Windows are never painted or clad. Windows are removed from the wall areas they sit in.",
        s["BodyText"],
    ))
    story.append(PageBreak())

    # Page 4: costs, category totals and notes
    story.append(Paragraph("Cost estimation", s["Heading2"]))
    rows = [["Shape", "Material", "Qty", "Material rate", "Material cost", "Labour rate", "Labour cost", "Total"]]
    cost_rows = data["costs"]["rows"]
    for c in cost_rows:
        shape = names.get(c.get("index"), c["label"])
        rows.append([
            shape, c["material"], f"{c['final_quantity']} {c['unit']}",
            f"Rs. {c['rate']}", f"Rs. {c['material_cost']}",
            f"Rs. {c['labour_rate']}", f"Rs. {c['labour_cost']}", f"Rs. {c['total_cost']}",
        ])
    story.append(make_table(rows, size=8))
    story.append(Spacer(1, 4 * mm))

    # Category totals (guide 13.3)
    categories = {}
    for c in cost_rows:
        cat = c.get("category") or "Other"
        tot = categories.setdefault(cat, [0.0, 0.0, 0.0])
        tot[0] += c["material_cost"]
        tot[1] += c["labour_cost"]
        tot[2] += c["total_cost"]
    cat_rows = [["Category", "Material cost", "Labour cost", "Total"]]
    for cat, (mat_t, lab_t, tot_t) in categories.items():
        cat_rows.append([cat, f"Rs. {mat_t:,.2f}", f"Rs. {lab_t:,.2f}", f"Rs. {tot_t:,.2f}"])
    story.append(Paragraph("Category totals", s["Heading3"]))
    story.append(make_table(cat_rows, [60 * mm, 36 * mm, 36 * mm, 36 * mm]))
    story.append(Spacer(1, 4 * mm))

    story.append(Paragraph(f"<b>Grand total: Rs. {data['costs']['grand_total']:,.2f}</b>", s["Heading3"]))
    story.append(Paragraph(
        "Costs are calculated from the quantities shown on page 3, with each quantity rounded as shown. "
        "Each shape uses the rates saved with it. Where a rate differs from the catalogue, it was edited for that shape. "
        "Rates are sample values for demonstration, not verified market quotations. "
        "Labour for paint is charged per litre; labour for other materials is charged per square foot, "
        "and for railings per running foot.",
        s["BodyText"],
    ))
    story.append(PageBreak())

    # Page 5: assumptions and limitations
    story.append(Paragraph("Assumptions and limitations", s["Heading2"]))
    points = [
        "Measurements are approximate. They are calculated from a single photograph.",
        "The reference dimension may have been assumed. Check the scale confidence on page 3.",
        "Shapes marked 'User measured' use sizes typed in by the user. Their accuracy depends on those measurements.",
        "A single photograph is a flat view. Walls at an angle, or further from the camera, can be measured incorrectly (perspective error).",
        "Paint quantities are rounded up to whole litres, because paint is sold in whole tins.",
        "Tiles and other square-foot materials are priced by area. The number of individual tiles is not calculated, because the tile size is not entered.",
        "Rates are configurable sample rates unless verified separately.",
        "Generated images are conceptual previews, not construction drawings.",
        "This report is advisory. It is not a construction quotation or a structural engineering document.",
    ]
    for p in points:
        story.append(Paragraph(f"• {p}", s["BodyText"]))
        story.append(Spacer(1, 2 * mm))

    doc.build(story)
    return path