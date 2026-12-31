# Prođi jeftinije

Besplatna nekomercijalna usporedba cijena iz hrvatskih trgovina. Izvor su dnevni cjenici s https://www.cijene.dev/. Podaci ne potvrđuju stanje zaliha.

U postavkama repozitorija pod Pages odaberite GitHub Actions. Workflow Skener provjerava najnoviju arhivu u 06:37 i 13:37 UTC. Za ručnu objavu odaberite Actions, Skener, Run workflow. Neuspjela izgradnja ne zamjenjuje postojeću objavu.

Za lokalnu izgradnju potrebni su Node.js 24, curl i bsdtar (na Windowsu tar.exe). Pokrenite node import.mjs i node build.mjs pa poslužite mapu public putem HTTPS-a ili localhosta. Košarica i odabir trgovine spremljeni su lokalno u pregledniku.

## Lokacije poslovnica

Datoteka [locations.json](locations.json) nastala je povezivanjem adresa poslovnica s podacima © [OpenStreetMap suradnici](https://www.openstreetmap.org/copyright) za Hrvatsku iz [Geofabrik izvoda](https://download.geofabrik.de/europe/croatia.html) od 29. prosinca 2026. Baza koordinata dostupna je pod licencom [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Koordinate su približne i pokazuju adresu, ne nužno ulaz. Svaka izgradnja uspoređuje aktualne cjenike s prethodnom objavom. Novi par lanca i šifre označava pojavu u cjeniku, što može uključivati povratak nakon izostanka. Promjena adrese pokreće ponovno povezivanje. GitHub Actions preuzima aktualni izvod Geofabrika i traži podudaranje naselja, ulice i kućnog broja. Za lokalni OSM uvoz pokrenite points.py uz osmium 4.4.0 i hr.osm.pbf. Bez izvoda ostali izvori i dalje rade.

Preglednik traži lokaciju na pritisak gumba. Skener računa udaljenosti na uređaju, bez slanja korisničkih koordinata poslužitelju. Trajno se pamti samo izbor poslovnice, kao i kod ručnog odabira.

Koordinate su dopunjene usporedbom naziva lanca, grada i ulice s prodajnim mjestima na karti. Korišteni su i lokatori [Bakmaz](https://www.bakmaz.hr/prodajna-mjesta), [Plodine](https://www.plodine.hr/supermarketi), [Tommy](https://www.tommy.hr/prodavaonice), [Pivac](https://www.pivac.hr/hr/prodajna-mjesta) i [OpenHours za Novalju](https://hr.openhours.com/spots?loc=NOVALJA). Uz navedene lokatore automatski se čitaju i [Konzum](https://trgovine.konzum.hr/), [Trgovina Krk](https://trgovina-krk.hr/prodavaonice/), [Boso](https://www.boso.hr/poslovnice/) i [NTL](https://ntl.hr/prodajna-mjesta/). U mapi dnevnih cijena coverage.json navodi pokrivenost, broj zapisa iz svakog izvora, nove poslovnice i one bez koordinata. Prethodna lokacija može se ponovno koristiti samo za isti lanac, šifru, grad i adresu. Udaljenost je zračna. Nisu obuhvaćene sve lokacije.

Za Novalis se koriste [službeni cjenici](https://novalis.hr/info-o-cijenama/) prodajnih mjesta Hiper prehrana i Novalis Expres za isti datum kao ostali cjenici. Ako za taj dan datoteka nije dostupna, ta se poslovnica preskače. Podaci iz cjenika ne potvrđuju raspoloživost artikla.

### Dodatni izvori koordinata

Koriste se javni lokatori [Tiska](https://lokator.tisak.hr/), [Kauflanda](https://www.kaufland.hr/usluge/poslovnica.html), [Lidla](https://www.lidl.hr/s/hr-HR/trazilica-trgovina/), [iNovina](https://inovine.hr/lokator-prodajnih-mjesta/), [Trgocentra](https://trgocentar.com/prodajna-mjesta/) i [Ribole](https://ribola.hr/poslovnice/). Dodatne lokacije za SPAR, Studenac i ostale lance dolaze iz [javne tablice poslovnica projekta Cijene API](https://github.com/senko/cijene-api/blob/main/enrichment/stores.csv) uz provjeru lanca, šifre, mjesta i adrese.

Za [Studenac](https://www.studenac.hr/trgovine) se uz adrese mogu koristiti i približna podudaranja s trgovinama na OpenStreetMapu. Ako u naselju postoji jedna poslovnica u cjeniku i jedna označena trgovina tog lanca unutar 700 m od središta, provjeravaju se dostupni podaci o adresi i šifri. Koristi se točka trgovine. Dvosmisleni rezultati se preskaču. Provjere se pokreću naredbom `node --test geo.test.mjs`.
Za slučaj nedostupnosti lokatora datoteka tisak-gps.json sadrži dodatne koordinate s javnog lokatora Tiska od 31. prosinca 2026. Preuzimaju se samo za istu šifru, grad i adresu, nakon provjere aktualnih podataka.
