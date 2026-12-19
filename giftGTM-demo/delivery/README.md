# Odbiór prezentu w prywatnym demo

## Szybka prezentacja offline

W folderze `giftGTM-demo` uruchom `node delivery/quick.mjs`. Otwórz `delivery/dist/giftgtm-demo.html` w przeglądarce. Zdjęcie i przykładowe punkty są osadzone w pliku. Symulacja obejmuje wybór punktu, zamówienie, nadanie, odbiór i ponowny pokaz. Można też zrezygnować. Rozpoczyna się od prezentu PG-725, bez sprawdzania tokenów zaproszeń i bez zapisywania decyzji na serwerze.

Na prywatnym Sites użyj `node quick.mjs --site` zamiast `node build.mjs`, po skopiowaniu plików `quick.html`, `quick.mjs` i katalogu `ilustracje` do projektu z manifestem Sites. Ta wersja udostępnia wyłącznie stronę pokazu pod adresem głównym. Wszystkie linki z maili prowadzą wtedy do tej samej prezentacji. Plik `points.json` z lokalnymi przykładami jest opcjonalny.

## Opcjonalny test integracji

Na planszy wybierz **Przygotuj zaproszenia urodzinowe**. Codex przygotuje wiadomości dla osób z dopasowaniem. Odbiorca otwiera własny link, wyszukuje punkt i potwierdza wybór albo rezygnuje. Samo otwarcie linku nie zapisuje decyzji.

Wszystkie zewnętrzne wywołania w kodzie prowadzą do środowisk testowych. Goody Sandbox i ShipX Sandbox tworzą dwa osobne rekordy. Nie ma płatności, zamówienia kuriera ani fizycznego przekazania paczki z Goody do InPost. Serwer nigdy nie wysyła adresu e-mail odbiorcy do dostawców.

## Podgląd na swoim komputerze

W katalogu `giftGTM-demo` uruchom poniższe polecenia w Node.js 24.

```sh
node test.mjs
node --test delivery/test.mjs
node delivery/local.mjs
```

Otwórz adres z terminala. To jednorazowa próba z przykładowym produktem i bazą w pamięci. Serwer nasłuchuje tylko na 127.0.0.1. Zatrzymanie procesu kończy sesję. Bez zmiennej `INVITATIONS` proces wyłącza wysyłanie do Goody i ShipX, nawet jeśli środowisko zawiera klucze.

## Jak przygotować partię zaproszeń

1. Zachowaj datę i tryb planszy. Użyj wyłącznie zatwierdzonych par `id` i `sku` oraz zatwierdzonej sumy z dostawą. Pomiń osoby bez dopasowania. Poniższe dane służą wyłącznie do odtworzenia testu offline.
2. Przekaż obiekt JSON na standardowe wejście. W trybie `--brain` dołącz pole `notes` jak dla `board.mjs`. Skrypt uruchamia ponownie `preview.mjs`, sprawdza duplikaty, urodziny, warunki oferty i sumę. Nie wypisuj wyniku w publicznym logu.

```sh
umask 077
echo '{"approved":[{"id":"C01","sku":"PG-725"},{"id":"C03","sku":"PG-854"}],"total":481}' |
  node delivery/invite.mjs https://demo.example.org 2026-12-19 --snapshot > delivery/links.json
```

3. Zastąp domenę przykładu adresem prywatnego wdrożenia bez ukośnika na końcu. Wynik zawiera `links` z adresami ważnymi 72 godziny, termin `expires` i obiekt `invitations`. Do sekretu serwera `INVITATIONS` przekaż wyłącznie ten ostatni obiekt jako JSON. Są w nim skróty tokenów, SKU i terminy. Zachowaj inne aktywne zaproszenia, chyba że chcesz je unieważnić. Nigdy nie commituj plików z linkami.
4. Dopasuj adres testowy do identyfikatora na podstawie polecenia użytkownika. Nie szukaj prywatnych adresów w notatkach. W [szablonie](email.html) zastąp `{{url}}` pełnym indywidualnym linkiem wraz z fragmentem po # i `{{expires}}` terminem w strefie Europe/Warsaw. Po wyraźnym poleceniu wysyłki do wskazanych odbiorców użyj połączonego Gmaila. Wyślij osobną wiadomość do każdego adresata, bez kopii do pozostałych osób. Tryb właściciela Sites działa wyłącznie po zalogowaniu na konto właściciela demo.
5. Przed wysyłką sprawdź otwarcie oraz wyszukiwanie punktu bez potwierdzania wyboru. Nie udostępniaj adresów localhost. Do testu zapisu użyj osobnego zaproszenia.

Przykładowy prompt do testu jednej wiadomości po skonfigurowaniu prywatnego wdrożenia

