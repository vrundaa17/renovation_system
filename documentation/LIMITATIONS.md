# Assumptions and limitations

The estimates are advisory. They are not a construction quotation or a structural
engineering document. The points below are listed so anyone reviewing the project can
see where the numbers can go wrong.

## Measurement

- **One photograph is a flat view.** Walls at an angle, or far from the camera, are
  measured with distortion (perspective error, guide section 11.1). The app does not
  correct for perspective.
- **The scale comes from one reference.** The area is only as accurate as the
  reference's width and position. A door on the front wall is a poor reference for a
  side wall.
- **Shapes are drawn by hand.** Accuracy depends on how carefully the corners are
  placed. Zoom helps, but the outline is still the user's choice.
- **Typed sizes replace the outline.** They are labelled "User measured". The app does
  not check them against the photo.
- **Hidden surfaces are not measured.** Sides, backs and parts behind the camera are
  not visible in one photo.
- **Pillars assume four exposed sides** when a width, depth and height are typed. If
  fewer sides are exposed, the exposed perimeter should be used instead.

## Materials and quantities

- **Paint is rounded up to whole litres**, because paint is sold in whole tins. The
  guide's example (section 17.5) gives 4.4 litres; the app gives 5.
- **Tile counts are not calculated.** The app works out the area in square feet, but
  the tile size is not entered, so the number of tiles is not given.
- **Wastage is a fixed percentage** per material, from the catalogue. Real wastage
  depends on the cut pattern and the shape of the wall.
- **Coats default to 2** for paint. The number can be changed only through the API.
- **Railing posts and fixings** are not calculated. Only the run length is priced.

## Costs

- **Rates are sample values** for demonstration. They are not verified market prices
  and vary by city, supplier and season.
- **Labour is a single rate** per square foot or per litre. It does not include
  scaffolding, preparation, removal of old finishes, or disposal.
- **Rate changes apply to one shape.** Changing the rate for every shape of one material
  at once is not yet supported.

## Preview and designs

- **The redesign is a colour overlay**, not a realistic render. It shows the intent of a
  choice, not how the finished wall will look in light and shade.
- **Colours are chosen by the user** with the colour picker. The default colour for
  each material is used when none is chosen.
- **The preview does not change the calculations.** Areas and costs come from the
  shapes, not from the image.
- **A design's preview is built once and kept.** If shapes change, the design must be
  saved again to get a new preview.

## Photos and upload checks

- **Brightness is not checked.** The upload checks file type, size and resolution. A
  very dark or blurred photo is accepted, and may make shapes hard to place.
- **The app does not check that a photo shows a house.** Any image of the right type
  and size is accepted.

## Data and scope

- **Storage is SQLite and files.** It suits a prototype, not many users at once.
- **Sign-in is basic.** There is no password reset, email verification, or profile page
  yet. The profile button in the top bar is a placeholder.
- **Only the front of the house is covered** in this version, which matches the guide's
  scope of exterior renovation of residential buildings.
- **Several designs cannot be compared in one report.** Each report covers the current
  shapes.

## What a reviewer should take from this

A single photo, one reference and a few hand-drawn shapes give a quick, honest first
estimate. They do not replace a site survey, a contractor's measurement or a quotation.
The report says so on its last page.