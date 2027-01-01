# Design system

## Research-informed direction

The workspace is inspired by Mobbin's public workflow-dashboard categorization and common CAD/productivity tool patterns: stable left navigation, primary centre canvas, context inspector, visible state labels and predictable file handoff. Original layouts, icons and component styles were written for this project. No screenshots or proprietary visual assets are embedded.

## Foundations

| Token | Value | Purpose |
|---|---|---|
| Ink | #18253A | Headings and primary text |
| Muted | #68778A | Secondary descriptions |
| Navy | #162339 | Navigation |
| Paper | #F3F6FA | Workspace background |
| Surface | #FFFFFF | Cards and controls |
| Border | #E1E7EE | Separation |
| Action | #2869DF | Primary action, active view |
| Action hover | #155ACB | Interaction feedback |
| Success | #267957 | Geometry-valid state |
| Radius | 13px | Surfaces |
| Font | Inter with Arial fallback | System text, no font download |

High-density workbench controls use compact but readable labels; headings have stronger hierarchy. Units are visible alongside dimensions. Every enabled action has a clear label and focus ring.

## Components

- Sidebar: workspace name, navigation and object templates; collapses into a horizontal header on small screens.
- Idea composer: explicitly labelled generation mode and selected safe template; status/error region after actions.
- Blueprint canvas: component ID annotations, dimension guides, an explicit isometric or orthographic view label; labels can be hidden.
- Dimension inspector: min/max input bounds, visible validation errors, geometry status and total dimensions.
- Parts list: button controls with selected state and nominal sizes.
- Export cards: format, scope and download action; disabled during invalid edits.

## Responsive behaviour

Above 880px use left navigation and a two-column workbench. Below 880px navigation becomes horizontal. Below 650px use a single workbench column and full-width export cards. Reduced-motion preference disables smooth scrolling. Desktop and mobile visual checks should include 1512×1050 and 390×844 viewports.

## Accessibility acceptance checklist

- Tab through template selection, idea, mode, Generate, all dimension fields, drawing tabs, parts and downloads.
- Visible focus and `aria-pressed` on selected template, view and component.
- Errors and generation states are announced through alert/status roles.
- No action relies only on color; IDs, labels, state text and units supplement visual cues.
- Keep the drawing's accessible name updated for each view. Component list offers numeric alternative to visual inspection.

Full WCAG conformance is **not certified**; automated and manual audit is a future release requirement.
