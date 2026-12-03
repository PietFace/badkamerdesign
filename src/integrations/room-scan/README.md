# Uitbreidingspunt: ruimte-scan

Nog niet gebouwd. Bedoeld voor het importeren van een ruimte uit een LiDAR-scan-app
(Polycam, Magicplan, …).

Een importer hier zet een scanbestand om naar `Room` + `Opening[]` uit
`src/domain/types.ts` (rechthoekige ruimte, maten in cm) en geeft die aan
`setRoom` / `addOpening` in `src/domain/design-ops.ts`. De editor hoeft daarvoor
niet te veranderen.
