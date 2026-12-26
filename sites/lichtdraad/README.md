# lichtdraad.nl

Korte films, en films bij liedjes, deels voor kinderen van de lagere school.
Vormgeving "De draad": nacht en krijt, met een lijn van licht die van film naar
film loopt (`src/components/draad.tsx`, tokens in `src/app/globals.css`).

Alles komt uit de contentstore: de startpagina is `home`, het menu is `main`,
een film is een gewone pagina onder `films/`. De beginteksten staan in
`content/`. Zonder `DATABASE_URL` leest de site die map direct; met een database
seed je ze één keer en bewerk je daarna in de admin.

Eigen widgets, alle server-only: `film` (op de filmpagina: gegevens voor de lijsten,
met het jaarfeest), `opening` (filmbeeld over de volle breedte), `draad` (films om en
om) en `liedjes`. De lijsten volgen de kalender (`src/lib/jaarfeesten.ts`).

## Films en geluid

De films en geluidsbestanden zijn te groot voor git en staan ook niet in de
mediabibliotheek (die kent geen video). Het zijn losse bestanden onder
`/media/`:

- lokaal in `public/media/` (genegeerd door git);
- live in `/srv/lichtdraad-media/`, rechtstreeks door Caddy geserveerd
  (`deploy/vps/Caddyfile.snippet`), zodat spoelen werkt en een uitrol ze niet
  raakt.

Webversie van een film maken:

```bash
ffmpeg -i bron.mp4 -c:v libx264 -crf 24 -maxrate 5M -bufsize 10M \
	-vf "scale=1920:-2,fps=30" -pix_fmt yuv420p -c:a aac -b:a 160k \
	-map_metadata -1 -movflags +faststart public/media/naam.mp4
```

Geef een nieuwe versie van een film een nieuwe bestandsnaam: browsers bewaren
de oude een tijd.

## Partituur bij een film

De standaardwidget *Score* tekent de muziek mee met de film. Het
partituurbestand (JSON) en de `.mid`-bestanden horen in de mediabibliotheek:
`/media/` staat live buiten de container, dus daar kan de widget niet lezen.
Songbestanden (`.mmbsong.zip`) neemt de bibliotheek niet aan; die staan met de
partijen in `/media/songs/` en `/media/midi/`, ook buiten git. Caddy laat de
MusicBrain-editor daar toe (CORS, `deploy/vps/Caddyfile.snippet`).

De partituren zelf staan niet in git: het zijn de noten van andermans liedjes.
Een pagina verwijst naar `asset:partituur-<film>`; het bestand voeg je toe in de
admin, of met `npm run put:media --workspace=lichtdraad -- <bestanden>` (live: zie
`docs/deploy-vps.md`; `--replace` vervangt een bestaand bestand). Zonder het bestand toont de pagina alleen de film.

Proefpagina met verzonnen muziek, alleen lokaal (live een 404):

```bash
node sites/lichtdraad/scripts/proef-partituur.mjs   # maakt public/media/proef/, vraagt ffmpeg
npm run dev:lichtdraad                              # http://localhost:3960/proef/partituur
```

Nog `noindex` (`src/app/layout.tsx`).

## Lokaal

```bash
npm run dev:lichtdraad      # http://localhost:3960
```

Met een eigen database (eenmalig aanmaken in de lokale Postgres):

```bash
docker exec -it imprint-engine-pg-1 psql -U imprint -c "CREATE DATABASE lichtdraad"
DATABASE_URL=postgres://imprint:imprint-dev@localhost:5434/lichtdraad npm run db:migrate:pg
DATABASE_URL=postgres://imprint:imprint-dev@localhost:5434/lichtdraad \
	npm run db:seed -- --site=lichtdraad --only=site,page,menu --lang=nl
```

Op de VPS: zie "lichtdraad.nl" in `docs/deploy-vps.md`.
