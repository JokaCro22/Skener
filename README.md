# Skener

Besplatna nekomercijalna usporedba cijena iz hrvatskih trgovina. Izvor su dnevni cjenici s https://www.cijene.dev/. Podaci ne potvrđuju stanje zaliha.

U postavkama repozitorija pod Pages odaberite GitHub Actions. Workflow Skener provjerava najnoviju arhivu u 06:37 i 13:37 UTC. Za ručnu objavu odaberite Actions, Skener, Run workflow. Neuspjela izgradnja ne zamjenjuje postojeću objavu.

Za lokalnu izgradnju potrebni su Node.js 24, curl i bsdtar (na Windowsu tar.exe). Pokrenite node import.mjs i node build.mjs pa poslužite mapu public putem HTTPS-a ili localhosta. Košarica i odabir trgovine spremljeni su lokalno u pregledniku.
