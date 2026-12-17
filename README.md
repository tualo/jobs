# Jobs Package

## Kalkulation kopieren

Wählen Sie vor dem Kopieren einen Ziel-Job aus der Auswahlliste. Nach einer
erfolgreichen Kopie schließt sich der Kopierdialog und der Browser kehrt zur
vorherigen Ansicht zurück. Die aufrufende Liste wird kurz darauf neu geladen.
Bei einem aktiven Referenzreiter wird dessen Liste statt der Hauptliste neu
geladen. Der Zielauftrag wird nicht automatisch geöffnet.

## Freigabespalte für Angebote

[release_angebot_column.sql](src/sql/release_angebot_column.sql) in der
DS-Datenbank ausführen. In der Classic-Listenüberschrift den Spaltentyp
`tualo_job_release_angebot_column` (ohne `widget.`) einstellen und die
generierte DS-Liste neu laden. Die Freigabe wird erst nach Bestätigung
ausgeführt; der Datensatz muss das Feld `id` enthalten. Das Feld
`release_signature` bestimmt das Symbol: Kreis mit Häkchen bei Freigabe,
leerer Kreis ohne Freigabe. Beide Symbole öffnen den Bestätigungsdialog.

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

## Abweichende Beleganschrift

Für benannte Angebote und Rechnungen öffnet **Beleganschrift** die abweichenden
Anschriften des aktuellen Empfängers. Die Auswahl gilt für den Dokumenttitel
dieser Belegart, auch für gerade ausgeblendete Positionen desselben Dokuments.
Sie ist sofort in der Vorschau sichtbar und wird über **Speichern** übernommen.
Beim Erstellen des Belegs wird sie als `address` übertragen; der Empfängerbezug
bleibt unverändert. **Standardanschrift** entfernt die Auswahl wieder. Änderungen
im Adressstamm ersetzen eine bereits gespeicherte Beleganschrift nicht.

Vor der Nutzung in dieser Reihenfolge ausführen:
[view_extended_editor_relation.sql](src/sql/view_extended_editor_relation.sql)
und [view_job_calculation_to_report.sql](src/sql/view_job_calculation_to_report.sql).
Die Benutzergruppen benötigen Leserecht auf
`view_extended_editor_relation_angebot` bzw. `view_extended_editor_relation_rechnung`.
Anschließend die generierten DS-Modelle neu laden.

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

