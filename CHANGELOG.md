# Changelog

All notable changes to Videoanálise Móvel are recorded here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/). From version 1.0.0 on, versions follow
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- Frame rate and start time, as in Tracker's Clip Settings: a frame rate field (every frame gets Δt = 1/rate) and the
  time at the start frame, with a ± button. A notice, with a button, for Android slow-motion videos (capture rate
  read from the file's metadata). The CSV is unchanged.
- Undo and redo (↶ ↷ in the frame bar), up to 50 steps, for every change to the analysis data; display choices stay
  out, as in Tracker.
- Tape measure and protractor, as Tracker's Tape Measure and Protractor: up to 5 of each, fixed, with the magnifier
  while dragging; signed angle from −180° to 180°, counterclockwise positive. They are saved with the video and can be
  undone. The scale step is now called "Medidas".
- Video filters, as in Tracker: brightness and contrast, highlight/shadow, grayscale and negative, with Tracker's
  formulas. Each one is applied at most once, in a fixed order, with a control bar as in phone photo editors. They
  are drawn by a WebGL shader, and automatic tracking searches the filtered image, as in Tracker. They are saved with
  the video and stay out of undo.
- Strobe ("Estrobo"), as Tracker's ghost, dark ghost and strobe filters: the trail of a frame gathers the frames of
  the analysis interval from its start, with the marking step, so the image is the same whichever way the user got
  there. A pass over the video keeps small copies of those frames. Automatic tracking ignores the trail.
- Significant figures for the table and the graph: automatic (as before) or 2 to 6; the largest value of each column
  gets that many figures, and the other values of the column the same decimal places. Saved with the video. The CSV
  and Copy keep the automatic format, with all decimal places.
- Frame image and video with the marks, as in Navigate (points, trails, vectors, axes, scale, measures, filters and
  strobe): the current frame as a PNG at the video's resolution, sent to the phone's share sheet; the analysis interval
  as an MP4 (H.264, no sound), with the marking step and the original speed, encoded by the browser (WebCodecs) faster
  than real time.

## [0.1.0] - 2026-12-09

First release, archived on Zenodo with a DOI as a dated record of authorship
([10.5281/zenodo.25021218](https://doi.org/10.5281/zenodo.25021218); all versions:
[10.5281/zenodo.25021217](https://doi.org/10.5281/zenodo.25021217)). Version 1.0.0 will follow once the app is stable for
classroom use.

### Added

- Zenodo metadata (`.zenodo.json`) and the author's ORCID in `CITATION.cff`, for the first release (0.1.0) and its
  DOI; DOI badge (placeholder until the release) in the README.

### Added (development until November 2026)

- Frame-by-frame video analysis on Android phones: analysis interval, scale with a magnifier, axes, masses with
  uncertainties, and marking by hand with pinch zoom.
- Automatic tracking: template matching in two levels with subpixel fit, an evolving template anchored to the
  original, and position prediction.
- Up to 10 masses per video and centers of mass made of the masses the user chooses.
- Graph and table kept in sync with playback; CSV export in Tracker's format (Excel and international), with
  masses, units and calibration lines.
- Time as in Tracker: the same Δt for every frame over the analysis interval.
- Landscape layout with full screen and a movable graph window; light and dark themes; menu drawer (≡) with device
  diagnostics and help.
- Offline use (service worker) and installation as an app that opens in landscape.
- Decoding designed for phones: the file is read in large blocks, frames show as soon as they are decoded,
  keyframe previews follow the finger on the frame bar, playback shows every frame at no more than real time,
  and memory stays within limits.
- *Sobre* (About) screen with the author, the license, a link to the source code, credits and third-party
  notices.
- Compare objects on the graph, as in Tracker's *Compare with*: besides the active object, the user picks other
  masses and centers of mass to plot on the same axes, each in its own color and named at the end of its curve.
- Position magnitude, velocity and acceleration (components and magnitudes) on the graph, computed as in Tracker:
  central differences for velocity and Tracker's 5-point least-squares stencil for acceleration, over the marking
  step. The graph picks a family (position, velocity, acceleration) and a component (x, y, magnitude).
- Table columns: the frame number (*n*) and t are always shown, plus up to 4 of the 9 quantities; the graph's
  quantity is always among them (*colunas ▾* button above the table).
- Choose what to export and copy, as in Tracker's export dialog: which objects and which quantities (t always goes,
  and cannot be removed). Column names follow Tracker (r, v_{x}, a_{y}…) and the units line lists every quantity.
  The default (all objects, x and y) gives the same CSV as before.
- Choosing a step always opens the panel with its options. In the Marking step, Delete, Mark point and Track
  moved from the footer (where they were tapped by accident while stepping frames) to a fixed strip at the top of
  the panel, with a *Marcar a massa* switch: off, a tap on the video no longer moves the crosshair.
- Vectors on the video as in Tracker: position r, velocity v and acceleration a (or momentum p and net force F
  with *× massa*), with Tracker's stretch factor; arrows follow the trail setting.
- Dragging vectors, as in Tracker: with *Marcar a massa* off, a tap on an arrow of the current frame selects it,
  and dragging moves it anywhere on the video. A detached arrow keeps showing the current frame's vector, snaps to
  its own point, the axes origin or another detached arrow's tail or tip, and stays until *Repor os vetores*.
- Vector sum, as in Tracker's *Vector Sum*: in the Marking step, a quantity (position, velocity, acceleration; momentum
  and force with *× massa*) and the objects to add; on the current frame, the addends start at the axes origin
  chained tip to tail, thin, and the resultant (Σv, Σp…) is drawn thicker and drags as one arrow.
- *Marcar a massa* starts on when entering the Marking step, or when changing the active mass there, only if the
  active mass has no points yet; otherwise it starts off.
- The crosshair hides while *Marcar a massa* is off.
- The graph window in full screen has a maximize button next to collapse (the double tap still works).
- Export the graph as an image (PNG, 1920 × 1200, light theme): *Exportar gráfico* in step 7 and in the Data group of
  the ≡ menu, with the plotted quantity and the compared objects.
- In full screen, the open panel takes the object picker, ⤢ and ≡ into its header (next to the tabs and ✕) and runs
  from the top of the screen to just above the video controls, which are never covered.
- The graph shows the current point's coordinates (t and the plotted quantity): in full screen, in the free space of
  the window header, with a font that shrinks with the space down to a third and then hides; outside full screen, in a
  line above the graph.
- Changing frames (−1, +1, the frame bar, playback and *Marcar ponto*) no longer re-centers the zoomed view on the
  crosshair; only the user moves the view.
- More point-mass quantities, as in Tracker, in the table, the graph and the CSV: momentum (p_{x}, p_{y}, p, θ_{p}),
  pixel position (pixel_{x}, pixel_{y}), path length L and kinetic energy K, plus the net force m·a (ma_{x}, ma_{y},
  ma, θ_{ma}). They use each mass's value from step 5 (1 a.u. each when none is given; the total for a center of
  mass); the graph says when a value is missing.
- Any quantity on the graph's horizontal axis (y × x shows the trajectory, v × x, and so on): tapping an axis name
  inside the graph opens the list of quantities for that axis. Tapping the graph goes to the nearest point, and the
  current point's coordinates show both quantities.
- Graph image export can be customized in step 7 (*Imagem do gráfico*): the vertical-axis quantities (one or more),
  the horizontal axis and the objects, all following the on-screen graph by default. Several quantities go stacked in
  one image, sharing the horizontal axis, or one file each.
- User-defined quantities, like Tracker's *Define…*: in step 5, now called *Definir* (it was *Massas*), parameters
  (such as g = 980) and functions of the computed quantities (such as E = K + m*g*y), with Tracker's expression rules
  and an optional unit. A row of buttons inserts quantities, operators and functions into the expression. Each
  function applies to every object and shows up in the graph, the table and the exports.
- In full screen, the video can be dragged out from under the floating controls (the play and frame bar, the steps
  column and the top-corner buttons), also without zoom, so whatever sits under them can be marked.
- Long numbers are shortened: a value with more than 6 digits, counting the decimals, shows as 4,12346·10⁶ in the
  table, the graph's scale, the current point's coordinates and the *Definir* step. The scale uses one power of ten
  for all its numbers, and the graph's left margin widens so they never sit under the axis-name button. Exports keep
  the full numbers.
- In landscape, the quantity picker above the graph shrinks with the available space and, when there is no room, hides
  (the axis name still picks the quantity).
- The table and the graph now update live during automatic tracking (only the ones on screen), instead of waiting
  until it ends.
- The dashed circle of the tracking target shows only while the region is being set (target size, automatic
  measurement) and fades 1.5 s later.
- The magnifier of the calibration stick also shows while dragging the axes origin.
- The strip with Mark point, Delete and Track now scrolls with the rest of the panel instead of staying fixed.
- A "?" button in the title of each step opens its instructions (first in the Marking step, then in all steps); the
  Data step got its own instructions.
- Angular quantities as in Tracker: directions of the position, velocity and acceleration vectors (θ_{r}, θ_{v},
  θ_{a}), and the rotation angle θ (continuous, unwrapped) with its angular velocity ω and angular acceleration α,
  in degrees (default) or radians.
- CSV and table columns in Tracker's order: each direction right after its magnitude (t, x, y, r, θ_{r}, v_{x},
  v_{y}, v, θ_{v}, a_{x}, a_{y}, a, θ_{a}, θ, ω, α).
