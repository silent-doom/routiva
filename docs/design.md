# Product design

## Direction

The product uses a restrained logistics interface with IBM Plex Sans for navigation and prose and IBM Plex Mono for shipment identifiers and small labels. The fonts are self-hosted under the SIL Open Font License, included in `public/fonts/LICENSE.txt`.

The palette adapts the navy, teal and cream combination from [Color Hunt](https://colorhunt.co/palettes/navy-beige-teal).

| Color | Role |
| --- | --- |
| #27445D | Brand, headings and primary actions |
| #497D74 | Active navigation and operational accents |
| #71BBB2 | Route illustration and secondary highlights |
| #EFE9D5 | Warm supporting surfaces |
| #F7F6F0 | Page canvas |
| #FFFEFA | Panels and navigation |

The operational queue and contextual shipment panel draw on the information hierarchy of [Ronas IT’s shipment tracking dashboard](https://dribbble.com/shots/26740594-Logistics-Shipment-Tracking-Dashboard) and [Shipy](https://dribbble.com/shots/27035446-Shipy-Logistics-Shipment-Management-Dashboard). The route schematic is an original SVG made for this project.

## Routes

- `/` introduces the product and its recovery workflow.
- `/operations` opens the live operations workspace. It shows setup guidance until a TMS tenant is configured.
- `/demo` opens the isolated synthetic pilot with interactive customer replies and evaluation controls.

Demo writes use the local adapter. Live operations use the configured TMS tenant and require the configured console login.