> Dla zatwierdzonej oferty C01 przygotuj prywatne zaproszenie giftGTM z terminem 72 godzin. Sprawdź wyszukiwanie punktów. Wyślij jeden e-mail na mój adres testowy wskazany w tej rozmowie. Nie wybieraj punktu za mnie. Użyj wyłącznie środowisk testowych. Bez rzeczywistych zakupów i wysyłek.

## Serwer i klucze

Kod działa lokalnie przez `node --env-file=.env delivery/local.mjs` lub jako Worker z bazą D1. Tryb lokalny z własnymi zaproszeniami zapisuje wybory w `delivery/local.sqlite`. Nie udostępniaj plików bazy. Dla Sites użyj osobnego prywatnego projektu z przypisaniem `d1` równym `DB`. Skopiuj do niego `index.html`, `app.js`, `providers.mjs`, `worker.mjs`, `build.mjs`, `drizzle/`, katalog ilustracji oraz `products.json`. Uruchom `node build.mjs` po ustawieniu identyfikatora w `.openai/hosting.json`. Dołącz migracje z `drizzle/` przez narzędzie pakowania Sites. Po każdej zmianie sekretów wdroż wersję ponownie.

| Zmienna | Znaczenie |
|---|---|
| `INVITATIONS` | Obiekt JSON z wygenerowanymi skrótami. Nie zawiera adresów, nazwisk ani notatek. |
| `GEOWIDGET_SANDBOX_TOKEN` | Publiczny token mapy [Geowidget v5](https://dokumentacja-inpost.atlassian.net/wiki/spaces/PL/pages/50069505/Geowidget%2Bv5) z testowego Managera Paczek dla domeny demo. Tylko ten token jest dostępny dla widżetu. |
| `GOODY_SANDBOX_KEY` | Klucz [Commerce API](https://developer.ongoody.com/commerce-api/authentication) z aplikacji na sandbox.ongoody.com. |
| `GOODY_PG_725`, `GOODY_PG_854` itd. | Identyfikator uzgodnionego odpowiednika SKU w [katalogu Goody Sandbox](https://developer.ongoody.com/commerce-api/access-the-catalog). Lokalne ceny i produkty są fikcyjne. Przy braku odpowiednika pozostaw zmienną pustą. |
| `SHIPX_SANDBOX_TOKEN`, `SHIPX_SANDBOX_ORG` | Token i numeryczne ID organizacji z [Managera Paczek Sandbox](https://sandbox-manager.paczkomaty.pl/auth/register). Po aktywacji uzupełnij wymagane dane konta i sprawdź saldo testowe. |

Bez tokenu mapy działa lista z [ShipX Sandbox](https://sandbox-api-shipx-pl.easypack24.net/v1/points). W katalogu `delivery` możesz uruchomić `node points.mjs Warszawa Poznań Kraków`, aby zapisać do `points.json` pierwszą stronę wyników dla każdego miasta. W razie awarii API włącz tę kopię w kompilacji, kopiując plik do katalogu projektu obok `build.mjs`. Lista jest wtedy ograniczona i wyraźnie opisana. Pusta odpowiedź działającego API ma pierwszeństwo przed kopią. Dane testowe mogą różnić się od rzeczywistych lokalizacji.

## Co dzieje się po kliknięciu

Serwer sprawdza kod i funkcję odbioru punktu. Zapisuje pierwszą decyzję w tabeli `choices` pod skrótem tokenu. Po rezygnacji nie wywołuje dostawców. Jeśli brakuje kluczy lub przypisania produktu, wybór pozostaje zapisany. Po uzupełnieniu konfiguracji i odświeżeniu ważnego zaproszenia można kontynuować test.

Dopiero po potwierdzeniu punktu przy pełnej konfiguracji powstaje [zamówienie Goody](https://developer.ongoody.com/commerce-api/create-an-order) dla fikcyjnego odbiorcy z metodą `link_multiple_custom_list`. Goody nie wysyła wiadomości. Po statusie `complete` aplikacja tworzy [testową przesyłkę ShipX](https://dokumentacja-inpost.atlassian.net/wiki/spaces/PL/pages/11731061/Tworzenie+przesy+ki+w+trybie+uproszczonym). Wymiary paczki są symulowane. Identyfikatory nadane przez dostawców pozostają w bazie.

Podwójne kliknięcie nie zleca drugiego zakupu. Po błędzie lub przerwaniu połączenia w trakcie zapisu sprawdź rekord i panele dostawców przed dalszymi działaniami. Aplikacja nie powtarza automatycznie żądania o nieznanym wyniku. Wygaśnięcie linku blokuje dostęp do decyzji, ale nie usuwa jej z bazy.
