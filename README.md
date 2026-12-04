# Opiskelijakortti

Mobiilissa ja tietokoneen selaimessa toimiva opiskelijakorttien luontisovellus.

## Käyttö

1. Syötä ryhmän nimi ja opiskeluoikeuden aloitus- ja päättymispäivä.
2. Syötä opiskelijan nimi, ota kuva tai valitse kuva tiedostosta ja säädä rajaus.
3. Lisää kortti erään. Ryhmän tiedot säilyvät seuraavalle opiskelijalle.
4. Lataa yksittäinen JPG tai koko erä ZIP-pakettina. Jaa ZIP avaa laitteen jakovalikon suoraan tuetuissa selaimissa; muissa selaimissa paketti ladataan ja sen voi jakaa tiedostosovelluksesta. Jaa kuvat jakaa kortit ja erilliset opiskelijakuvat JPG-tiedostoina. Tiedostot valmistellaan erän muuttuessa, jotta jakaminen käynnistyy suoraan painalluksesta.

Kortin koko on 54 × 85,4 mm pystysuunnassa (1080 × 1708 px, 508 ppi). Valokuvan koko on 32 × 40 mm (640 × 800 px). ZIP sisältää Kortit- ja Kuvat-kansiot sekä tulostusohjeen. Opiskelijan erillinen valokuva nimetään opiskelijan nimellä.

Aiemmin tallennetut PNG-kortit muunnetaan JPG-muotoon ladattaessa tai jaettaessa. Kortteja ei tarvitse luoda uudelleen. JPG-viennin laatu on 98 %, ja tulostustarkkuus 508 ppi tallennetaan JFIF-otsakkeeseen.

## Paikallinen tallennus

Opiskelijatiedot ja kuvat käsitellään selaimessa ja tallennetaan IndexedDB-tietokantaan. Sovellus ei lähetä niitä automaattisesti palvelimelle. Tallennus on selain- ja sivusto-osoitekohtainen: toisessa osoitteessa, kuten esikatselupalvelussa, tehdyt kortit eivät siirry automaattisesti tähän julkaisuun. Lataa tarvittavat erät talteen ennen selaintietojen tyhjentämistä tai osoitteen vaihtamista.

Sovelluksessa ei ole omaa PIN-lukkoa eikä erillistä tiedostojen salausta. ZIP-tiedosto on salaamaton. Jakaminen siirtää tiedoston käyttäjän valitsemaan sovellukseen tai palveluun. Opiskelijakuvia tai korttierien sisältöjä ei saa tallentaa tähän julkiseen repositorioon.

## Julkaisu

GitHub Pages: Settings → Pages → Deploy from a branch → main → /docs.

Sivusto on staattinen eikä tarvitse palvelinta tai koontivaihetta. Kaikki julkaistavat tiedostot ovat docs-kansiossa. Palvelutyöntekijä tallentaa sovellustiedostot offline-käyttöä varten ensimmäisen onnistuneen latauksen jälkeen. Ensimmäinen avaus ja päivitykset edellyttävät verkkoyhteyttä.

## Tarkistukset

```sh
node --check docs/app.js
node --check docs/sw.js
node tests/export.test.cjs
```

TTS-logo on käyttäjän toimittama oppilaitoksen tunnus.

