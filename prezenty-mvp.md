# Prezenty dla kontrahentów w Codexie

**Rekomendacja do MVP** · Jeden własny skill zapisany w demonstracyjnym GTM Brainie i jedno cykliczne zadanie Codexa. Codex jest jedynym interfejsem. Pierwszy test kończy się zapisaną decyzją człowieka i symulacją zamówienia. Wszystkie osoby, sygnały, ceny i kwoty w planie są fikcyjne.

## Co zobaczy opiekun klienta

> **Marta ma urodziny 2 stycznia, za 14 dni.**  
> Na dwóch ostatnich spotkaniach mówiła, że nagrywa technikę przysiadów, a telefon opiera o butelkę.  
> Proponuję **magnetyczny uchwyt na telefon do stojaka treningowego**. Marta będzie mogła przymocować telefon do stojaka i ustawić kadr.  
> Oferta P02 · 79 zł + 15 zł dostawy = **94 zł** · limit 500 zł · przewidywana dostawa 22 grudnia.  
> Źródło dopasowania — notatki opiekuna z 3 i 16 grudnia. Limit wynika z 24 000 zł przychodu od firmy w ostatnich 12 miesiącach.  
> **G01** · Zatwierdź symulację za 94 zł / Zaproponuj coś innego / Pomiń tę okazję.

W docelowej wiadomości nazwa oferty prowadzi do konkretnej pozycji w lokalnym katalogu. Po przejściu na prawdziwe produkty prowadzi do oferty sprzedawcy. Odpowiedź „Zatwierdzam G01 za 94 zł” zamyka tę wersję propozycji. Brak odpowiedzi pozostawia ją w kolejce.

**Najlepszy moment pokazu** to pytanie „Dlaczego tylko 94 zł, skoro mamy 500 zł?”. Agent powinien przywołać problem z telefonem. Droższa torba treningowa mieści się w limicie, ale nic z rozmów nie wskazuje, że Marta jej potrzebuje. Budżet wyznacza górną granicę.

## Wybór rozwiązania

| Wariant | Co daje | Kiedy go wybrać |
|---|---|---|
| **Własny skill w GTM Brainie** | Wspólne instrukcje dla zespołu, odczyt notatek i zapis wyniku przez już dostępne narzędzia GTM Brain. Skill jest przechowywany razem z Brainem. | **Teraz.** Jeden zespół, jedno źródło wiedzy, jeden rodzaj decyzji. |
| Skill lokalny w projekcie Codexa | Można odizolować samą logikę i sprawdzić ją na lokalnych przykładach. Wymaga wskazania właściwego Braina i zapewnienia dostępu do danych. | Jeśli nie da się szybko przygotować oddzielnego Braina demo. Test na samym pliku nie potwierdzi integracji. |
| Osobny plugin Codexa | Pakuje skill, zasoby i ewentualne narzędzia do instalacji w wielu środowiskach. | Gdy kolejny zespół ma zainstalować rozwiązanie niezależnie od naszego Braina albo dystrybuujemy własną integrację zakupową. |

Własny skill GTM Brain to również skill czytany przez Codexa. Można go później spakować do wtyczki. Osobną decyzją jest sposób uruchamiania. W zainstalowanej wersji GTM Brain 0.41.0 wyzwalacz wbudowanego workflow proponuje rozpoczęcie przebiegu i czeka na zgodę. Do samodzielnego wykrywania okazji lepiej zaplanować w Codexie bezpośrednie wywołanie skilla. Przy lokalnych plikach komputer i aplikacja muszą działać.

## Minimalny podział odpowiedzialności

