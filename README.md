# Jobs Package

## Dokumenttitel in der Jobverarbeitung

Ein Aufruf mit Dokumenttitel zeigt die Positionen dieses Titels für die
aktuelle Belegart. Ohne Titel im Aufruf startet die Ansicht mit „Ohne Titel“.
Sind alle Positionen bereits benannt, bleibt die Ansicht leer, bis ein
Dokument im Filter ausgewählt wird.

Für Angebot und Rechnung benennt „Titel zuweisen“ die markierten, für den
Beleg aktivierten Positionen ohne Titel. Ohne Markierung werden alle
sichtbaren aktiven Positionen benannt. Die Ansicht wechselt direkt zum
zugewiesenen Titel.

„Titel der Auswahl entfernen“ wechselt sofort zu „Ohne Titel“ und markiert
dort die gelösten Positionen. Eine erneute Titelvergabe ist ohne
Zwischenspeichern möglich. Ein Name wird erst wieder frei, wenn ihn keine
andere Position mehr trägt. „Speichern“ übernimmt die Änderungen dauerhaft.
Aktive Angebotspositionen ohne bisherigen Titel können erst gespeichert werden,
wenn ihnen ein Dokumentname zugewiesen wurde. Das bewusste Entfernen eines
bestehenden Titels bleibt speicherbar.

Beim Aktivieren von `use_in_offer` wird eine leere Leistungsbeschreibung
aus dem ausgewaehlten Positionstemplate erzeugt; bestehende Beschreibungen
bleiben erhalten. Falls das Template keinen Text liefert, gelten dieselben
Rueckfallwerte wie beim Laden der Positionen.

Bei der Gruppierung mit "Paket" (`one`) wird die Gruppeneinheit `7`
gespeichert und fuer die Position im Zielbeleg verwendet. Andere
Gruppierungsarten und das Aufloesen der Gruppierung entfernen diese
Ueberschreibung; die urspruengliche Positionseinheit bleibt unveraendert.
Einheitensymbol und -faktor im Bericht stammen aus der gewaehlten
Gruppeneinheit in `mengeneinheiten`.

Die Berechnungsart und die Gruppenmenge werden pro Kalkulationsposition
gespeichert und bei der Auswahl einer Gruppe wieder angezeigt. Bei
aelteren Paket-Gruppen wird `one` anhand der gespeicherten Gruppeneinheit
`7` und Gruppenmenge `1` erkannt; andere bisher nicht gespeicherte
Berechnungsarten koennen nicht nachtraeglich bestimmt werden.

Voraussetzung ist die Ausfuehrung der aktualisierten SQL-Definition
[view_job_calculation_to_report.sql](src/sql/view_job_calculation_to_report.sql)
mit den Spalten `gruppeneinheit` und `gruppenfunktion` und ihren
DS-Metadaten. Anschliessend muessen gegebenenfalls die generierten
DS-Modelle neu geladen werden.

## IDs für Kalkulationspositionen

Nach Ausführung von [calculation_position_id.sql](src/sql/calculation_position_id.sql)
verwendet DSX für neue Positionen ohne ID `getNewCalculationPositionID()`.
Die IDs liegen zwischen 1.000.000.000 und 1.999.999.999 und sind als
JavaScript-Zahlen exakt darstellbar. Die letzten drei Stellen sind eine
pseudozufällige Permutation, nicht kryptografisch zufällig.

Beim ersten Einrichten muss das Anlegen von Kalkulationspositionen pausieren;
die Sequenz startet hinter dem Tausenderblock der höchsten vorhandenen ID
in diesem Bereich. Sequenz und Seed müssen gemeinsam erhalten und gesichert
werden. IDs außerhalb des Generators müssen weiterhin durch den Primärschlüssel
geschützt sein. Nach Erschöpfung des Bereichs meldet MariaDB einen Fehler.

