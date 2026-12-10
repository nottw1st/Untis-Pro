# Untis Pro

Untis Pro ist eine unabhängige Stundenplan-App für iPad und Browser. Du kannst damit eigene Wochenpläne durchsuchen, Sprechstunden finden und nachsehen, welche Räume laut Plan frei sind.

**[Untis Pro im Browser öffnen](https://nottw1st.github.io/Untis-Pro/)**

## Raumfinder und Schuljahresfortschritt

Unter **Räume → Raumfinder** wählst du Datum, Uhrzeit und Dauer in Minuten. Die Liste enthält Räume ohne eingetragene Belegung im gesamten Zeitraum. Unvollständige Pläne können zu falschen Freimeldungen führen.

Unter **Tools → Schuljahresfortschritt** wählst du dein Bundesland beim ersten Aufruf, sofern das Backup noch keinen Zeitraum vorgibt. Später änderst du die Auswahl unter **Einstellungen → Schuljahr**. Die App nutzt die [Sommerferien der KMK](https://www.kmk.org/service/ferienregelung.html) für die Schuljahre 2025/26 bis 2029/30 auch offline. Sie zählt die Kalendertage vom ersten Montag bis Freitag nach den Sommerferien bis zum letzten Wochentag vor den nächsten Sommerferien. Während der Sommerferien bleibt der Fortschritt bei 100 %. Regionale Abweichungen und spätere Jahre kannst du mit **Benutzerdefiniert** eintragen.

Das JSON-Backup enthält beispielsweise `"schoolYear":{"state":"BY","mode":"auto"}` für Bayern. Ein eigener Zeitraum sieht so aus `"schoolYear":{"state":"BY","mode":"custom","start":"2026-09-15","end":"2027-07-30"}`. Ältere Backups bleiben lesbar.

Unter **Einstellungen → Erscheinungsbild → Sprache** wechselst du zwischen Deutsch und Englisch. Die Sprache bleibt auf diesem Gerät. Eigene Plandaten bleiben im Original erhalten.

## Notenspiegel unter Tools

Gib die Anzahl der benoteten Arbeiten und den veröffentlichten Schnitt mit allen Nachkommastellen ein. Wähle für jede Note von 1 bis 6 eine Anzahl. „–“ bedeutet unbekannt, „0“ schließt die Note aus. Positive Zahlen sind standardmäßig Mindestzahlen. Wenn du die genauen Häufigkeiten kennst, wähle „Genau so viele“.

Der Rechner zeigt eine passende Beispielverteilung und für jede Note die kleinste und größte mögliche Anzahl. Alle Arbeiten zählen gleich. Die Spannen berücksichtigen die Rundung des Schnitts und gelten einzeln. Die Eingaben bleiben bis zum Neuladen im Browser und gehören nicht zum Planbackup.

## In zwei Minuten ausprobieren

1. Öffne die App und wähle **Einstellungen → Datensicherung → Beispieldaten laden**. Die App startet mit einem leeren Plan. Die Beispieldaten sind fiktiv.
2. Öffne **Stundenplan** und suche nach **Müller**, **MUE**, **B2.14** oder **7b**.
3. Wähle **Ganzer Tag** und stelle den **3. Dezember 2026** ein. Dort findest du zum Beispiel Mathematik von **08:00 bis 08:45** und eine Sprechstunde von **09:55 bis 10:40**. Unter **Räume** kannst du `B2.14` zum Beispiel um **08:15** oder **08:45** prüfen.

## Im Schulalltag verwenden

| Bereich | Funktionen |
| --- | --- |
| **Übersicht** | Aktuelle und nächste Stunde deiner Klasse sehen. Unter **Räume jetzt** stehen freie und belegte Räume nach Gerätezeit. |
| **Stundenplan** | Lehrkraft, Kürzel, Raum, Turnhalle, Klasse oder Kurs suchen. Zwischen Jetzt, ganzer Tag, Datum mit Uhrzeit und Wochenplan wechseln. |
| **Räume** | Einen Raum zu einem Datum und einer Uhrzeit prüfen. Überschneidungen werden markiert. |
| **Einstellungen** | Erscheinungsbild wählen, JSON importieren oder exportieren, Screenshots prüfen, Einträge pflegen und Stundenzeiten ändern. |

Tippe in der Suche auf einen Lehrkraftvorschlag, um den Wochenplan von Montag bis Freitag zu öffnen. Unter **Übersicht → Meine Klasse** wählst du die Klasse für deine aktuelle und nächste Stunde aus.

Unter **Einstellungen → Erscheinungsbild** kannst du **System**, **Hell** oder **Dunkel** wählen. In der Hauptnavigation kannst du einen Bereich antippen oder den Auswahlregler hinüberziehen. Der Schalter **Glas-Effekte** steuert Lichtbrechung und Reflexe in der Navigation.

## Eigene Plandaten hinzufügen

Verwende nur Pläne, die du mit Erlaubnis deiner Schule verarbeiten darfst.

- **JSON-Backup** öffnest du unter **Einstellungen → Datensicherung → JSON-Backup wählen**. Prüfe Dateiname und Anzahl der Einträge und tippe auf **Backup übernehmen**. Das Backup ersetzt den vorhandenen Plan auf diesem Gerät. Über **JSON-Backup exportieren** sicherst du deinen aktuellen Stand.
- **Screenshots und PDFs** öffnest du unter **Einstellungen → Screenshots importieren**. Wähle PNG, JPG oder PDF. Bei PDFs liest die lokale Texterkennung die erste Seite. Prüfe Datum, Zeiten, Fach, Lehrkraft und Raum in der App, ergänze fehlende Angaben und speichere die geprüften Zeilen.
- **Einzelne Stunden und Sprechstunden** kannst du unter **Einstellungen → Einträge → Eintrag anlegen** erfassen. Wähle den passenden Typ und bei Bedarf **Wiederholung ab Datum**. Dort kannst du auch vorhandene Einträge bearbeiten und einmalige Termine alter Wochen archivieren.

## Auf dem iPad installieren

Öffne die App in Safari und wähle **Teilen → Zum Home-Bildschirm**. Wenn Safari **Als Web-App öffnen** anbietet, aktiviere die Option und tippe auf **Hinzufügen**. Nach dem ersten vollständigen Laden kann die App auch offline arbeiten. Auf einem neuen Gerät kannst du deinen Plan aus einem JSON-Backup importieren.

## Datenschutz und Grenzen

Die App braucht kein Konto. Sie verarbeitet und speichert Pläne lokal im Browser. Vor einem Gerätewechsel oder dem Löschen der Browserdaten kannst du ein JSON-Backup exportieren. Untis Pro verwendet keine WebUntis-Zugangsdaten oder privaten APIs. Die App zeigt den eingetragenen Plan. **Frei** bedeutet, dass für den Raum gerade keine Belegung eingetragen ist. Überschneidungen werden als **Unklar** markiert. Live-Vertretungen erscheinen nur, wenn du sie in deinen Plan einträgst.

## Für Entwicklerinnen und Entwickler

### Lokal starten

Du brauchst Node.js 22.12 oder neuer.

```bash
npm ci
npm run dev
```

Öffne die Adresse, die Vite ausgibt. Mit `npm run build` erstellst du die Website in `dist/`. Mit `npm run preview` kannst du den Build lokal prüfen.

### Eigene GitHub-Pages-Version veröffentlichen

1. Den Quellcode mit der mitgelieferten Datei `.github/workflows/deploy.yml` auf den Branch `main` pushen.
2. Im Repository **Settings → Pages → Build and deployment → Source → GitHub Actions** wählen.
3. Unter **Actions → Deploy static site → Run workflow** den ersten Lauf anstoßen, falls der Push ihn bereits vor der Auswahl der Quelle ausgelöst hat. GitHub zeigt die fertige Adresse unter **Settings → Pages** an. Weitere Pushes auf `main` lösen den Build automatisch aus.

Der Workflow liefert die Dateien für die lokale Texterkennung mit. Die App verwendet relative Pfade und funktioniert auch in einem Pages-Unterverzeichnis. Halte echte Pläne, Screenshots und Backups aus dem öffentlichen Repository und dem Pages-Build heraus. Der [Quellcode steht unter AGPL-3.0](LICENSE).

## Optional automatisch von GitHub aktualisieren

Unter **Einstellungen → Datensicherung** den Link https://github.com/NAME/REPO eingeben, prüfen und die Übernahme bestätigen. Im Hauptordner des Standardbranches muss genau eine JSON-Datei im Backupformat liegen. Die erste Übernahme ersetzt den lokalen Plan. Vorher bei Bedarf exportieren.

Nur für öffentlich freigegebene Daten verwenden. Der Abruf erfolgt ohne Anmeldung über die öffentliche GitHub-API und raw.githubusercontent.com. GitHub sieht die IP-Adresse. Es gibt keinen Upload und keine Synchronisierung in Gegenrichtung. Private Repositories werden nicht unterstützt.

Die App prüft beim Öffnen und bei Rückkehr in den Vordergrund (frühestens nach einer Minute) sowie alle 15 Minuten bei sichtbarer App. Offline bleibt der letzte Plan nutzbar. Änderungen am lokalen Plan oder ein leeres Update erfordern eine Bestätigung in der Datensicherung. Das persönliche Schuljahr bleibt bei Folgeupdates erhalten. „Verbindung trennen“ beendet die Aktualisierung und behält die Plandaten.
