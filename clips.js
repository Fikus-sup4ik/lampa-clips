/*!
 * Кліпи та концерти — плагін для Lampa
 * Українські гурти, співачки та виконавці: кліпи й концерти з їхніх офіційних YouTube-каналів.
 * Нові кліпи з'являються самі: списки «Нове» та «Популярне» веде YouTube, плагін їх лише читає.
 */
(function () {
    'use strict';

    if (window.lampa_clips_plugin) return;
    window.lampa_clips_plugin = true;

    var PLUGIN = 'lampa_clips';
    var TITLE = 'Кліпи та концерти';
    var YT_API = 'https://www.googleapis.com/youtube/v3/';

    /* Той самий вбудований ключ, що й у «Студіях гумору»: денний ліміт YouTube у них спільний.
     * Власний ключ із налаштувань має пріоритет. */
    var DEFAULT_YT_KEY = 'AIzaSyAE-uRrFjh7zzLIyuHmX4ffI9CB3NVZJis';

    var HOUR = 3600000;
    var CACHE_FRESH = 3 * HOUR;       // нові відео артиста
    var CACHE_POPULAR = 24 * HOUR;    // популярні відео артиста
    var CACHE_FEED = 6 * HOUR;        // «Новинки» на головній
    var CACHE_LOGOS = 7 * 24 * HOUR;  // аватарки каналів
    var FEED_MAX = 40;                // скільки артистів перевіряти для «Новинок»

    /* ==================================================================
     * КАТАЛОГ
     * [id, назва, розділ, жанр, YouTube-канал]
     * розділ: b — гурт, f — співачка, m — виконавець
     * жанр: pop | rock | rap | folk | estrada
     * Новий артист — новий рядок; кліпи та фото підтягнуться самі.
     * ================================================================== */
    var ARTISTS = [
        ['okean', 'Океан Ельзи', 'b', 'rock', 'UCjJ-oj2aJTINILYLDv2MFEQ'],
        ['hardkiss', 'The Hardkiss', 'b', 'rock', 'UCgJxsxqbS_lQ3Y-_gbEq-lA'],
        ['bumboks', 'Бумбокс', 'b', 'rock', 'UCqNDUcjSClfL2QKx_W9HRmg'],
        ['antytila', 'Антитіла', 'b', 'rock', 'UCaA2YF_NAtTOngsBRpZKieA'],
        ['bez', 'Без Обмежень', 'b', 'rock', 'UCgoVxhljnlgwUlMw5k8_Cjg'],
        ['kalush', 'KALUSH', 'b', 'rap', 'UCWJULrY4qhbj0pqnNOrYETg'],
        ['kalushorch', 'Kalush Orchestra', 'b', 'folk', 'UCmLKOi5GULCxzIyA4ZvHqwA'],
        ['kazka', 'KAZKA', 'b', 'pop', 'UC6YPMrS8eIDHGR1kM9bNm9g'],
        ['goa', 'Go_A', 'b', 'folk', 'UCPkFbYejq7f8M7J1fIB1COA'],
        ['skryabin', 'Скрябін', 'b', 'rock', 'UCM-nxR-OkVDuMJw82YBRrnA'],
        ['tnmk', 'ТНМК', 'b', 'rap', 'UCDvNviv3R_dBFdTfZwiB0MQ'],
        ['druha', 'Друга Ріка', 'b', 'rock', 'UCYpBzZVsoqKe1XRt4to9Qdw'],
        ['vv', 'Воплі Відоплясова', 'b', 'rock', 'UCMQ3o3hNHCL-ypGJfbehQrQ'],
        ['skai', 'СКАЙ', 'b', 'rock', 'UCDsny_1rQXgWDzWyBV49aCg'],
        ['kanoe', 'Один в каное', 'b', 'folk', 'UCVHOlMtc4e0rrQlJvjjnRmg'],
        ['probass', 'PROBASS ∆ HARDI', 'b', 'pop', 'UCKCQNYKFZY5uIV9s-196IXw'],
        ['schmal', 'schmalgauzen', 'b', 'rock', 'UCplZO0sTJ0PZrTR6fZd5fig'],
        ['tartak', 'Тартак', 'b', 'rock', 'UCVI2UYBpmkl12qdSXIOkK2w'],
        ['zhadan', 'Жадан і Собаки', 'b', 'rock', 'UC653Pej0hCWRoBI52lfhvXg'],
        ['kozak', 'Kozak System', 'b', 'rock', 'UCv_YvUYKLpgQkbTWP0DQorQ'],
        ['dakha', 'ДахаБраха', 'b', 'folk', 'UCiK8ixVCuaNWmC_xVGr8qCQ'],
        ['onuka', 'ONUKA', 'b', 'folk', 'UCp3u6S6oDEpVrkA7zmUQxvg'],
        ['tvorchi', 'TVORCHI', 'b', 'pop', 'UC13pS2KbzgXkedidjVa11xg'],
        ['ziferblat', 'Ziferblat', 'b', 'rock', 'UC2C2PEuAMqZmxlNKemT9png'],
        ['latex', 'Latexfauna', 'b', 'rock', 'UCyND_TEv2zYfMRvwc4c2fEQ'],
        ['pianoboy', 'Pianoбой', 'b', 'rock', 'UCPlKtUOknX7n6fx-2Xq-Cwg'],
        ['otorvald', 'O.Torvald', 'b', 'rock', 'UCprbz0DslX4L777WfnfGFBw'],
        ['tember', 'Tember Blanche', 'b', 'pop', 'UCnhqjNCMtgJHkC1sEDFIpzA'],
        ['jinjer', 'Jinjer', 'b', 'rock', 'UC4BSeEq7XNtihGqI309vhYg'],
        ['ignea', 'IGNEA', 'b', 'rock', 'UCIVzbVm64h2LrkHpwq4nSOg'],
        ['tin', 'Тінь Сонця', 'b', 'rock', 'UC6Db2HeEyqq7ZUTnXNBDloA'],
        ['otvinta', 'Ot Vinta', 'b', 'folk', 'UCXdTS-qbgTVPJ0Zz9Hte3uw'],
        ['fiolet', 'Фіолет', 'b', 'rock', 'UCgqrSxzxdYYlHMePt9duv4Q'],
        ['vyo', 'The ВЙО', 'b', 'pop', 'UC9XGh6cHuRP0_vbBNAmvIYQ'],
        ['pikkardiiska', 'Піккардійська Терція', 'b', 'folk', 'UCXIdtNQCL7RVzVafLtMw9dA'],
        ['kadnay', 'KADNAY', 'b', 'pop', 'UCunnEcbAxZBY4vSlhH_hdTA'],
        ['komuvnyz', 'Кому Вниз', 'b', 'rock', 'UC_Xlm90SR-z7RaK1RdTF5Xg'],
        ['haydamaky', 'Гайдамаки', 'b', 'folk', 'UCRieFHuqPx2kcRb6rFAAYZA'],
        ['yagody', 'YAGÓDY', 'b', 'folk', 'UCcVpW8tzRIx_4EsOgk_26Vw'],
        ['motanka', 'Motanka', 'b', 'rock', 'UCngZgkmplUObMlkc1dOPXCQ'],
        ['flit', 'ФліТ', 'b', 'rock', 'UCg_Iss_SXuK1kV-TOuQpXVg'],
        ['pyriatyn', 'Пирятин', 'b', 'rock', 'UCFvyPgNxlpBJWJE3yWNZ2xA'],
        ['sixsters', 'The Sixsters', 'b', 'pop', 'UCP2qRFN6N-PtBndPHixW5bg'],
        ['dorofeeva', 'DOROFEEVA', 'f', 'pop', 'UCVAbBvins_GOfl0O7FegnGQ'],
        ['jerry', 'Jerry Heil', 'f', 'pop', 'UCCf5_svdP2LGjhgt6nfXXYg'],
        ['klavdia', 'Klavdia Petrivna', 'f', 'pop', 'UCuqqkthaiNSg5NyQd_B8oVw'],
        ['tina', 'Тіна Кароль', 'f', 'pop', 'UCoV61u5mQvubNi7hJibZh5w'],
        ['jamala', 'Джамала', 'f', 'pop', 'UCopvC_2w-7rRPEV_EWQB-lw'],
        ['ruslana', 'Руслана', 'f', 'pop', 'UCwswva9TnLYr46Lm2rdyhmw'],
        ['solovii', 'Христина Соловій', 'f', 'folk', 'UCa_yEJ39qu2yjF0vYbWTchw'],
        ['alyona', 'alyona alyona', 'f', 'rap', 'UCX74kjhVcdu05Dm54BnQgyw'],
        ['kola', 'KOLA', 'f', 'pop', 'UC2Oou3cBAjTbHbkcMahCOZA'],
        ['poliakova', 'Оля Полякова', 'f', 'pop', 'UCBCPzW3C8Oqhlgdyaejnk1w'],
        ['trincher', 'Анна Трінчер', 'f', 'pop', 'UCk9qO_FlPd0zKv66mgVdQ8Q'],
        ['nk', 'Настя Каменських', 'f', 'pop', 'UCOg_PC6oTlAfcn3Wnv1QG5Q'],
        ['tayanna', 'TAYANNA', 'f', 'pop', 'UC2OnDyq3gmnRQ8hrc6ej1Xw'],
        ['fiinka', 'FІЇНКА', 'f', 'folk', 'UC1nXh4FLYVoaAueFmDoYcnw'],
        ['fedyshyn', 'Ірина Федишин', 'f', 'estrada', 'UC8fcX8fKIETU6MYzv-gxKOQ'],
        ['topolia', 'Олена Тополя', 'f', 'pop', 'UC-sE7hozdZzofh4VnBKVX_g'],
        ['tarabarova', 'TARABAROVA', 'f', 'pop', 'UCagWAyBLF4SVacNz3TIOscQ'],
        ['pash', 'Аліна Паш', 'f', 'folk', 'UC8Eb29a-zkweWmjTfCoQ2eA'],
        ['krut', 'Марина Круть', 'f', 'folk', 'UCe_e8EgFGXmMCDNMnQfH0Kw'],
        ['bilyk', 'Ірина Білик', 'f', 'estrada', 'UCzYZgxpU9CR58IRVMSBPptw'],
        ['mohylevska', 'Наталія Могилевська', 'f', 'estrada', 'UCid1-0ysWQJlU34keP7JXuw'],
        ['domiy', 'Domiy', 'f', 'pop', 'UC2cMfm3nIQy6g7pCDGNf-6g'],
        ['lely', 'LELY45', 'f', 'pop', 'UCdGpHMfYTCtbE5kIqK9ggfw'],
        ['kristonko', 'Kristonko', 'f', 'pop', 'UCEcwwkrggQ7DA0JDf4dWN4A'],
        ['mamarika', 'MamaRika', 'f', 'pop', 'UC5A0PgkH6vndkzWBBUnRuxw'],
        ['tsybulska', 'Оля Цибульська', 'f', 'pop', 'UCzHhl5s0iUX_4LyIH69O00w'],
        ['lelka', 'LELÉKA', 'f', 'folk', 'UC5dpSZRdkKmtjnWYNyJarhA'],
        ['ohnevych', 'Злата Огнєвіч', 'f', 'pop', 'UCfwnByYopupLxtjuQhU4flQ'],
        ['bilozir', 'Оксана Білозір', 'f', 'estrada', 'UCQP30VjYeZegVheV1kDilGg'],
        ['buchynska', 'Наталія Бучинська', 'f', 'estrada', 'UCk-d9KxgRGGVrRBCIeCe48w'],
        ['burmaka', 'Марія Бурмака', 'f', 'folk', 'UCeQ_iEktexC7Q7J8M1NyEMg'],
        ['chaikovska', 'Марія Чайковська', 'f', 'pop', 'UC3a51YJk-h0_Zx07G6V5tTQ'],
        ['krasnovetska', 'Darisha', 'f', 'pop', 'UC3-cwyHbj9tD1GbFVC6I-Sg'],
        ['pivovarov', 'Артем Пивоваров', 'm', 'pop', 'UC0epWL_U_mWZtLJnWmutUyw'],
        ['barskih', 'Макс Барських', 'm', 'pop', 'UCSZP_I8E-_pRFVm90S0Zy6Q'],
        ['monatik', 'MONATIK', 'm', 'pop', 'UCYfMttB5X1awKZFDZIL8uVw'],
        ['yaktak', 'YAKTAK', 'm', 'pop', 'UCMMs0OvFlKwAh___uKNoB1w'],
        ['skofka', 'SKOFKA', 'm', 'rap', 'UC_SodCO9fugYK12zCJYsn0A'],
        ['dantes', 'DANTES', 'm', 'pop', 'UCmiHEkrILPJlgh4EKhfjWKQ'],
        ['wellboy', 'Wellboy', 'm', 'pop', 'UCkI0W5JGR4eqJA-Qt1rNx1Q'],
        ['sadsvit', 'SadSvit', 'm', 'rock', 'UCClKCwSrVu5hwP5ZgzvgLhQ'],
        ['parfeniuk', 'PARFENIUK', 'm', 'pop', 'UCXjJwFI-_U6m0E6yLaxBC7A'],
        ['shumei', 'SHUMEI', 'm', 'pop', 'UCQYOSxu0OT1_995Tp3jN_hg'],
        ['drevo', 'DREVO', 'm', 'pop', 'UCOnrg6DvxcglGl0_GlVb02g'],
        ['cheev', 'CHEEV', 'm', 'pop', 'UCuehkMS7DWy8y_YEF2zGkvA'],
        ['yarmak', 'YARMAK', 'm', 'rap', 'UC2eT85Wb209TNxMYipniiMw'],
        ['palindrom', 'Паліндром', 'm', 'rock', 'UCazDQ6_QvT6Le3UfVdPJG3g'],
        ['melovin', 'MELOVIN', 'm', 'pop', 'UC_XeTPb-8McRckJ4qVM5Rdg'],
        ['ponomariov', 'Олександр Пономарьов', 'm', 'estrada', 'UCkeuPTM8IoUn2ux90rpf3Hw'],
        ['vynnyk', 'Олег Винник', 'm', 'estrada', 'UC7846AB7Jppk_JDl27qRqzw'],
        ['giga', 'Степан Гіга', 'm', 'estrada', 'UC_cwf1JK3zTweI6DauDoX2Q'],
        ['mirzoian', 'Арсен Мірзоян', 'm', 'rock', 'UCxrJhVU1_qf2sXRwCR7pP0g'],
        ['poplavskyi', 'Михайло Поплавський', 'm', 'estrada', 'UC3kOq4dnEL72KQMtPZHup8g'],
        ['serduchka', 'Вєрка Сердючка', 'm', 'estrada', 'UCSX30LUjMnLx2KSc9rMcxKA'],
        ['siromaha', 'Козак Сіромаха', 'm', 'rap', 'UCfst1adruBqZEqqeVh_hqMw'],
        ['khayat', 'KHAYAT', 'm', 'pop', 'UCyn9dI6-nBjmm1rSLTaN1_A'],
        ['kozlovskyi', 'Віталій Козловський', 'm', 'pop', 'UCT5hYD1nvVGfOTuV1CYTqNA'],
        ['zinkevych', 'Василь Зінкевич', 'm', 'estrada', 'UCgdj6llvAaGJ-9BPZN7TwHg'],
        ['popovych', 'Іван Попович', 'm', 'estrada', 'UCV5RZCg-cFKIlOZK-fVjk6Q'],
        ['polozhynskyi', 'Олександр Положинський', 'm', 'rock', 'UCDiPs6mG43y425RDgFdWXeg'],
        ['enleo', 'ENLEO', 'm', 'pop', 'UCKZqiSARNGb6dRIEHgmBTpg']
    ].map(function (a) { return { id: a[0], name: a[1], kind: a[2], genre: a[3], channel: a[4] }; });

    /* Чиї новинки показувати на головній тим, хто ще ні на кого не підписався */
    var TOP = ['okean', 'hardkiss', 'dorofeeva', 'pivovarov', 'klavdia', 'jerry', 'kalush', 'skofka', 'yaktak', 'kola', 'bumboks', 'antytila', 'bez', 'tina', 'barskih', 'monatik', 'kazka', 'solovii', 'wellboy', 'parfeniuk', 'shumei', 'fiinka', 'sadsvit', 'domiy', 'tvorchi', 'ziferblat'];

    /* Повні концерти: [артист, відео, назва, хвилин]. Нові концерти додаються самі зі стрічки новинок. */
    var CONCERTS = [
        ['monatik', 'igqkREX9RPA', 'MONATIK - Love It Ритм | Live Stadium Show 2019 | НСК "Олімпійський" Київ 01.06.2019', 135],
        ['fedyshyn', 'kiABojxIVGc', 'Ірина Федишин - великий сольний концерт "Білі троянди"', 93],
        ['hardkiss', 'Y_zX7U4qnuI', 'The HARDKISS - Залiзна ластiвка (Live 2018. Палац Спорту. Київ)', 108],
        ['fedyshyn', 'GpOUtPkhDVA', 'Ірина Федишин - концертне різдвяне шоу "УКРАЇНА КОЛЯДУЄ " (м.Київ Палац Україна )', 83],
        ['tina', 'Ss_8vanmT9o', 'Тіна Кароль/ Tina Karol - ИНТОНАЦИИ: большой LIVE концерт', 123],
        ['hardkiss', 'TfJAUwYVQPs', 'THE HARDKISS. Акустика. Live (Повне шоу. Наживо в Києві)', 61],
        ['pivovarov', 'HZIn9fOahGw', 'Артем Пивоваров - Палац Україна (Orchestra Live)', 61],
        ['fedyshyn', '4kfBXJNL5YY', 'Ірини Федишин 🔺Великий концерт - Цвіте калина 💛', 101],
        ['fedyshyn', '3NtrmBNlMEk', 'Ірина Федишин - великий різдвяний концерт -Україна колядує 2019 (Жовтневий палац)', 98],
        ['onuka', 'Aqrm2K6phMU', 'ONUKA - Live in Kyiv [Feat. Brevis Orchestra]', 52],
        ['bez', '6aXrkTBUloM', 'БЕЗ ОБМЕЖЕНЬ – ТРАНЗИТНА ЗОНА (БЛАГОДІЙНИЙ КОНЦЕРТ)', 76],
        ['dorofeeva', 'xSva7vxUeNo', 'DOROFEEVA - сенси (Live у київському метро)', 33],
        ['zinkevych', 'IcAPMwED3tw', 'Василь Зінкевич • Краще • Концерт у НПМ «Україна» 2021 року • Кращі українські пісні', 48],
        ['antytila', 'ZwDajSvnLPc', 'АНТИТІЛА — "MLNL" | LIVE SHOW | Київ 2024', 123],
        ['antytila', 'zJDfjv1YBFc', 'АНТИТІЛА | Live show ВДОМА | Київ 2026', 117],
        ['bilozir', 'V0xWVz5wTtE', 'Оксана Білозір. Концерт "Сповідь" (Частина 3)', 59],
        ['kozak', 'xiUhs7pMacU', 'KOZAK SYSTEM live show "Закохані Злодії" (29 лютого 2020 року)', 55],
        ['mirzoian', 'g1Y0rC3cWP4', 'Арсен Мірзоян - Концерт [Live]', 46],
        ['shumei', 'koCkvd4vRCE', 'SHUMEI - Світло Різдва (Різдвяний концерт 2025)', 26],
        ['goa', 'pYAkxNQHXac', 'Go_A - Quarantine home live', 56],
        ['nk', 'oH2_b9AEpyw', 'NK | НАСТЯ КАМЕНСЬКИХ: ВЕЛИКИЙ СОЛЬНИЙ КОНЦЕРТ У КИЄВІ', 76],
        ['bilozir', '6xXnXgvfpMo', 'Оксана Білозір. Концерт "Сповідь" (Частина 2)', 52],
        ['bilozir', 'QsRQeuDd8hY', 'Оксана Білозір. Концерт "Сповідь" (Частина 1)', 56],
        ['mohylevska', 'aZJt99IoUCU', 'Концерт Наталії Могилевської на станції метро Майдан Незалежності', 39],
        ['goa', '_41al4wdAnM', 'Go_A - Live @PinkpopFestival 2023 (FULL SHOW)', 59],
        ['tnmk', '4HkRn5GdlGI', 'ТНМК & МАСО «Слобожанський» - «Симфо хіп-хоп»', 87],
        ['tina', 'UCgpIyb_MdY', 'ТІНА КАРОЛЬ - ЛІРИКА LIVE SHOW', 101],
        ['bilyk', 'i5tjcckqORM', 'Ірина Білик - Ювілейний концерт (OFFICIAL VIDEO)', 51],
        ['tnmk', 'smNhwUJnIM0', 'ТНМК & МАСО «Слобожанський» – «Симфо на Платформі»', 105],
        ['krut', 'L6cHC2VxS8Q', 'KRUTЬ - Повний живий концерт в Києві (14.02.2023)', 73],
        ['tina', 'D128W2q-iJk', 'Tina Karol - Концерт "ВІЛЬНА"', 80],
        ['fedyshyn', '05iM0wtjHeQ', 'Ірина Федишин - великий сольний концерт шоу «Це моя земля»', 99],
        ['monatik', 'ToXYOf7RTpw', 'MONATIK. Так вмієш лиш ти (Палац Спорту)', 130],
        ['schmal', 'FectWLGkc_I', 'Schmalgauzen - Full BIS (Live "ТвійВіль")', 20],
        ['popovych', 'VnAoVCLF2mg', 'Іван Попович - Єдности дай, Боже, нам всім - ювілейний концерт 1', 26],
        ['skai', 'sBbYBIIh6UE', 'СКАЙ - Живий виступ/15 років / Live at Atlas / Full video', 133],
        ['burmaka', 'lkb4-JluUAQ', 'Улюблені класики Марія Бурмака (концерт із музикантами гуртів Gypsy Lyre та ЙоГурт 2021 рік)', 49],
        ['jinjer', 'JevlaFkLJBA', 'JINJER - FajtFest 2014 Full Concert Official Bootleg (Brno, the Czech Republic19.07.2014)', 32],
        ['zhadan', 'owobTD7skY0', 'Жадан і Собаки & Брати Гадюкіни | Наживо / Bel Etage 10.12.22', 72],
        ['druha', 'qhe7dXnYxo0', 'ДРУГА РІКА | ювілейне шоу «Я Є! 30 РОКІВ» | 08.03.2026 | Палац Спорту', 137],
        ['zhadan', 'CBmGfGH2W6w', 'Жадан і Собаки. Нескорені 2025 | Концерт у Палаці Спорту', 112],
        ['skai', 'bnw39GbR1ts', 'Різдвяний Live СКАЙ в Одеській Опері з симфонічним оркестром', 63],
        ['tayanna', 'iVIB69SiniA', 'TAYANNA — Концерт «Фантастична жінка» [FULL VERSION]', 87],
        ['mirzoian', 'BZkNDTiqX9A', 'АРСЕН МІРЗОЯН | BAZA 2021 | Київ, Barbara Bar [Live]', 59],
        ['pianoboy', '9U6HQutudPg', 'Pianoбой НА ВЕРШИНІ LIVE', 48],
        ['zinkevych', '-aTjqll6mk0', 'Василь Зінкевич • Краще • Концерт у Чернівцях • збірка кращих відомих українських пісень', 24],
        ['tnmk', 'WAZRzzIQCcU', 'ТНМК - Пожежі міста Вавілон (LIVE 2025)', 54],
        ['vv', 'RYztxObMAYw', 'Воплі Відоплясова - Живий концерт [Live]', 69],
        ['tnmk', '8vjVYL8Rg8c', 'ТНМК - Нєформат (LIVE 2022)', 39],
        ['jamala', 'mzhOunnHxeM', 'Jamala – Рух Мій (Official Album Live Performance)', 37],
        ['jinjer', 'ZaK2ytdcw2o', 'JINJER - Live in Monterrey 2020 (Fan Filmed Bootleg)', 60],
        ['komuvnyz', 'JRrsRT9jgU0', 'КОМУ ВНИЗ Live !FESTrepublic, Львів, 2018.03.09 [Full show]', 87],
        ['popovych', '2CmDleK3FPs', 'Іван Попович - Концерт Отаман Карпат 2007 рік', 72],
        ['popovych', 'btNMIennpSo', 'Іван Попович - Єдности дай, Боже, нам всім - ювілейний концерт 2', 37],
        ['zinkevych', 'mpLjV6Jx1rY', 'Василь Зінкевич - концерт в м. Тернопіль - КРАЩА ЗБІРКА. ВІДОМІ ПОПУЛЯРНІ ПІСНІ', 55],
        ['vv', 'WgmgdgnppbE', 'Воплі Відоплясова - Виступ на фестивалі «Файне Місто» [Live]', 56],
        ['vv', 'kN_bcbeiQe4', 'Воплі Відоплясова — благодійний концерт [Live]', 28],
        ['sixsters', 'BZtx8pkU480', 'The Sixsters - Live 2021', 77],
        ['lelka', 'FXYIQXI7S7U', 'LELÉKA LIVE AT THE JAZZFEST DELMENHORST 2023 feat. Sebastian Studnitzky', 27],
        ['tartak', '5mbzJ_z_kYM', 'Тартак – Концерт до 10-ліття Тартака в галереї "Лавра" (2006)', 87],
        ['tayanna', 'xsEb1xqSlzg', 'TAYANNA — Live Concert | 2020', 21],
        ['pikkardiiska', 'KyWeAgnAp1g', 'Піккардійська Терція - концерт "Сад ангельських пісень" (1997 р. // частина 3)', 22],
        ['komuvnyz', 'VWNIzqI2EvE', 'КОМУ ВНИЗ Live Фестиваль нескореної Nації Холодний Яр 2021 [Full show]', 70],
        ['tartak', 'dt7eZz08C3w', 'Тартак на фестивалі Бандерштат (2020)', 38],
        ['flit', '4XSc_RpnNIU', 'FliT - Live at Snov Summer Fest 08/11/2019', 25],
        ['chaikovska', 'uizqVkIdmGw', 'Марія Чайковська - Зимовий з друзями 1 (Live)', 84],
        ['vynnyk', 'xYZpTjnMgZA', 'Олег Винник — Киев, Дворец "Украина" 2014 [Full Concert] (Part 1)', 55],
        ['vynnyk', '8Yrs-OQTvSg', 'Олег Винник — Киев, Дворец "Украина" 2014 [Full Concert] (Part 2)', 57],
        ['barskih', '7cmtXS9PmQo', 'Макс Барских — Шоу "Семь" [FULL VERSION]', 92],
        ['bez', 'CXi2yVJgznE', 'БЕЗ ОБМЕЖЕНЬ - Концерт «Буду з тобою!» у Палацi Спорту 18 12 2018', 102],
        ['pivovarov', 'q4o4E50Tee0', 'Артем Пивоваров - Три Палаци Спорту (Full Concert)', 88],
        ['poliakova', '8pSk5_74xyI', 'Грандиозный концерт Оли Поляковой [КОРОЛЕВА НОЧИ] | Olya POLYAKOVA - Queen of the night live show', 96],
        ['bilyk', 'MQLARgKa6ds', 'Ирина Билык. Концерт «Без грима. Лучшее. О любви»', 94],
        ['bez', 'q29CUEbDHVg', 'БЕЗ ОБМЕЖЕНЬ – Теплий концерт. Акустика (live)', 89],
        ['dorofeeva', '1RLMXcAd10A', 'DOROFEEVA - Шоу HEARTBEAT (Live 2024, Palats Sportu, Kyiv)', 97],
        ['kazka', 'yjE9fmy-0f0', 'KAZKA - Концерт у метро | Live in Kyiv Subway 2022', 68],
        ['bez', 'oWH0cK0EQn8', 'БЕЗ ОБМЕЖЕНЬ. ПАЛАЦ СПОРТУ 2025', 83],
        ['jamala', 'Q65XlvL2xDo', 'Jamala - Подих (ШООМ live)', 60],
        ['monatik', '_wvO6RxTpms', 'MONATIK. Велике сольне шоу «ART Оборона»', 95],
        ['skai', '3p12M2uQfyk', 'СКАЙ #live 20 (з оркестром)', 111],
        ['jerry', '0gxX84KE0ag', 'Jerry Heil - Великий сольний концерт (Live Performance 2024)', 59],
        ['kadnay', 'xlL1WEREr-o', 'KADNAY - Теплый Live [Full version]', 56],
        ['tnmk', 'hV-v7Cr_xv8', 'ТНМК - Сила (Live 2026)', 28],
        ['kadnay', 'fERSkMkhufE', 'KADNAY - Новогодний Live', 26],
        ['kola', 'd1qcuiUCNZ0', 'KOLA - Шоу Бути Простим (Live 2024, Palats Sportu, Kyiv)', 119],
        ['krut', 'AYhIVXViwXw', 'KRUTЬ | live with chamber orchestra | Full Concert |', 76],
        ['pyriatyn', 'aMZdjdkCiEo', 'Пирятин - Live @ Холодний Яр (2021)', 47],
        ['polozhynskyi', 'GrBKFDlz_2U', 'Олександр Положинський — Концерт "Дуети" в МЦКМ (2023)', 175],
        ['polozhynskyi', 'FlZYQID_Jyc', 'Олександр Положинський — Концерт у "Peklo.Toys" 2026', 118]
    ];

    var GENRES = [['pop', 'Поп'], ['rock', 'Рок та інді'], ['rap', 'Реп'], ['folk', 'Фолк та етно'], ['estrada', 'Естрада']];
    var KINDS = { b: 'Гурт', f: 'Співачка', m: 'Виконавець' };

    /* ------------------------------ стилі ------------------------------
     * Стіна концертних афіш: колір афіші — жанр артиста, концерт — квиток із вирізами.
     */
    var NIGHT = '#14235c', DEEP = '#0e1a47', BLUE = '#22388a', CREAM = '#fff3d6', GOLD = '#ffb627';
    var COLORS = { pop: '#ff9fc6', rock: '#ff6b4a', rap: GOLD, folk: '#8fe0c0', estrada: '#9cc4ff' };
    var FOCUS = 'box-shadow:0 0 0 .22em ' + NIGHT + ',0 0 0 .5em ' + CREAM + ';';

    var CSS = [
        '.lc-root{position:relative;min-height:100vh;overflow:hidden;background:' + NIGHT + ';color:' + CREAM + '}',
        '.lc-root .empty{color:' + CREAM + '}',
        'body.lc-open .wrap__content,body.lc-open .head{background:' + NIGHT + '}',

        '.lc-tabs{position:relative;z-index:3;display:-webkit-box;display:-webkit-flex;display:flex;padding:.6em 1.6em .4em;overflow-x:auto;scrollbar-width:none}',
        '.lc-tabs::-webkit-scrollbar{display:none}',
        '.lc-tab{-webkit-flex-shrink:0;flex-shrink:0;position:relative;padding:.45em .8em;margin:.35em .35em .35em 0;border-radius:.35em;font-size:1.3em;font-weight:600;line-height:1.3}',
        '.lc-tab--on{background:' + BLUE + '}',
        '.lc-tab.focus{background:' + CREAM + ';color:' + NIGHT + '}',
        '.lc-count{display:inline-block;min-width:1.5em;margin-left:.5em;padding:0 .4em;box-sizing:border-box;border-radius:1em;background:' + GOLD + ';color:' + DEEP + ';font-size:.8em;line-height:1.6;text-align:center;font-weight:700}',

        '.lc-page{padding:0 0 5em}',
        '.lc-root > .scroll > .scroll__content{padding:1.2em 0 0}',
        '.lc-line{margin:0 0 1.6em}',
        '.lc-line__title{padding:0 1.55em;margin:0 0 .3em;font-size:1.55em;font-weight:700;line-height:1.3}',
        '.lc-line .scroll__content{padding:.7em 0 .9em}',
        '.lc-line .scroll__body{display:-webkit-inline-box;display:-webkit-inline-flex;display:inline-flex;padding-left:2.4em}',
        '.lc-line .lc-poster,.lc-line .lc-clip,.lc-line .lc-ticket{-webkit-flex-shrink:0;flex-shrink:0}',
        '.lc-grid{display:-webkit-box;display:-webkit-flex;display:flex;-webkit-flex-wrap:wrap;flex-wrap:wrap;padding:.7em 1.2em 1.2em 2.4em}',
        '.lc-grid .lc-poster,.lc-grid .lc-clip,.lc-grid .lc-ticket{margin-bottom:1.5em}',

        /* афіша артиста */
        '.lc-poster{display:inline-block;vertical-align:top;position:relative;width:12.6em;margin-right:1.3em;border-radius:.3em;color:' + DEEP + ';white-space:normal}',
        '.lc-poster__photo{position:relative;height:12.6em;border-radius:.3em .3em 0 0;overflow:hidden;background:' + BLUE + '}',
        '.lc-poster__photo img{display:block;width:100%;height:100%;object-fit:cover}',
        '.lc-poster__none{display:-webkit-box;display:-webkit-flex;display:flex;-webkit-align-items:center;align-items:center;-webkit-justify-content:center;justify-content:center;height:100%;color:' + CREAM + ';font-size:4em;font-weight:800}',
        '.lc-poster__foot{height:4.7em;padding:.7em .8em 0;box-sizing:border-box;border-radius:0 0 .3em .3em}',
        '.lc-poster__name{max-height:2.3em;overflow:hidden;font-size:1.3em;font-weight:800;line-height:1.15;word-wrap:break-word}',
        '.lc-poster__new{position:absolute;right:.6em;top:.6em;padding:.2em .6em;border-radius:.3em;background:' + CREAM + ';color:' + DEEP + ';font-weight:700;line-height:1.4}',
        '.lc-poster.focus,.lc-clip.focus .lc-clip__img,.lc-ticket.focus .lc-ticket__body{' + FOCUS + '}',

        /* кліп */
        '.lc-clip{display:inline-block;vertical-align:top;width:20em;margin-right:1.3em;white-space:normal}',
        '.lc-clip__img{position:relative;height:0;padding-bottom:56.25%;border-radius:.3em;overflow:hidden;background:' + BLUE + '}',
        '.lc-clip.focus .lc-clip__img{overflow:visible}',
        '.lc-clip__img img{position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover;border-radius:.3em}',
        '.lc-clip__time{position:absolute;right:.5em;bottom:.5em;padding:.1em .45em;border-radius:.25em;background:' + DEEP + ';color:' + CREAM + ';font-weight:600;line-height:1.5}',
        '.lc-clip__title{height:2.6em;margin-top:.75em;overflow:hidden;font-size:1.15em;font-weight:600;line-height:1.3}',
        '.lc-clip__meta{margin-top:.25em;color:#b9c4ee;line-height:1.4;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',

        /* квиток на концерт */
        '.lc-ticket{display:inline-block;vertical-align:top;width:31em;margin-right:1.3em;white-space:normal}',
        '.lc-ticket__body{position:relative;display:-webkit-box;display:-webkit-flex;display:flex;height:9.6em;border-radius:.3em;background:' + CREAM + ';color:' + DEEP + '}',
        '.lc-ticket__img{-webkit-flex-shrink:0;flex-shrink:0;width:14em;height:100%;overflow:hidden;border-radius:.3em 0 0 .3em;background:' + BLUE + '}',
        '.lc-ticket__img img{display:block;width:100%;height:100%;object-fit:cover}',
        '.lc-ticket__text{position:relative;-webkit-box-flex:1;-webkit-flex:1;flex:1;min-width:0;padding:.9em 1em .8em 1.5em;border-left:.2em dashed ' + NIGHT + '}',
        '.lc-ticket__text:before,.lc-ticket__text:after{content:"";position:absolute;left:-.85em;width:1.5em;height:1.5em;border-radius:50%;background:' + NIGHT + '}',
        '.lc-ticket__text:before{top:-.75em}.lc-ticket__text:after{bottom:-.75em}',
        '.lc-ticket__name{font-size:1.4em;font-weight:800;line-height:1.15;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
        '.lc-ticket__title{height:3.9em;margin-top:.35em;overflow:hidden;line-height:1.3}',
        '.lc-ticket__time{position:absolute;left:1.5em;bottom:.7em;font-weight:700}',

        /* у сітці картки ділять рядок без порожнього краю */
        '.lc-grid .lc-clip{width:23.2%;margin-right:1.6%}',
        '.lc-grid .lc-ticket{width:31.6%;margin-right:1.6%}',
        '.lc-grid .lc-ticket__img{width:42%}',

        /* шапка артиста */
        '.lc-hero{display:-webkit-box;display:-webkit-flex;display:flex;margin:.5em 2.4em 2.2em;border-radius:.4em;color:' + DEEP + '}',
        '.lc-hero__photo{-webkit-flex-shrink:0;flex-shrink:0;width:17em;height:17em;border-radius:.4em 0 0 .4em;overflow:hidden;background:' + BLUE + '}',
        '.lc-hero__photo img{display:block;width:100%;height:100%;object-fit:cover}',
        '.lc-hero__body{-webkit-box-flex:1;-webkit-flex:1;flex:1;min-width:0;padding:1.5em 1.8em 1.2em}',
        '.lc-hero__name{font-size:4em;font-weight:800;line-height:1;letter-spacing:-.02em;word-wrap:break-word}',
        '.lc-hero__sub{margin:.5em 0 1em;font-size:1.25em;font-weight:600;line-height:1.35}',

        '.lc-tools{padding:.4em 2.4em .8em}',
        '.lc-btn{display:inline-block;padding:.55em 1em;margin:.3em .7em .3em 0;border-radius:.35em;background:' + BLUE + ';color:' + CREAM + ';font-size:1.2em;font-weight:600;line-height:1.35}',
        '.lc-hero .lc-btn{background:rgba(14,26,71,.16);color:' + DEEP + '}',
        '.lc-hero .lc-btn--main{background:' + DEEP + ';color:' + CREAM + '}',
        '.lc-btn.focus,.lc-hero .lc-btn.focus{background:' + CREAM + ';color:' + DEEP + ';box-shadow:0 0 0 .2em ' + DEEP + '}',
        '.lc-note{max-width:44em;padding:.4em 2em 1.4em;font-size:1.2em;line-height:1.45}',

        '.menu__item .lc-count{margin-left:.7em}',

        '@media (max-width:620px){',
        '.lc-hero{display:block;margin:.4em 1.2em 1.8em}.lc-hero__photo{width:100%;height:16em;border-radius:.4em .4em 0 0}.lc-hero__name{font-size:2.6em}.lc-hero__body{padding:1.1em 1.2em}',
        '.lc-grid{padding-left:1.2em;padding-right:0}.lc-line .scroll__body{padding-left:1.2em}.lc-line__title{padding:0 .8em}.lc-tools{padding-left:1.2em;padding-right:1.2em}.lc-note{padding-left:1em;padding-right:1em}',
        '.lc-tabs{padding-left:.9em}.lc-ticket{width:25em}.lc-ticket__img{width:9.5em}.lc-grid .lc-ticket{width:95%}.lc-grid .lc-clip{width:46%;margin-right:3%}',
        '}'
    ].join('\n');

    var MENU_ICON = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M20 3.200a1 1 0 0 0-1.200-1l-10 2A1 1 0 0 0 8 5.200v9.400a3.800 3.800 0 1 0 2 3.400V9.800l8-1.600v4.400a3.800 3.800 0 1 0 2 3.400V3.200Z"/></svg>';

    /* ------------------------------ дрібниці ------------------------------ */

    function esc(s) {
        return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
    }

    function plural(n, one, few, many) {
        var m10 = n % 10, m100 = n % 100;
        if (m10 === 1 && m100 !== 11) return n + ' ' + one;
        if (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) return n + ' ' + few;
        return n + ' ' + many;
    }

    function clock(sec) {
        var h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
        return (h ? h + ':' + (m < 10 ? '0' : '') : '') + m + ':' + (s < 10 ? '0' : '') + s;
    }

    function dateText(ts) { return (ts || '').slice(0, 10).split('-').reverse().join('.'); }

    function readJson(name, empty) {
        var v = Lampa.Storage.get(PLUGIN + name, JSON.stringify(empty));
        if (typeof v === 'string') { try { v = JSON.parse(v); } catch (e) { v = empty; } }
        return v && typeof v === 'object' ? v : empty;
    }

    /* Кеш на пристрої: зберігаємо лише останні записи, щоб не переповнити пам'ять телевізора */
    var CACHE_MAX = 40;

    function cacheGet(key, maxAge) {
        var v = readJson('_cache', {})[key];
        return v && Date.now() - v.time < maxAge ? v.data : null;
    }

    function cacheSet(key, data) {
        var s = readJson('_cache', {});
        s[key] = { time: Date.now(), data: data };
        var keys = Object.keys(s).sort(function (a, b) { return s[b].time - s[a].time; });
        keys.slice(CACHE_MAX).forEach(function (k) { delete s[k]; });
        Lampa.Storage.set(PLUGIN + '_cache', s);
    }

    function apiKey() {
        return (Lampa.Storage.get(PLUGIN + '_yt_key', '') + '').trim() || (Lampa.Storage.get('studio_shows_yt_key', '') + '').trim() || DEFAULT_YT_KEY;
    }

    function yt(net, method, params, done, fail) {
        params.key = apiKey();
        var q = [];
        for (var k in params) q.push(k + '=' + encodeURIComponent(params[k]));
        net.timeout(20000);
        net.silent(YT_API + method + '?' + q.join('&'), done, function (xhr) { fail((xhr && xhr.status) || 0); });
    }

    function errorText(code) {
        if (code === 403 || code === 429) return 'Денний ліміт YouTube вичерпано. Спробуйте завтра або вкажіть власний ключ у налаштуваннях плагіна.';
        if (code === 400) return 'YouTube не прийняв ключ. Перевірте власний API ключ у налаштуваннях плагіна.';
        if (code === 404) return 'На цьому каналі немає відкритих відео.';
        return 'YouTube не відповідає. Перевірте інтернет і відкрийте сторінку ще раз.';
    }

    /* ------------------------------ артисти й підписки ------------------------------ */

    function byId(id) { return ARTISTS.filter(function (a) { return a.id === id; })[0]; }
    function byChannel(ch) { return ARTISTS.filter(function (a) { return a.channel === ch; })[0]; }

    /* Підписка: { channel, name, seen } — seen: коли востаннє дивилися новинки цього артиста */
    function subs() {
        var s = readJson('_subs', []);
        return Array.isArray(s) ? s : [];
    }

    function subOf(channel) { return subs().filter(function (s) { return s.channel === channel; })[0]; }

    function toggleSub(artist) {
        var on = !subOf(artist.channel), list = subs().filter(function (s) { return s.channel !== artist.channel; });
        if (on) list.unshift({ channel: artist.channel, name: artist.name, seen: new Date().toISOString() });
        Lampa.Storage.set(PLUGIN + '_subs', list);
        Lampa.Noty.show(on ? 'Ви підписалися: ' + artist.name + '. Про нові кліпи повідомимо' : 'Ви відписалися: ' + artist.name);
        countNew();
        return on;
    }

    function markSeen(channel) {
        var list = subs(), hit = false;
        list.forEach(function (s) { if (s.channel === channel) { s.seen = new Date().toISOString(); hit = true; } });
        if (!hit) return;
        Lampa.Storage.set(PLUGIN + '_subs', list);
        countNew();
    }

    function subArtist(s) { return byChannel(s.channel) || { id: '', name: s.name, kind: '', genre: 'estrada', channel: s.channel }; }

    /* ------------------------------ відео ------------------------------ */

    function isoSeconds(iso) {
        var m = /P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/.exec(iso || '');
        return m ? (+m[1] || 0) * 86400 + (+m[2] || 0) * 3600 + (+m[3] || 0) * 60 + (+m[4] || 0) : 0;
    }

    /* Що це за відео: clip — кліп чи пісня, live — виступ, concert — повний концерт, other — решта (блоги, інтерв'ю) */
    var RE_OTHER = /vlog|влог|backstage|бек-?стейдж|бэкстейдж|making|інтерв|интерв|interview|подкаст|podcast|трейлер|trailer|teaser|тизер|запрошу|приглаш|анонс|reaction|реакц|behind|playthrough|review|як знімали|як створю|за кадром|документальн|блог|розігр|прес-?конф|tutorial|караоке|karaoke|вітання|звернення|челендж|challenge|випуск|епізод|серія|#shorts|recap|лаштунк|чекаємо вас|тізер|\(мінус|\(минус|амбасадор|збира[юєї]|вгадайте|день народження|video looks|уколи краси|мудрост|album preview|скоро на|афіша|майстер-клас|donat|донат/i;
    var RE_LIVE = /концерт|concert|\blive\b|наживо|unplugged|\bfest|фест|\btour\b|виступ|палац|stadium|стадіон|акусти|acoustic|\bshow\b|шоу|(?:^|[^а-яіїєґ])тур(?:[^а-яіїєґ]|$)|симфо/i;
    var RE_FULL = /концерт|concert|\blive\b|наживо|unplugged|\bfest|фест|\btour\b|палац|stadium|стадіон|\bshow\b|шоу|(?:^|[^а-яіїєґ])тур(?:[^а-яіїєґ]|$)|симфо|сольн/i;

    function kindOf(title, sec) {
        if (RE_OTHER.test(title)) return 'other';
        if (sec >= 1200) return RE_FULL.test(title) ? 'concert' : 'other';
        if (RE_LIVE.test(title)) return 'live';
        return sec >= 75 && sec <= 600 ? 'clip' : 'other';
    }

    function ofKind(list, kinds) { return list.filter(function (v) { return kinds.indexOf(v.kind) > -1; }); }

    /* Подробиці відео порціями по 50; порядок зберігається */
    function details(net, ids, done, fail) {
        if (!ids.length) return done([]);
        var info = {}, chunks = [], left, failed = 0;
        for (var i = 0; i < ids.length; i += 50) chunks.push(ids.slice(i, i + 50));
        left = chunks.length;
        function end() {
            if (--left) return;
            if (failed && !Object.keys(info).length) return fail(failed);
            done(ids.map(function (id) { return info[id]; }).filter(Boolean));
        }
        chunks.forEach(function (chunk) {
            yt(net, 'videos', {
                part: 'snippet,contentDetails,status', id: chunk.join(','), maxResults: 50,
                fields: 'items(id,snippet(title,publishedAt,channelId,liveBroadcastContent),contentDetails(duration),status(embeddable))'
            }, function (json) {
                (json.items || []).forEach(function (v) {
                    var s = v.snippet, sec = isoSeconds(v.contentDetails && v.contentDetails.duration);
                    if (!sec || s.liveBroadcastContent === 'upcoming' || s.liveBroadcastContent === 'live') return; // ще не вийшло
                    info[v.id] = { id: v.id, title: s.title, ts: s.publishedAt, sec: sec, ch: s.channelId, kind: kindOf(s.title, sec) };
                    if (v.status && v.status.embeddable === false) info[v.id].yt = 1; // автор дозволив перегляд лише на YouTube
                });
                end();
            }, function (code) { failed = code || 1; end(); });
        });
    }

    /* Списки, які YouTube веде для кожного каналу: UULF — усі відео без Shorts, UULP — популярні */
    function listIds(net, prefix, channel, token, limit, done, fail) {
        var p = { part: 'contentDetails', playlistId: prefix + channel.slice(2), maxResults: limit, fields: 'nextPageToken,items(contentDetails(videoId))' };
        if (token) p.pageToken = token;
        yt(net, 'playlistItems', p, function (json) {
            done((json.items || []).map(function (i) { return i.contentDetails.videoId; }), json.nextPageToken || '');
        }, function (code) {
            /* Якщо YouTube колись прибере ці списки, лишаються звичайні «Завантаження» */
            if (code === 404 && prefix === 'UULF') return listIds(net, 'UU', channel, token, limit, done, fail);
            fail(code);
        });
    }

    function loadVideos(net, prefix, channel, done, fail) {
        var key = prefix + channel, hit = cacheGet(key, prefix === 'UULP' ? CACHE_POPULAR : CACHE_FRESH);
        if (hit) return done(hit);
        listIds(net, prefix, channel, '', 50, function (ids) {
            details(net, ids, function (videos) { cacheSet(key, videos); done(videos); }, fail);
        }, fail);
    }

    /* Стрічка новинок: по кілька останніх відео кожного каналу, найновіші спереду */
    function loadFeed(channels, maxAge, done) {
        if (!channels.length) return done([]);
        var key = 'feed_' + Lampa.Utils.hash(channels.slice().sort().join()), hit = cacheGet(key, maxAge);
        if (hit) return done(hit);
        var left = channels.length, ids = [], bad = 0;
        function end() {
            if (--left) return;
            details(new Lampa.Reguest(), ids, function (videos) {
                videos = ofKind(videos, ['clip', 'live', 'concert']).sort(function (a, b) { return a.ts < b.ts ? 1 : -1; }).slice(0, 60);
                if (bad < channels.length / 2) cacheSet(key, videos); // неповну стрічку не запам'ятовуємо
                done(videos);
            }, function () { done([]); });
        }
        channels.forEach(function (ch) {
            listIds(new Lampa.Reguest(), 'UULF', ch, '', 5, function (list) { ids = ids.concat(list); end(); }, function (code) { if (code !== 404) bad++; end(); });
        });
    }

    function homeChannels() {
        var out = subs().map(function (s) { return s.channel; });
        TOP.forEach(function (id) { var a = byId(id); if (a && out.indexOf(a.channel) < 0) out.push(a.channel); });
        return out.slice(0, FEED_MAX);
    }

    /* ------------------------------ сповіщення про нові кліпи ------------------------------ */

    var fresh = {}; // канал -> скільки нових відео

    function countNew(videos) {
        if (videos) countNew.videos = videos;
        fresh = {};
        var total = 0;
        subs().forEach(function (s) {
            var n = (countNew.videos || []).filter(function (v) { return v.ch === s.channel && v.ts > s.seen; }).length;
            if (n) { fresh[s.channel] = n; total += n; }
        });
        $('.lc-total').text(total).toggle(!!total);
        return total;
    }

    function checkNew() {
        var list = subs();
        if (!list.length || Lampa.Storage.field(PLUGIN + '_notify') === false) return;
        loadFeed(list.map(function (s) { return s.channel; }).slice(0, FEED_MAX), CACHE_FRESH, function (videos) {
            var total = countNew(videos), told = readJson('_told', []);
            if (!total) return;
            var news = videos.filter(function (v) { var s = subOf(v.ch); return s && v.ts > s.seen && told.indexOf(v.id) < 0; });
            if (!news.length) return;
            Lampa.Storage.set(PLUGIN + '_told', news.map(function (v) { return v.id; }).concat(told).slice(0, 100));
            Lampa.Noty.show(news.length === 1 ? 'Новий кліп: ' + esc(news[0].title) : 'У ваших артистів ' + plural(news.length, 'нове відео', 'нові відео', 'нових відео') + '. Дивіться у «Кліпи та концерти»');
        });
    }

    /* ------------------------------ аватарки ------------------------------ */

    var logos = null;

    function loadLogos(channels, done) {
        if (!logos) logos = cacheGet('logos', CACHE_LOGOS) || {};
        var need = channels.filter(function (c, i) { return !(c in logos) && channels.indexOf(c) === i; });
        if (!need.length) return done();
        var left = Math.ceil(need.length / 50);
        for (var i = 0; i < need.length; i += 50) (function (chunk) {
            yt(new Lampa.Reguest(), 'channels', { part: 'snippet', id: chunk.join(','), maxResults: 50, fields: 'items(id,snippet(thumbnails))' }, function (json) {
                chunk.forEach(function (c) { logos[c] = ''; });
                (json.items || []).forEach(function (c) {
                    var th = c.snippet.thumbnails || {};
                    logos[c.id] = ((th.high || th.medium || th['default'] || {}).url || '').replace(/=s\d+/, '=s400');
                });
                cacheSet('logos', logos);
                if (!--left) done();
            }, function () { if (!--left) done(); });
        })(need.slice(i, i + 50));
    }

    /* ------------------------------ плеєр ------------------------------ */

    function thumb(id) { return 'https://i.ytimg.com/vi/' + id + '/mqdefault.jpg'; }

    function canAndroid() { return Lampa.Platform.is('android') && Lampa.Android && Lampa.Android.openYoutube; }

    function play(videos, i) {
        var v = videos[i];
        if (canAndroid() && (v.yt || Lampa.Storage.field(PLUGIN + '_player') === 'android')) return Lampa.Android.openYoutube(v.id);
        if (v.yt) return Lampa.Noty.show('Автор дозволив дивитися це відео лише на YouTube');

        var list = videos.filter(function (x) { return !x.yt; }).map(function (x) {
            return {
                title: x.title,
                url: 'https://www.youtube.com/watch?v=' + x.id,
                youtube: true,
                thumbnail: thumb(x.id),
                icon: '<img class="size-youtube" src="' + thumb(x.id) + '" />',
                template: 'selectbox_icon'
            };
        });
        Lampa.Player.play(list.filter(function (x) { return x.url.slice(-11) === v.id; })[0]);
        Lampa.Player.playlist(list); // далі кліпи йдуть самі, один за одним
    }

    /* ------------------------------ картки ------------------------------ */

    function picture(src, onError) {
        var img = $('<img loading="lazy" alt="">'), tries = 0;
        img.on('error', function () {
            /* Сервер аватарок відмовляє, коли запитів багато: пробуємо ще раз із паузою */
            if (/ggpht|googleusercontent/.test(src) && tries < 3) return void setTimeout(function () { img.attr('src', src + '?' + tries); }, 900 * Math.pow(2.2, tries++) + Math.random() * 900);
            img.remove();
            if (onError) onError();
        });
        return img.attr('src', src);
    }

    function photo(box, artist) {
        var none = function () { box.html('<div class="lc-poster__none">' + esc(artist.name.charAt(0)) + '</div>'); };
        var src = logos && logos[artist.channel];
        if (src) box.append(picture(src, none)); else none();
    }

    function button(title, onEnter) {
        return $('<div class="lc-btn selector"></div>').text(title).on('hover:enter', onEnter);
    }

    function openArtist(a) {
        Lampa.Activity.push({ url: '', title: a.name, component: PLUGIN + '_artist', channel: a.channel, name: a.name, page: 1 });
    }

    function posterCard(a) {
        var el = $('<div class="lc-poster selector"><div class="lc-poster__photo"></div><div class="lc-poster__foot"><div class="lc-poster__name"></div></div></div>');
        el.css('background', COLORS[a.genre]);
        el.find('.lc-poster__name').text(a.name);
        photo(el.find('.lc-poster__photo'), a);
        if (fresh[a.channel]) el.append($('<div class="lc-poster__new"></div>').text(plural(fresh[a.channel], 'новинка', 'новинки', 'новинок')));
        return el.on('hover:enter', function () { openArtist(a); });
    }

    function clipCard(videos, i, showDate) {
        var v = videos[i];
        var el = $('<div class="lc-clip selector"><div class="lc-clip__img"><div class="lc-clip__time"></div></div><div class="lc-clip__title"></div><div class="lc-clip__meta"></div></div>');
        el.find('.lc-clip__img').prepend(picture(thumb(v.id)));
        el.find('.lc-clip__time').text(clock(v.sec));
        el.find('.lc-clip__title').text(v.title);
        el.find('.lc-clip__meta').text(v.yt && !canAndroid() ? 'Лише на YouTube' : showDate === false ? '' : dateText(v.ts));
        return el.on('hover:enter', function () { play(videos, i); });
    }

    function ticketCard(videos, i) {
        var v = videos[i], a = byChannel(v.ch), min = Math.round(v.sec / 60);
        var el = $('<div class="lc-ticket selector"><div class="lc-ticket__body"><div class="lc-ticket__img"></div><div class="lc-ticket__text"><div class="lc-ticket__name"></div><div class="lc-ticket__title"></div><div class="lc-ticket__time"></div></div></div></div>');
        el.find('.lc-ticket__img').append(picture(thumb(v.id)));
        el.find('.lc-ticket__name').text(a ? a.name : 'Концерт');
        el.find('.lc-ticket__title').text(v.title);
        el.find('.lc-ticket__time').text(min >= 60 ? Math.floor(min / 60) + ' год ' + (min % 60 ? min % 60 + ' хв' : '') : min + ' хв');
        return el.on('hover:enter', function () { play(videos, i); });
    }

    function concerts() {
        return CONCERTS.map(function (c) { return { id: c[1], title: c[2], sec: c[3] * 60, ch: byId(c[0]).channel, kind: 'concert', ts: '' }; });
    }

    /* ------------------------- базова сторінка ------------------------- */

    function markOpen() {
        setTimeout(function () {
            var a = Lampa.Activity.active();
            $('body').toggleClass('lc-open', !!a && (a.component + '').indexOf(PLUGIN) === 0);
        }, 0);
    }

    /* Дві зони керування: вкладки (якщо є) та вміст. Кожна тримає свій фокус. */
    function basePage(self) {
        var scroll = new Lampa.Scroll({ over: true, step: 300, end_ratio: 2 });
        var html = $('<div class="lc-root"></div>'), page = $('<div class="lc-page"></div>'), rows = [];
        var BLOCKS = '.lc-hero,.lc-line,.lc-tools,.lc-grid';
        self.last = null;
        self.zone = 'body';
        self.tabs = null;
        self.scroll = scroll;
        self.page = page;
        self.net = new Lampa.Reguest();

        self.mount = function () {
            self.activity.loader(true);
            if (self.tabs) { html.append(self.tabs); scroll.minus(self.tabs); } else scroll.minus();
            html.append(scroll.render());
            scroll.append(page);
            return html;
        };

        self.ready = function () {
            if (self.dead) return;
            self.activity.loader(false);
            self.activity.toggle();
        };

        self.bind = function (el, target) {
            return el.on('hover:focus', function () {
                self.last = el[0];
                self.zone = 'body';
                scroll.update(target || el, true);
            });
        };

        self.line = function (parent, title) {
            var line = $('<div class="lc-line"><div class="lc-line__title">' + esc(title) + '</div></div>');
            var rs = new Lampa.Scroll({ horizontal: true, step: 300 });
            rows.push(rs);
            line.append(rs.render());
            parent.append(line);
            return {
                el: line,
                add: function (card) {
                    rs.append(card.on('hover:focus', function () {
                        self.last = card[0];
                        self.zone = 'body';
                        rs.update(card, true);
                        scroll.update(line, true);
                    }));
                }
            };
        };

        self.note = function (parent, text) { parent.append($('<div class="lc-note"></div>').text(text)); };

        self.focusZone = function (zone) {
            if (zone === 'tabs' && !self.tabs) zone = 'body';
            if (zone === 'body' && !page.find('.selector').length && self.tabs) zone = 'tabs';
            self.zone = zone;
            var box = zone === 'tabs' ? self.tabs : scroll.render();
            var target = zone === 'tabs' ? self.tabs.find('.lc-tab--on')[0] : self.last;
            Lampa.Controller.collectionSet(box);
            Lampa.Controller.collectionFocus(target || false, box);
        };

        /* Коли прямо над чи під елементом порожньо: перейти до сусіднього ряду */
        self.jump = function (dir) {
            var blocks = page.find(BLOCKS).filter(function () { return $(this).is(':visible') && $(this).find('.selector').length; });
            var i = blocks.index($(self.last).closest(BLOCKS)), next = i < 0 || i + dir < 0 ? null : blocks[i + dir];
            if (!next) return false;
            Lampa.Controller.collectionFocus($(next).find('.selector')[0], scroll.render());
            return true;
        };

        /* Після зміни вмісту: оновити список елементів, не гублячи фокус */
        self.refresh = function () {
            if (self.dead) return;
            var a = Lampa.Activity.active();
            if (a && a.activity === self.activity && Lampa.Controller.enabled().name === 'content') self.focusZone(self.zone);
        };

        self.start = function () {
            Lampa.Controller.add('content', {
                toggle: function () { self.focusZone(self.zone); },
                left: function () {
                    if (Navigator.canmove('left')) Navigator.move('left');
                    else Lampa.Controller.toggle('menu');
                },
                right: function () { if (Navigator.canmove('right')) Navigator.move('right'); },
                up: function () {
                    if (Navigator.canmove('up')) Navigator.move('up');
                    else if (self.zone === 'body' && self.jump(-1)) return;
                    else if (self.zone === 'body' && self.tabs) self.focusZone('tabs');
                    else Lampa.Controller.toggle('head');
                },
                down: function () {
                    if (self.zone === 'tabs') self.focusZone('body');
                    else if (Navigator.canmove('down')) Navigator.move('down');
                    else self.jump(1);
                },
                back: function () { Lampa.Activity.backward(); }
            });
            Lampa.Controller.toggle('content');
            markOpen();
            if (self.onShow) self.onShow();
        };
        self.pause = markOpen;
        self.stop = markOpen;
        self.render = function () { return html; };
        self.destroy = function () {
            self.dead = true;
            markOpen();
            self.net.clear();
            rows.forEach(function (r) { r.destroy(); });
            scroll.destroy();
            html.remove();
        };
    }

    /* ======================= ГОЛОВНА ======================= */

    var TABS = [['home', 'Головна'], ['b', 'Гурти'], ['f', 'Співачки'], ['m', 'Виконавці'], ['concerts', 'Концерти'], ['mine', 'Мої артисти']];

    function MainPage(object) {
        var self = this, panes = {}, feed = null;
        basePage(self);
        self.tabs = $('<div class="lc-tabs"></div>');

        function addTab(title, onEnter) {
            var el = $('<div class="lc-tab selector"></div>').text(title);
            el.on('hover:focus', function () {
                self.zone = 'tabs';
                var row = self.tabs[0];
                row.scrollLeft = el[0].offsetLeft - (row.clientWidth - el[0].offsetWidth) / 2;
            }).on('hover:enter', onEnter);
            self.tabs.append(el);
            return el;
        }
        TABS.forEach(function (t) {
            var el = addTab(t[1], function () { self.open(t[0]); self.zone = 'tabs'; self.refresh(); }).attr('data-tab', t[0]);
            if (t[0] === 'mine') el.append('<span class="lc-count lc-total" style="display:none"></span>');
        });
        addTab('Знайти артиста', askSearch);

        this.create = function () {
            var html = self.mount();
            loadLogos(ARTISTS.map(function (a) { return a.channel; }).concat(subs().map(function (s) { return s.channel; })), function () {
                if (self.dead) return;
                self.open(object.tab || 'home');
                self.ready();
                countNew();
            });
            return html;
        };

        /* Повернулися зі сторінки артиста: підписки могли змінитися */
        this.onShow = function () {
            var sign = JSON.stringify(subs());
            if (panes.mine && panes.mine.sign !== sign) {
                panes.mine.el.remove();
                delete panes.mine;
                if (self.tab === 'mine') { self.tab = ''; self.open('mine'); self.refresh(); }
            }
        };

        this.open = function (id) {
            var old = panes[self.tab];
            if (old) { old.last = self.last; old.el.detach(); }
            self.tab = object.tab = id; // повернення назад відкриє ту саму вкладку
            self.tabs.find('.lc-tab').each(function () { $(this).toggleClass('lc-tab--on', this.getAttribute('data-tab') === id); });
            var isNew = !panes[id];
            if (isNew) panes[id] = { el: $('<div></div>'), last: null, sign: JSON.stringify(subs()) };
            self.last = panes[id].last;
            self.page.append(panes[id].el);
            if (isNew) (BUILD[id] || group)(panes[id].el, id);
            self.scroll.reset();
            if (self.last) self.scroll.immediate($(self.last), true);
        };

        function withFeed(done) {
            if (feed) return done(feed);
            loadFeed(homeChannels(), CACHE_FEED, function (v) { feed = v; if (!self.dead) done(v); });
        }

        /* Гурти, співачки, виконавці: афіші за жанрами */
        function group(pane, kind) {
            GENRES.forEach(function (g) {
                var list = ARTISTS.filter(function (a) { return a.kind === kind && a.genre === g[0]; });
                if (!list.length) return;
                pane.append('<div class="lc-line__title">' + g[1] + '</div>');
                var grid = $('<div class="lc-grid"></div>');
                list.forEach(function (a) { grid.append(self.bind(posterCard(a))); });
                pane.append(grid);
            });
        }

        var BUILD = {
            home: function (pane) {
                var news = self.line(pane, 'Нові кліпи');
                news.el.hide();
                [['b', 'Гурти'], ['f', 'Співачки'], ['m', 'Виконавці']].forEach(function (k) {
                    var line = self.line(pane, k[1]);
                    ARTISTS.filter(function (a) { return a.kind === k[0]; }).slice(0, 20).forEach(function (a) { line.add(posterCard(a)); });
                });
                if (CONCERTS.length) {
                    var line = self.line(pane, 'Концерти'), all = concerts().slice(0, 15);
                    all.forEach(function (v, i) { line.add(ticketCard(all, i)); });
                }
                withFeed(function (videos) {
                    var list = ofKind(videos, ['clip', 'live']).slice(0, 30), untouched = !self.last || self.last === pane.find('.lc-poster')[0];
                    if (!list.length) return news.el.remove();
                    list.forEach(function (v, i) { news.add(clipCard(list, i)); });
                    news.el.show();
                    if (untouched && self.tab === 'home') self.last = news.el.find('.selector')[0];
                    self.refresh();
                });
            },

            concerts: function (pane) {
                var grid = $('<div class="lc-grid"></div>');
                pane.append(grid);
                function draw(list) {
                    grid.empty();
                    list.forEach(function (v, i) { grid.append(self.bind(ticketCard(list, i))); });
                }
                draw(concerts());
                withFeed(function (videos) {
                    var have = CONCERTS.map(function (c) { return c[1]; });
                    var more = ofKind(videos, ['concert']).filter(function (v) { return have.indexOf(v.id) < 0; });
                    if (!more.length) return;
                    draw(more.concat(concerts()));
                    if (self.tab === 'concerts') self.last = null;
                    self.refresh();
                });
            },

            mine: function (pane) {
                var list = subs();
                if (!list.length) {
                    self.note(pane, 'Тут будуть артисти, на яких ви підписалися, та їхні нові кліпи. Відкрийте артиста й натисніть «Підписатися».');
                    var tools = $('<div class="lc-tools"></div>');
                    pane.append(tools.append(self.bind(button('Обрати гурт', function () { self.open('b'); self.refresh(); }), tools), self.bind(button('Знайти артиста', askSearch), tools)));
                    return;
                }
                var news = self.line(pane, 'Нове від ваших артистів');
                news.el.hide();
                pane.append('<div class="lc-line__title">Ви підписані</div>');
                var grid = $('<div class="lc-grid"></div>');
                list.forEach(function (s) { grid.append(self.bind(posterCard(subArtist(s)))); });
                pane.append(grid);
                loadFeed(list.map(function (s) { return s.channel; }).slice(0, FEED_MAX), CACHE_FRESH, function (videos) {
                    if (self.dead) return;
                    countNew(videos);
                    videos = videos.slice(0, 30);
                    if (!videos.length) return news.el.remove();
                    videos.forEach(function (v, i) { news.add(clipCard(videos, i)); });
                    news.el.show();
                    self.refresh();
                });
            }
        };
    }

    /* ======================= СТОРІНКА АРТИСТА ======================= */

    function ArtistPage(object) {
        var self = this;
        var artist = byChannel(object.channel) || { id: '', name: object.name, kind: '', genre: 'estrada', channel: object.channel };
        basePage(self);

        this.create = function () {
            var html = self.mount(), popular = null, latest = null, left = 3, error = 0;
            function end() { if (!--left && !self.dead) self.show(popular || [], latest || [], error); }
            loadLogos([artist.channel], end);
            loadVideos(self.net, 'UULP', artist.channel, function (v) { popular = v; end(); }, end);
            loadVideos(new Lampa.Reguest(), 'UULF', artist.channel, function (v) { latest = v; end(); }, function (code) { error = code || 1; end(); });
            return html;
        };

        this.show = function (popular, latest, error) {
            var hits = ofKind(popular, ['clip']);
            var hero = $('<div class="lc-hero"><div class="lc-hero__photo"></div><div class="lc-hero__body"><div class="lc-hero__name"></div><div class="lc-hero__sub"></div></div></div>').css('background', COLORS[artist.genre]);
            hero.find('.lc-hero__name').text(artist.name);
            var genre = GENRES.filter(function (g) { return g[0] === artist.genre; })[0];
            var last = ofKind(latest, ['clip'])[0];
            hero.find('.lc-hero__sub').text((artist.kind ? KINDS[artist.kind] + ', ' + genre[1].toLowerCase() + '. ' : '') + (last ? 'Останній кліп: ' + dateText(last.ts) : ''));
            photo(hero.find('.lc-hero__photo'), artist);

            var buttons = [];
            if (hits.length) buttons.push(button('Увімкнути все підряд', function () {
                var able = hits.filter(function (v) { return !v.yt; });
                play(able.length ? able : hits, 0);
            }).addClass('lc-btn--main'));
            var sub = button(subOf(artist.channel) ? 'Відписатися' : 'Підписатися', function () { sub.text(toggleSub(artist) ? 'Відписатися' : 'Підписатися'); });
            buttons.push(sub);
            if (latest.length) buttons.push(button('Усі відео', function () {
                Lampa.Activity.push({ url: '', title: artist.name + ': усі відео', component: PLUGIN + '_videos', channel: artist.channel, name: artist.name, page: 1 });
            }));
            buttons.forEach(function (b) { hero.find('.lc-hero__body').append(self.bind(b, hero)); });
            self.page.append(hero);

            var all = latest.concat(popular.filter(function (v) { return !latest.some(function (x) { return x.id === v.id; }); }));
            [
                ['Нові кліпи', ofKind(latest, ['clip']), clipCard],
                ['Популярні кліпи', hits, clipCard],
                ['Концерти', ofKind(all, ['concert']), ticketCard],
                ['Живі виступи', ofKind(all, ['live']), clipCard],
                ['Інтерв\'ю, зйомки та інше', ofKind(latest, ['other']), clipCard]
            ].forEach(function (r) {
                if (!r[1].length) return;
                var line = self.line(self.page, r[0]), list = r[1].slice(0, 30);
                list.forEach(function (v, i) { line.add(r[2](list, i)); });
            });
            if (!all.length) self.note(self.page, errorText(error || 404));
            markSeen(artist.channel);
            self.ready();
        };
    }

    /* ======================= УСІ ВІДЕО КАНАЛУ ======================= */

    function VideosPage(object) {
        var self = this, grid = $('<div class="lc-grid"></div>'), all = [], token = '', loading = false, finished = false;
        basePage(self);

        this.create = function () {
            var html = self.mount();
            self.page.append($('<div class="lc-line__title"></div>').text(object.name + ': усі відео')).append(grid);
            self.scroll.onEnd = function () { self.next(); };
            self.next();
            return html;
        };

        this.next = function () {
            if (loading || finished) return;
            loading = true;
            var first = !all.length;
            function fail(code) {
                loading = false;
                if (self.dead) return;
                if (!first) return Lampa.Noty.show(errorText(code));
                self.note(self.page, errorText(code));
                self.ready();
            }
            listIds(self.net, 'UULF', object.channel, token, 50, function (ids, next) {
                details(self.net, ids, function (videos) {
                    if (self.dead) return;
                    loading = false;
                    token = next;
                    finished = !next;
                    videos.forEach(function (v) {
                        all.push(v);
                        grid.append(self.bind(clipCard(all, all.length - 1)));
                    });
                    if (!videos.length && next) return self.next();
                    if (first) self.ready(); else self.refresh();
                }, fail);
            }, fail);
        };
    }

    /* ======================= ПОШУК АРТИСТА ======================= */

    function askSearch() {
        var from = Lampa.Controller.enabled().name;
        Lampa.Input.edit({ title: 'Гурт або виконавець', value: '', free: true, nosave: true, nomic: true }, function (text) {
            Lampa.Controller.toggle(from);
            text = (text || '').trim();
            if (text) Lampa.Activity.push({ url: '', title: 'Пошук: ' + text, component: PLUGIN + '_search', query: text, page: 1 });
        });
    }

    /* «Бумбокс» і «bumboks», «Хардкісс» і «hardkiss» мають знаходитися однаково */
    var LAT = { а: 'a', б: 'b', в: 'v', г: 'h', ґ: 'g', д: 'd', е: 'e', є: 'e', ж: 'zh', з: 'z', и: 'y', і: 'i', ї: 'i', й: 'i', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'kh', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'shch', ь: '', ю: 'iu', я: 'ia', ы: 'y', э: 'e', ё: 'e', ъ: '' };

    function simple(s) {
        return s.toLowerCase().replace(/[а-яёєіїґ]/g, function (c) { return c in LAT ? LAT[c] : c; }).replace(/ks/g, 'x').replace(/y/g, 'i').replace(/w/g, 'v').replace(/[^a-z0-9]/g, '').replace(/(.)\1+/g, '$1');
    }

    /* Як латинські назви вимовляють українською: щоб їх можна було знайти й голосом */
    var ALIAS = {
        hardkiss: 'хардкіс', kalush: 'калуш', kalushorch: 'калуш оркестра', kazka: 'казка', goa: 'го ей гоу а', skryabin: 'кузьма', tnmk: 'танок на майдані конго', vv: 'вв олег скрипка', okean: 'вакарчук',
        kozak: 'козак систем', onuka: 'онука', tvorchi: 'творчі', ziferblat: 'циферблат', latex: 'латексфауна', otorvald: 'оторвальд', tember: 'тембер бланш', jinjer: 'джинджер', ignea: 'ігнеа', otvinta: 'от вінта',
        probass: 'пробас харді', schmal: 'шмальгаузен', yagody: 'ягоди', motanka: 'мотанка', sixsters: 'сікстерс', kadnay: 'каднай', dorofeeva: 'надя дорофєєва', jerry: 'джері хейл яна шемаєва', klavdia: 'клавдія петрівна',
        alyona: 'альона альона', kola: 'кола', nk: 'nk', tayanna: 'таянна', tarabarova: 'світлана тарабарова', domiy: 'домій', lely: 'лелі', kristonko: 'крістонко', mamarika: 'мамаріка', lelka: 'лелека', topolia: 'альоша',
        monatik: 'монатік', yaktak: 'яктак', skofka: 'скофка', dantes: 'володимир дантес', wellboy: 'велбой', sadsvit: 'сад світ', parfeniuk: 'парфенюк', shumei: 'шумей', drevo: 'древо', cheev: 'чіів', yarmak: 'ярмак', melovin: 'меловін', khayat: 'хаят', enleo: 'енлео', serduchka: 'данилко'
    };

    function matches(a, q) {
        return [a.name, a.id].concat((ALIAS[a.id] || '').split('|')).some(function (x) { return x && simple(x).indexOf(q) > -1; });
    }

    function searchChannels(net, query, done, fail) {
        var key = 'search_' + query.toLowerCase(), hit = cacheGet(key, CACHE_LOGOS);
        if (hit) return done(hit);
        yt(net, 'search', { part: 'snippet', q: query, type: 'channel', maxResults: 15, relevanceLanguage: 'uk', regionCode: 'UA', fields: 'items(id(channelId),snippet(title))' }, function (json) {
            var box = document.createElement('textarea');
            var list = (json.items || []).map(function (c) {
                box.innerHTML = c.snippet.title;
                return { channel: c.id.channelId, name: box.value };
            }).filter(function (c) { return c.channel && !/ - Topic$/.test(c.name); });
            cacheSet(key, list);
            done(list);
        }, fail);
    }

    function SearchPage(object) {
        var self = this;
        basePage(self);

        this.create = function () {
            var html = self.mount(), q = simple(object.query);
            var found = ARTISTS.filter(function (a) { return q && matches(a, q); });
            loadLogos(ARTISTS.map(function (a) { return a.channel; }), function () {
                if (self.dead) return;
                if (found.length) {
                    self.page.append($('<div class="lc-line__title"></div>').text('У каталозі'));
                    var grid = $('<div class="lc-grid"></div>');
                    found.forEach(function (a) { grid.append(self.bind(posterCard(a))); });
                    self.page.append(grid);
                    var tools = $('<div class="lc-tools"></div>');
                    self.page.append(tools.append(self.bind(button('Шукати ще на YouTube', function () { tools.remove(); self.last = null; self.youtube(self.refresh); }), tools)));
                    self.ready();
                } else self.youtube(self.ready);
            });
            return html;
        };

        this.youtube = function (done) {
            searchChannels(self.net, object.query, function (list) {
                loadLogos(list.map(function (c) { return c.channel; }), function () {
                    if (self.dead) return;
                    if (!list.length) self.note(self.page, 'На YouTube немає каналу з такою назвою. Спробуйте написати її інакше.');
                    else {
                        self.page.append($('<div class="lc-line__title"></div>').text('Канали на YouTube'));
                        var grid = $('<div class="lc-grid"></div>');
                        list.forEach(function (c) { grid.append(self.bind(posterCard(byChannel(c.channel) || { id: '', name: c.name, kind: '', genre: 'estrada', channel: c.channel }))); });
                        self.page.append(grid);
                    }
                    done();
                });
            }, function (code) { if (!self.dead) { self.note(self.page, errorText(code)); done(); } });
        };
    }

    /* ------------------------------ запуск ------------------------------ */

    function addMenu() {
        var item = $('<li class="menu__item selector" data-action="' + PLUGIN + '"><div class="menu__ico">' + MENU_ICON + '</div><div class="menu__text">' + TITLE + '<span class="lc-count lc-total" style="display:none"></span></div></li>');
        item.on('hover:enter', function () { Lampa.Activity.push({ url: '', title: TITLE, component: PLUGIN + '_main', page: 1 }); });
        $('.menu .menu__list').eq(0).append(item);
    }

    function addSettings() {
        if (!Lampa.SettingsApi) return;
        Lampa.SettingsApi.addComponent({ component: PLUGIN, name: TITLE, icon: MENU_ICON });
        Lampa.SettingsApi.addParam({
            component: PLUGIN,
            param: { name: PLUGIN + '_notify', type: 'trigger', 'default': true },
            field: { name: 'Повідомляти про нові кліпи', description: 'Коли в артиста, на якого ви підписані, виходить нове відео' }
        });
        Lampa.SettingsApi.addParam({
            component: PLUGIN,
            param: { name: PLUGIN + '_player', type: 'select', values: { lampa: 'Плеєр Lampa', android: 'Застосунок YouTube' }, 'default': 'lampa' },
            field: { name: 'Чим відкривати кліпи', description: 'Застосунок YouTube працює лише в Lampa для Android' }
        });
        Lampa.SettingsApi.addParam({
            component: PLUGIN,
            param: { name: PLUGIN + '_yt_key', type: 'input', values: '', 'default': '', placeholder: 'вбудований ключ' },
            field: { name: 'Власний YouTube API ключ', description: 'Необов\'язково. Потрібен, якщо вбудований вичерпав денний ліміт' }
        });
        Lampa.SettingsApi.addParam({
            component: PLUGIN,
            param: { name: PLUGIN + '_clear', type: 'trigger', 'default': false },
            field: { name: 'Оновити дані', description: 'Завантажити кліпи та фото заново. Підписки залишаться' },
            onChange: function () {
                logos = null;
                Lampa.Storage.set(PLUGIN + '_cache', {});
                Lampa.Noty.show('Дані оновляться, коли ви відкриєте плагін');
            }
        });
    }

    function start() {
        $('head').append('<style id="' + PLUGIN + '-css">' + CSS + '</style>');
        Lampa.Component.add(PLUGIN + '_main', MainPage);
        Lampa.Component.add(PLUGIN + '_artist', ArtistPage);
        Lampa.Component.add(PLUGIN + '_videos', VideosPage);
        Lampa.Component.add(PLUGIN + '_search', SearchPage);
        addSettings();
        addMenu();
        setTimeout(checkNew, 8000);
        setInterval(function () { if (!document.hidden && !$('body').hasClass('player--viewing')) checkNew(); }, CACHE_FRESH);
    }

    if (window.appready) start();
    else Lampa.Listener.follow('app', function (e) { if (e.type === 'ready') start(); });
})();