| Element | Co jest potrzebne |
|---|---|
| GTM Brain demo | Stabilny identyfikator osoby, firma, opiekun, aktywność relacji, dzień i miesiąc urodzin, przychód firmy za 12 miesięcy z datą pomiaru, zasady przyjmowania prezentów, notatka z datą i źródłem zainteresowania. Na początek wystarczą notatki według jednego wzoru. |
| Katalog demo | 10 ofert. Każda ma identyfikator, opis zastosowania, cenę, dostawę, dostępność, przewidywany termin i odnośnik. Żadna nie ma przypisanej osoby. |
| Skill | Sprawdza okazje, stosuje ograniczenia i uzasadnia wybór. Daty, kwoty i duplikaty warto od razu sprawdzać krótkim testowalnym skryptem. Model interpretuje notatki i wybiera spośród dopuszczonych ofert. |
| Codex | Uruchamia przegląd rano, pokazuje w jednym wątku tylko nowe propozycje lub braki wymagające uwagi. Każda propozycja ma osobny numer i decyzję. |
| Historia w GTM Brain | Jedna sprawa na osobę, okazję i datę z rokiem. Zapisujemy wersję oferty, koszt, źródło, stan oraz po decyzji osobę zatwierdzającą i czas. Przed kolejnym przeglądem odczytujemy dotychczasowe decyzje. |

## Założenia do sprawdzenia na demo

- **Okazje.** Codziennie o 9.00 czasu polskiego sprawdzamy dziś i kolejne 14 dni włącznie. Uwzględniamy zmianę roku i pominięty dzień pracy. Na potrzeby demo przyjmujemy 24 grudnia jako datę świąteczną. Urodziny dotyczą aktywnych kontaktów z listy, święta tylko kluczowych firm. Przy zbiegu okazji w odstępie do 14 dni pierwszeństwo mają urodziny. Sprawdzamy również daty po końcu bieżącego okna, żeby wcześniej nie zaproponować prezentu świątecznego tej samej osobie.
- **Limit.** Przykładowo od 1 000 do 4 999,99 zł rocznego przychodu przeznaczamy maksymalnie 100 zł, od 5 000 zł maksymalnie 500 zł. Drugi próg oznacza w demo firmę kluczową. Poniżej 1 000 zł pomijamy zakup. Wliczamy dostawę i stosujemy niższy limit, jeśli ma go odbiorca. To parametry do demonstracji. Przed wdrożeniem warto przeliczyć łączny koszt na firmę, szczególnie gdy na naszej liście jest kilka osób z tej samej firmy.
- **Jakość.** Zakaz prezentów wyklucza zakup. Nieznana polityka odbiorcy, brak wiarygodnego sygnału, nieznany przychód i brak oferty z dostawą na czas wymagają wyjaśnienia. Bez zgadywania. Używamy fikcyjnych notatek i przykładowych wpisów z X.
- **Decyzja.** Zadanie cykliczne kończy się po przedstawieniu propozycji. Nie ma narzędzia do realizacji zamówień. „Inny pomysł” tworzy nową wersję, „Pomiń” zamyka okazję, „Zatwierdzam” zapisuje zgodę na wskazaną wersję. Ponowny skan lub podwójna odpowiedź nie tworzą kolejnego zamówienia.

## Próba na 10 osobach i 10 ofertach

Poniższa tabela jest kluczem do oceny wyników. Do skilla trafiają osobno notatki o relacjach i osobno przemieszany katalog. Każda osoba reprezentuje inną firmę. We wszystkich przykładach dostawa kosztuje 15 zł, trwa trzy dni i jest wliczona w ostatnią kolumnę.