- The export choices and the table columns open collapsible lists with grouped checkboxes (Time, Position,
  Velocity, Acceleration), each behind a button that summarizes the choice, so they keep fitting as quantities are
  added.
- Trail on the video as in Tracker: none, short (the last 5 steps before the current frame, the default) or
  full; while marking, the active mass shows only its current point.
- Tapping the number on the calibration stick (Scale tool) opens a field right there to type the real distance, as
  in Tracker.
- License files: AGPL-3.0-or-later for the code, CC BY-SA 4.0 for the documentation, and a NOTICE for third-party
  components; an SPDX license line in every source file; citation metadata (CITATION.cff).

- Recording frame rate and start time, as in Tracker's Clip Settings: in the *Vídeo* step, the user can give the
  frame rate the video was recorded at (slow motion: phones often record at 120 or 240 frames/s and save the file
  to play at 30). Every frame then gets Δt = 1/rate, and time, velocity and acceleration follow; playback does not
  change. The time at the start frame can be set too (0 by default). When an Android video records its capture rate
  in the file's metadata and it is well above the file's rate, a notice offers to use it. The CSV format does not
  change.
- Undo and redo (↶ ↷ in the frame bar, up to 50 steps): points (a whole automatic tracking run is one step),
  masses and centers of mass, scale, axes, interval and step, recording rate and start time, and user-defined
  quantities. Typing in a field is one step. Display choices (graph, table, export, trail, vectors) are not undone.
  Undoing a single point goes to its frame. The history starts over when another video is opened.

