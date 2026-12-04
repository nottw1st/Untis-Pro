# Untis Pro

Deutschsprachige Stundenplan-App für iPad und Browser. Die Website ist statisch und lässt sich als PWA installieren. Sie verwendet von dir bereitgestellte, schulisch erlaubte Plandaten.

## Bedienung

| Bereich | Funktionen |
| --- | --- |
| **Übersicht** | Aktuelle und nächste Stunde deiner Klasse sehen. Unter **Räume jetzt** stehen freie und belegte Räume nach Gerätezeit. |
| **Stundenplan** | Lehrkraft, Kürzel, Raum, Turnhalle, Klasse oder Kurs suchen. Zwischen Jetzt, ganzer Tag, Datum mit Uhrzeit und Wochenplan wechseln. |
| **Räume** | Einen Raum zu einem Datum und einer Uhrzeit prüfen. Überschneidungen werden markiert. |
| **Einstellungen** | JSON importieren oder exportieren, Screenshots prüfen, Einträge pflegen, Namen zuordnen und Stundenzeiten ändern. |

Unter **Einstellungen → Datensicherung → Beispieldaten laden** gibt es fiktive Daten zum Ausprobieren. Sie sind für den 3. und 4. Dezember 2026 eingetragen.

## Plandaten importieren

- **JSON** über **Einstellungen → Datensicherung → JSON-Backup wählen** öffnen. Nach Prüfung des Dateinamens und der Zahl der Einträge mit **Backup übernehmen** bestätigen. Ein Backup ersetzt den vorhandenen Plan auf diesem Gerät.
- **PNG, JPG oder PDF** über **Einstellungen → Screenshots importieren** öffnen. Die OCR läuft im Browser und füllt Felder für die Prüfung vor. Bei PDFs wird die erste Seite verarbeitet. Prüfe jede Zeile und ergänze fehlende Felder, bevor du sie speicherst. Die App speichert die strukturierten Einträge.
- **Manuelle Änderungen** findest du unter **Einstellungen → Einträge**. Einmalige Termine alter Wochen lassen sich dort archivieren oder löschen. Wochenplan und Sprechstunden können sich ab einem Startdatum wöchentlich wiederholen.

## Lokal starten

Du brauchst Node.js 22.12 oder neuer.

```bash
npm ci
npm run dev
```

Öffne die Adresse, die Vite ausgibt. Mit `npm run build` erstellst du die Website in `dist/`. Mit `npm run preview` kannst du den Build lokal prüfen.

## GitHub Pages

1. Den Quellcode mit der mitgelieferten Datei `.github/workflows/deploy.yml` auf den Branch `main` pushen.
2. Im Repository **Settings → Pages → Build and deployment → Source → GitHub Actions** wählen.
3. Unter **Actions → Deploy static site → Run workflow** den ersten Lauf anstoßen, falls der Push ihn bereits vor der Auswahl der Quelle ausgelöst hat. GitHub zeigt die fertige Adresse unter **Settings → Pages** an. Weitere Pushes auf `main` lösen den Build automatisch aus.
4. Die HTTPS-Adresse auf dem iPad in Safari öffnen. Über **Teilen → Zum Home-Bildschirm** lässt sie sich installieren. Sobald die lokalen OCR-Dateien und der Service Worker geladen sind, kann die installierte App offline arbeiten.
5. Die separat gespeicherte Plandatei auf dem iPad in der App importieren. Browser speichern Daten je Gerät und Website-Adresse.

Der Workflow übernimmt den vom Pages-Projekt vorgegebenen Basispfad. Die OCR-Dateien werden beim Build mitgeliefert und von derselben Website geladen. Auf GitHub gehören der Quellcode und die fiktiven Beispieldaten. Echte Plandaten, Screenshots, private Testdateien und Backups gehören in die lokale Ablage.

## Datenschutz und Grenzen

Die App speichert den Plan lokal im Browser. Vor einem Gerätewechsel oder dem Löschen der Browserdaten kannst du ein JSON-Backup herunterladen. Die Website verwendet kein WebUntis-Login, keine WebUntis-Cookies und keine nicht öffentlichen APIs. Sie zeigt ausschließlich die erfassten Plandaten und ersetzt keine Live-Vertretungsdaten. Ein erfasster Raum ohne Belegung zum gewählten Zeitpunkt wird als „Frei“ angezeigt. Bei widersprüchlichen Belegungen ist der Status „Unklar“.
