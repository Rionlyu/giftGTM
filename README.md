# giftGTM

Codex dobiera prezenty na podstawie notatek o relacjach i lokalnego katalogu. Na jednej planszy można sprawdzić, skąd wzięła się propozycja, ile kosztuje z dostawą i czy dotrze przed urodzinami.

Wersja demonstracyjna obejmuje 10 fikcyjnych osób i 10 przykładowych ofert. Nie wymaga konta w sklepie ani kluczy API. **Zakupy i płatności są wyłączone.**

## Szybkie demo bez integracji

Uruchom `node giftGTM-demo/delivery/quick.mjs` i otwórz plik `giftGTM-demo/delivery/dist/giftgtm-demo.html`. Wszystko działa offline, bez kont, kluczy i serwera. Wybierz punkt, obejrzyj symulację dostawy i kliknij **Otwórz skrytkę**. Przycisk **Powtórz demo** rozpoczyna pokaz od początku. Decyzje nie trafiają do systemów dostawców.

### Example prompt for Codex

> Run giftGTM in offline demo mode. I’m giving a three-minute product pitch and want to change slides myself without checking my phone for the time. Show me the presentation remote with a vibrating timer (PG-725), explain why it fits, and check the total against my PLN 500 budget, including delivery. Then open the interactive pickup demo so I can choose a parcel locker, watch the simulated delivery, and open the locker. Don’t send emails, call external APIs, or place real orders.

## Przykładowy prompt do Codexa

Otwórz repozytorium w Codexie z dostępnym Node.js. Pierwszą próbę możesz uruchomić bez instalacji zależności i bez GTM Braina. Wklej cały akapit.

> Uruchom test giftGTM offline na 19 grudnia 2026 r. zgodnie z giftGTM-demo/README.md. Sprawdź, kto w ciągu 14 dni ma urodziny. Przeanalizuj nasze relacje i określ budżet dla każdej osoby. Dobierz po jednym prezencie z katalogu, uwzględniając dostawę i termin. Jeśli brakuje trafnej oferty, napisz „brak dopasowania”. Pokaż interaktywną planszę w czacie z ilustracjami, uzasadnieniem, sumą i przyciskami „KUP (demo)” oraz „Szukaj nowego prezentu”. Podaj linki do ofert. Niczego nie kupuj ani nie wysyłaj.

## Jak korzystać z planszy

- **Nazwisko** zmienia kartę. Kliknij ilustrację, żeby ją powiększyć. Pod przyciskami znajdziesz szczegóły oferty i relacji.
- **KUP (demo)** pokazuje symulację dla wybranej osoby. Nie składa zamówienia, nie zapisuje zgody ani nie obciąża konta.
- **Szukaj nowego prezentu** otwiera prośbę do Codexa o inną propozycję. Dotychczasowy produkt zostaje wykluczony dla tej osoby. Jeśli aplikacja nie obsługuje akcji z planszy, skopiuj wyświetlony tekst do czatu.
- **Przygotuj zaproszenia urodzinowe** zbiera wybrane produkty z całej planszy, pomija osoby bez oferty i sprawdza sumę. Codex przygotowuje podgląd wiadomości. Wysłanie wymaga wskazania odbiorców i wyraźnego polecenia.

## Prywatny test odbioru

Uruchom `node giftGTM-demo/delivery/local.mjs` i otwórz link z terminala. Możesz wyszukać testowy Paczkomat, potwierdzić go lub zrezygnować. Ten podgląd działa lokalnie i nie wymaga kluczy.

> Zatwierdzam do symulacji propozycje urodzinowe z planszy. Przygotuj osobne linki z terminem ważności i podgląd maili według giftGTM-demo/delivery/README.md. Sprawdź sumę z dostawą. Pomiń osoby bez dopasowania. Nie wysyłaj wiadomości ani niczego nie kupuj.

[Instrukcja prywatnego demo z e-mailem, Geowidget, Goody Sandbox i ShipX Sandbox](giftGTM-demo/delivery/README.md)

## Próba z GTM Brainem

Najpierw wykonaj [import fikcyjnych kontaktów do oddzielnego Braina](giftGTM-demo/README.md#import-do-gtm-braina). Następnie wklej poniższy prompt.

> Uruchom test giftGTM na 19 grudnia 2026 r. zgodnie z giftGTM-demo/README.md. Użyj wyłącznie lokalnego Braina „giftGTM Demo” i zestawu giftgtm-fiction-v1. Pokaż urodziny w ciągu 14 dni na interaktywnej planszy. Uzasadnij wybory na podstawie notatek, pokaż limity i koszt z dostawą, dodaj linki do ofert. Bez zakupów.

[Instrukcja testu i reguły budżetu](giftGTM-demo/README.md) · [Katalog produktów](giftGTM-demo/products.json) · [Plan MVP](prezenty-mvp.md)