| Osoba i urodziny | Przychód za 12 mies. | Sygnał z relacji | Przykład trafnego wyboru | Razem |
|---|---:|---|---|---:|
| Marta · 02.01 | 24 000 zł | Nagrywa przysiady, brakuje jej uchwytu | P02 · uchwyt magnetyczny na telefon | 94 zł |
| Jan · 29.12 | 1 000 zł | Biega po zmroku, narzeka na słabą widoczność | P07 · lampka biegowa | 89 zł |
| Ola · 13.03 | 18 000 zł | Na wyjazdach mieli kawę ręcznie, jej młynek się zepsuł | P04 · podróżny młynek do kawy | 464 zł |
| Igor · 09.04 | 7 000 zł | Po siłowni nosi mokry ręcznik razem z laptopem | P01 · torba treningowa z oddzielną komorą | 364 zł |
| Iga · 22.05 | 2 400 zł | Hoduje zioła, wyjeżdża na weekendy | P09 · zestaw do podlewania doniczek | 74 zł |
| Ada · 11.06 | 1 700 zł | Gra w szachy podczas podróży pociągiem | P05 · szachy magnetyczne | 94 zł |
| Piotr · 05.07 | 3 600 zł | Jeździ rowerem, kilka razy złapał gumę | P10 · kompaktowa pompka | 84 zł |
| Zofia · 18.08 | 4 000 zł | Szkicuje w plenerze, używa akwareli | P03 · szkicownik akwarelowy | 80 zł |
| Leon · 07.09 | 1 200 zł | Robi pizzę, trudno mu podzielić ciasto | P08 · stalowy nóż do porcjowania ciasta | 64 zł |
| Ewa · 27.10 | 9 000 zł | Fotografuje ptaki, szuka podparcia pod obiektyw | P06 · monopod fotograficzny | 414 zł |

**Oczekiwany wynik 19 grudnia 2026 r.** Przy dozwolonych prezentach dla wszystkich zobaczymy dwie propozycje urodzinowe dla Marty i Jana oraz trzy świąteczne dla Oli, Igora i Ewy. Razem **1 425 zł** do rozważenia, **0 zł** wydane. Marta nie dostaje drugiej propozycji na święta. Kolejny skan tych samych danych powinien dać zero nowych kart.

## Najkrótsza droga do działającego pokazu

**Szacunek na pierwszą próbę** · Przy gotowym Brainie demo i dostępie do jego narzędzi zaplanowałbym 60–90 minut na jedną osobę, 60–90 minut na grupę i przypadki brzegowe oraz 30–60 minut na próbę harmonogramu. Razem 2,5–4 godziny pracy. Ten szacunek pomija zakładanie środowiska, obserwację przez kolejną dobę i integracje ze sklepami.

1. **Najpierw jedna osoba od początku do końca.** W oddzielnym Brainie demo zapisać notatki Marty i dwie konkurujące oferty w katalogu. Ręcznie wywołać skill w Codexie z datą testową 19 grudnia. Pokazać źródło, koszt i link, zapisać decyzję i odczytać ją w nowej rozmowie.
2. **Dołożyć pozostałe osoby, oferty i święta.** Sprawdzić wynik z tabeli. W oddzielnej próbie na czystych danych podnieść łączny koszt lampki do 101 zł, usunąć notatkę o młynku, ustawić zakaz prezentów u Igora. Spodziewamy się odpowiednio blokady budżetowej, prośby o kontekst i pominięcia.
3. **Dodać harmonogram.** Sprawdzić na jednym automatycznym uruchomieniu, czy Codex odczytuje właściwy Brain, zgłasza nową okazję i kończy pracę bez zakupu. Odpowiedzieć w wątku i sprawdzić kolejny przebieg. To kryterium gotowości MVP.
4. **Dopiero po tym próba na żywo.** Jedna osoba z zespołu, potwierdzone zainteresowanie, jeden sklep oferujący dostawę do wybranego Paczkomatu. Najpierw prawdziwy link i ręczna płatność. Pełne zamówienie z Codexa wymaga osobnego sprawdzenia możliwości sklepu. Wtedy narzędzie realizujące zamówienie musi wymagać jednorazowej zgody na odbiorcę, produkt, sprzedawcę, pełny koszt i punkt odbioru. Zmiana któregokolwiek elementu wymaga nowej decyzji. Zamówienie w sklepie i nadanie paczki to odrębne czynności.

## Podstawa techniczna

OpenAI opisuje [skille](https://learn.chatgpt.com/docs/build-skills), [pakowanie wtyczek](https://developers.openai.com/plugins/build/plugins) i [zadania harmonogramu](https://learn.chatgpt.com/docs/automations?surface=app). Zachowanie własnych skilli i wyzwalaczy w GTM Brain sprawdzono w lokalnej dokumentacji wersji 0.41.0, w instrukcji `gtmb-skill` i sekcji „Workflows” podręcznika.