### Changed

- The app moved from the `Tracker-mobile/` folder of
  [AbathVictor/Physics_artifacts](https://github.com/AbathVictor/Physics_artifacts) to this repository, with its
  full history (November 2026).
- The last remaining mass can now be deleted too (✕ in step 5); with no masses, marking waits until the user
  creates one with *+ massa*, and an empty object list is saved and restored as it is.
- The active mass can be deleted right from the object picker (*Excluir a massa A*, two taps, like the center of
  mass); in landscape, choosing a mass keeps the object drawer open to show it. A delete confirmation only applies
  to the object it was armed for.
- The object picker also takes the active mass's value, uncertainty and unit (the same fields as step 5), so a mass
  can be set right when it is chosen.
- In landscape, the first step is now called *Vídeo* (it was *Intervalo*), with a screen-and-play icon.
- In fullscreen, resizing the graph window stops at the video controls (the step column and the play and frame
  bar); moving the window can still pass over them.

### Fixed

- A graph whose values are large and differ only in their last digits (possible with a user-defined function) froze
  the app while drawing its scale.
- Very small values (such as 1·10⁻⁹) showed as zero in the table, the CSV and the *Definir* step.
- The value under each user-defined function now follows the current frame (it stayed on the frame where the panel
  was built).
- In user-defined functions, a condition with no value (vx on the first frame) leaves `if`, `&` and `|` with no value
  instead of picking a branch; names such as `constructor` or `toString` work like any other.
- With the phone keyboard open, a field that is already visible no longer changes its panel (the objects drawer grew
  for nothing).
- In landscape, the phone keyboard no longer covers the field being edited in the step panels (it hid the new field
  of *+ parâmetro*): the panel scrolls the field to just above the keyboard. In *Definir*, the row of insert buttons
  shrinks to one line while the keyboard is open, with a button that switches between groups.
- Negative numbers can now be typed where the phone's number keypad has no minus sign: a *±* button next to a
  parameter's value (*Definir*) and next to the x-axis angle flips the sign, and the keyboard stays open.
- During playback in the Marking step, the crosshair now follows the marked points instead of staying on the frame
  where playback started.
- *Apagar as marcações* turns *Marcar a massa* back on, since the active mass is left with no points.
- In landscape, the Help page of the ≡ menu was empty; it now shows the instructions of every step.
- Turning *Marcar a massa* off during automatic tracking now stops it (tracking used to keep recording points).
- *Repor os vetores* no longer shows when the only detached arrow is of a vector type that is turned off.
- Exporting or copying only a center of mass failed with an error; its CSV now starts with the masses that form it
  and their total.
- In the CSV with several objects, centers of mass left out of the export no longer get a header line.
- Deleting the active mass now applies the same rules as choosing an object (*Marcar a massa* and the crosshair).
- With no masses left, step 5 says "nenhuma massa" instead of "informada".

[Unreleased]: https://github.com/AbathVictor/Physics-Mobile-Track/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/AbathVictor/Physics-Mobile-Track/releases/tag/v0.1.0
