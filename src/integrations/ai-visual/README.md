# Uitbreidingspunt: AI-sfeerbeeld

Nog niet gebouwd. Bedoeld voor een AI-sfeerbeeld op basis van een foto van de
bestaande badkamer plus het ontwerp.

Invoer: een foto, de PNG van de 3D-weergave (`src/export/png.ts`) en de
afwerkingen uit `Design.finishes`. Uitvoer: een afbeelding voor de klantweergave.
De aanroep naar het AI-model hoort in een serverfunctie (`src/lib/*.functions.ts`),
niet in de browser.
