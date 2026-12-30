# Skener

Besplatna nekomercijalna usporedba cijena iz hrvatskih trgovina. Izvor su dnevni cjenici s https://www.cijene.dev/. Podaci ne potvrđuju stanje zaliha.

U postavkama repozitorija pod Pages odaberite GitHub Actions. Workflow Skener provjerava najnoviju arhivu u 06:37 i 13:37 UTC. Za ručnu objavu odaberite Actions, Skener, Run workflow. Neuspjela izgradnja ne zamjenjuje postojeću objavu.

Za lokalnu izgradnju potrebni su Node.js 24, curl i bsdtar (na Windowsu tar.exe). Pokrenite node import.mjs i node build.mjs pa poslužite mapu public putem HTTPS-a ili localhosta. Košarica i odabir trgovine spremljeni su lokalno u pregledniku.

## Lokacije poslovnica

Datoteka [locations.json](locations.json) nastala je povezivanjem adresa poslovnica s podacima © [OpenStreetMap suradnici](https://www.openstreetmap.org/copyright) za Hrvatsku iz [Geofabrik izvoda](https://download.geofabrik.de/europe/croatia.html) od 29. prosinca 2026. Baza koordinata dostupna je pod licencom [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Koordinate su približne i pokazuju adresu, ne nužno ulaz. Promjena adrese ili identifikatora zahtijeva ponovno povezivanje lokacije. Dnevno se osvježavaju cjenici, a baza koordinata je zasebna.

Preglednik traži lokaciju na pritisak gumba. Skener računa udaljenosti na uređaju, bez slanja korisničkih koordinata poslužitelju. Trajno se pamti samo izbor poslovnice, kao i kod ručnog odabira.
