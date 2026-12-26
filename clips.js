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
    /* Де лежить плагін: поруч із ним сторінка плеєра player.html */
    var HOME = (/^(.*\/)clips\.js/.exec((document.currentScript || {}).src || '') || [])[1] || 'https://fikus-sup4ik.github.io/lampa-clips/';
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
     * Нічний синій фон і кольорові підписи під фото: у кожного жанру свій колір.
     * Нагорі головної стоїть HD-кадр кліпу, на якому зупинився пульт. Прикрас немає: колір дають фото та кліпи.
     * Розміри в em: Lampa робить em часткою ширини екрана, тому на телевізорі все пропорційне.
     */
    var FONT = 'Geologica,"Segoe UI",Roboto,Arial,sans-serif';
    var NIGHT = '#0e1746', RISE = '#1c2a6b', CREAM = '#fff3d6', SOFT = '#b0bbea';
    var COLORS = { pop: '#f59ac0', rock: '#f56d4e', rap: '#fbb735', folk: '#86d6b6', estrada: '#93bbf7' };
    var FLEX = 'display:-webkit-box;display:-webkit-flex;display:flex;', MID = '-webkit-box-align:center;-webkit-align-items:center;align-items:center;', FIX = '-webkit-flex-shrink:0;flex-shrink:0;';
    var CUT = 'white-space:nowrap;overflow:hidden;text-overflow:ellipsis;', RING = 'box-shadow:0 0 0 .22em ' + CREAM + ';-webkit-transform:scale(1.05);transform:scale(1.05);';
    var MOVE = '-webkit-transition:-webkit-transform 150ms cubic-bezier(.23,1,.32,1);transition:transform 150ms cubic-bezier(.23,1,.32,1);';

    var CSS = [
        '.lc-root{position:relative;color:' + CREAM + ';background:' + NIGHT + ';font-family:' + FONT + ';font-weight:400}',
        '.lc-root .empty{color:inherit}',
        '.lc-wide{height:100vh;margin-top:-4em;overflow:hidden}',
        'body.lc-open .wrap__content{background:none}',
        'body.lc-open.lc-tv .head{opacity:0;pointer-events:none}',
        'body.lc-open:not(.lc-tv) .head,body.lc-open .navigation-bar,body.lc-open .navigation-bar__body{background:' + NIGHT + ' !important}',
        /* Висоту сторінки рахує Lampa: екран мінус її шапка мінус цей невидимий блок */
        '.lc-ghost{position:absolute;visibility:hidden;width:0;height:1.2em}',
        '.lc-playing .lc-ghost{height:6.2em}',
        '.lc-i{display:block;width:1.5em;height:1.5em;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}',
        '.lc-i--f{fill:currentColor;stroke:none}',

        /* розділи */
        '.lc-tabs{position:relative;z-index:3;' + FLEX + MID + 'height:5em;padding:0 3.2em 0 4em}',
        '.lc-menu{' + FIX + 'width:3.4em;cursor:pointer;color:' + SOFT + '}.lc-menu .lc-i{width:1.8em;height:1.8em}',
        '.lc-nav{' + FLEX + '-webkit-box-flex:1;-webkit-flex:1;flex:1;min-width:0;overflow-x:auto;scrollbar-width:none}',
        '.lc-nav::-webkit-scrollbar{display:none}',
        '.lc-tab{' + FLEX + MID + FIX + 'height:2.3em;padding:0 .8em;margin-right:.35em;border-radius:.5em;font-size:1.18em;font-weight:500;color:' + SOFT + ';white-space:nowrap;cursor:pointer}',
        '.lc-tab--on{color:' + CREAM + ';font-weight:700}',
        '.lc-tab--icon{position:relative;' + '-webkit-box-pack:center;-webkit-justify-content:center;justify-content:center;width:2.3em;padding:0;margin:0 0 0 .3em}',
        '.lc-tab.focus,.lc-btn.focus,.lc-key.focus{background:' + CREAM + ';color:' + NIGHT + '}',
        '.lc-count{display:inline-block;min-width:1.6em;margin-left:.55em;padding:0 .4em;box-sizing:border-box;border-radius:.8em;background:' + COLORS.rap + ';color:' + NIGHT + ';font-size:.8em;font-weight:700;line-height:1.6;text-align:center}',

        /* кадр кліпу нагорі головної */
        '.lc-view{position:absolute;z-index:0;right:0;top:0;width:62em;height:34.9em;overflow:hidden;opacity:0;transition:opacity 220ms ease}',
        '.lc-stage .lc-view{opacity:1}.lc-stage.lc-deep .lc-view{opacity:0}',
        '.lc-view__pic{position:absolute;left:0;top:0;right:0;bottom:0;opacity:0;background-size:cover;background-position:center;transition:opacity 240ms ease}',
        '.lc-view__pic--on{opacity:1}',
        '.lc-view:after{content:"";position:absolute;left:0;top:0;right:0;bottom:0;background:linear-gradient(to right,' + NIGHT + ' 4%,rgba(14,23,70,.8) 26%,rgba(14,23,70,0) 62%),linear-gradient(to top,' + NIGHT + ' 6%,rgba(14,23,70,0) 46%),linear-gradient(to bottom,rgba(14,23,70,.88),rgba(14,23,70,0) 24%)}',
        '.lc-show{' + FLEX + '-webkit-box-orient:vertical;-webkit-flex-direction:column;flex-direction:column;-webkit-box-pack:end;-webkit-justify-content:flex-end;justify-content:flex-end;height:18.4em;padding:0 4em 1.7em;box-sizing:border-box}',
        '.lc-show__name{max-width:11.5em;max-height:2.1em;padding-bottom:.14em;overflow:hidden;font-size:4.2em;font-weight:700;line-height:1.05;letter-spacing:-.02em}',
        '.lc-show--mid .lc-show__name{max-width:11.5em;font-size:3.4em}.lc-show--long .lc-show__name{max-width:15.5em;max-height:3.3em;font-size:2.5em;line-height:1.1;letter-spacing:-.01em}',
        '.lc-show__who{margin-top:.55em;font-size:1.5em;font-weight:600;line-height:1.3}',
        '.lc-show__about{margin-top:.2em;font-size:1.1em;line-height:1.4;color:' + SOFT + '}',
        '.lc-show .lc-btn{display:none}',

        /* сторінка й ряди */
        '.lc-root > .scroll{position:relative;z-index:2}',
        '.lc-root > .scroll > .scroll__content{padding:0}',
        '.lc-page{padding:0 0 3em}',
        '.lc-line{margin:0 0 2em}',
        '.lc-title{padding:0 2.76em;font-size:1.45em;font-weight:700;line-height:1.4}',
        '.lc-line .scroll__content{padding:.75em 0 .6em}',
        '.lc-line .scroll__body{display:-webkit-inline-box;display:-webkit-inline-flex;display:inline-flex;padding-left:4em}',
        '.lc-line .selector{' + FIX + '}',
        '.lc-grid{' + FLEX + '-webkit-flex-wrap:wrap;flex-wrap:wrap;padding:1em 0 1em 4em}',
        '.lc-grid > *{margin-bottom:1.9em}',
        '.lc-pic{position:relative;overflow:hidden;background:' + RISE + '}',
        '.lc-pic img{position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity 200ms ease}',
        '.lc-pic .lc-seen{opacity:1}',
        '.lc-none{position:absolute;left:0;right:0;top:50%;margin-top:-.6em;text-align:center;font-weight:700;font-size:4em;line-height:1.2}',

        /* артист: фото й підпис кольору жанру */
        '.lc-face{position:relative;width:14em;margin-right:1.38em;white-space:normal;cursor:pointer}',
        '.lc-face__card{border-radius:.8em;overflow:hidden;color:' + NIGHT + ';' + MOVE + '}',
        '.lc-face .lc-pic{height:14em}.lc-face .lc-none{color:' + CREAM + '}',
        '.lc-face__foot{' + FLEX + MID + 'height:3.9em;padding:0 1em}',
        '.lc-face__name{max-height:2.3em;overflow:hidden;font-size:1.18em;font-weight:700;line-height:1.15}',
        '.lc-face__new{position:absolute;z-index:2;left:.8em;top:.8em;padding:0 .6em;border-radius:.4em;background:' + CREAM + ';color:' + NIGHT + ';font-weight:700;line-height:1.8}',
        '.lc-face.focus .lc-face__card{' + RING + '}',

        /* кліпи та концерти */
        '.lc-clip{position:relative;width:19.4em;margin-right:1.4em;white-space:normal;cursor:pointer}',
        '.lc-clip--big,.lc-grid .lc-clip{width:24.4em}',
        '.lc-clip .lc-pic{height:0;padding-bottom:56.25%;border-radius:.8em;' + MOVE + '}',
        '.lc-clip.focus .lc-pic{' + RING + '}',
        '.lc-clip__time{position:absolute;z-index:1;right:.6em;bottom:.6em;padding:0 .5em;border-radius:.4em;background:' + NIGHT + ';font-weight:600;line-height:1.7;font-variant-numeric:tabular-nums}',
        '.lc-clip__name{margin-top:.85em;font-size:1.12em;font-weight:600;line-height:1.35;' + CUT + '}',
        '.lc-clip__who{margin-top:.1em;line-height:1.4;color:' + SOFT + ';' + CUT + '}',
        '.lc-clip.lc-on .lc-clip__name{color:' + COLORS.rap + '}',
        '.lc-more{' + FLEX + MID + '-webkit-box-pack:center;-webkit-justify-content:center;justify-content:center;position:absolute;left:0;top:0;right:0;bottom:0;padding:0 1.4em;font-size:1.25em;font-weight:700;line-height:1.3;text-align:center}',
        '.lc-more .lc-i{' + FIX + 'margin-right:.5em}',

        /* сторінка артиста */
        '.lc-panel{' + FLEX + 'height:18.6em;margin:.4em 4em 1.8em;border-radius:1.2em;overflow:hidden;color:' + NIGHT + '}',
        '.lc-panel .lc-pic{' + FIX + 'width:18.6em}.lc-panel .lc-none{color:' + CREAM + '}',
        '.lc-playing .lc-wide .lc-panel{height:16.4em}.lc-playing .lc-wide .lc-panel .lc-pic{width:16.4em}', // щоб під панеллю вміщався цілий ряд
        '.lc-panel__body{' + FLEX + '-webkit-box-orient:vertical;-webkit-flex-direction:column;flex-direction:column;-webkit-box-pack:center;-webkit-justify-content:center;justify-content:center;-webkit-box-flex:1;-webkit-flex:1;flex:1;min-width:0;padding:0 2.4em}',
        '.lc-panel__name{font-weight:700;line-height:1;letter-spacing:-.03em}',
        '.lc-panel__about{margin:.7em 0 1.3em;font-size:1.2em;font-weight:500;line-height:1.35}',
        '.lc-btns{' + FLEX + '-webkit-flex-wrap:wrap;flex-wrap:wrap}',
        '.lc-btn{display:-webkit-inline-box;display:-webkit-inline-flex;display:inline-flex;vertical-align:top;' + MID + 'height:2.7em;padding:0 1.15em;margin-right:.7em;border-radius:.6em;background:' + RISE + ';font-size:1.15em;font-weight:600;white-space:nowrap;cursor:pointer}',
        '.lc-btn .lc-i{width:1.25em;height:1.25em;margin:0 .55em 0 -.15em}',
        '.lc-btn--main{background:' + COLORS.rock + ';color:' + NIGHT + '}',
        '.lc-panel .lc-btn{background:rgba(14,23,70,.14)}.lc-panel .lc-btn--main{background:' + NIGHT + ';color:' + CREAM + '}',
        '.lc-panel .lc-btn.focus{background:' + CREAM + ';color:' + NIGHT + ';box-shadow:0 0 0 .2em ' + NIGHT + '}',

        '.lc-tools{padding:1em 4em}',
        '.lc-note{max-width:44em;padding:.6em 3.33em .4em;font-size:1.2em;line-height:1.5}',

        /* плеєр: з'являється, коли щось увімкнули */
        '.lc-bar{display:none;position:fixed;z-index:12;left:0;right:0;bottom:0;height:5em;background:' + RISE + ';color:' + CREAM + ';font-family:' + FONT + '}',
        'body.lc-open.lc-playing .lc-bar{display:block}',
        'body.lc-tv.menu--open .lc-bar:not(.lc-bar--full){display:none}',
        '.lc-now{position:absolute;left:4em;top:.8em;width:25em;height:3.4em}',
        '.lc-screen{position:absolute;left:0;top:0;width:6.05em;height:3.4em;border-radius:.5em;overflow:hidden;background:' + NIGHT + ';cursor:pointer}',
        '.lc-screen img,.lc-screen iframe{position:absolute;left:0;top:0;width:100%;height:100%;border:0;object-fit:cover}',
        '.lc-screen__lid{position:absolute;left:0;top:0;right:0;bottom:0}',
        '.lc-screen.focus{box-shadow:0 0 0 .22em ' + CREAM + '}',
        '.lc-now__text{position:absolute;left:7.2em;right:0;top:.25em}',
        '.lc-song__name{font-size:1.08em;font-weight:600;line-height:1.35;' + CUT + '}',
        '.lc-song__who{line-height:1.4;color:' + SOFT + ';' + CUT + '}',
        '.lc-ctl{position:absolute;left:50%;top:.8em;width:17em;margin-left:-8.5em;height:3.4em;' + FLEX + MID + '-webkit-box-pack:justify;-webkit-justify-content:space-between;justify-content:space-between}',
        '.lc-key{' + FLEX + MID + '-webkit-box-pack:center;-webkit-justify-content:center;justify-content:center;width:2.9em;height:2.9em;border-radius:.6em;cursor:pointer}',
        '.lc-key--play .lc-i{width:2.1em;height:2.1em}',
        '.lc-key--extra{color:' + SOFT + '}.lc-key--on{color:' + COLORS.rap + '}',
        '.lc-bar .lc-pause,.lc-bar--on .lc-play{display:none}.lc-bar--on .lc-pause{display:block}',
        '.lc-bar--wait .lc-key--play{opacity:.5}',
        '.lc-end{position:absolute;right:3.4em;top:.8em;height:3.4em;' + FLEX + MID + '}',
        '.lc-end__time{margin-right:1em;color:' + SOFT + ';white-space:nowrap;font-variant-numeric:tabular-nums}',
        '.lc-rail{position:relative;height:.24em;background:rgba(255,243,214,.2)}',
        '.lc-rail i{position:absolute;left:0;top:0;bottom:0;width:100%;background:' + COLORS.rock + ';-webkit-transform-origin:0 50%;transform-origin:0 50%;-webkit-transform:scaleX(0);transform:scaleX(0)}',
        '.lc-seek{position:absolute;left:0;right:0;top:-.5em;padding:.5em 0;cursor:pointer}',
        '.lc-seek.focus .lc-rail{height:.7em;margin:-.23em 0;background:rgba(255,243,214,.45)}.lc-seek.focus i{background:' + CREAM + '}',

        /* те саме відео на весь екран */
        '.lc-bar--full{z-index:60}',
        'body.lc-full .background,body.lc-full .lc-root{visibility:hidden}', // під відео не малюємо нічого зайвого
        '.lc-bar--full .lc-screen{position:fixed;width:100%;height:100%;border-radius:0;background:#000;box-shadow:none}',
        '.lc-bar--full .lc-screen img{object-fit:contain}body.lc-tv .lc-bar--full .lc-screen img{object-fit:cover}.lc-bar:not(.lc-bar--seen) .lc-screen img{z-index:1}.lc-screen__lid{z-index:2}',
        '.lc-bar--full .lc-ctl,.lc-bar--full .lc-end,.lc-bar--full .lc-seek,.lc-bar--full .lc-now__text{display:none}',
        '.lc-hud{display:none;position:fixed;left:0;right:0;bottom:0;padding:7em 4em 2.4em;background:linear-gradient(to top,rgba(0,0,0,.85),rgba(0,0,0,0));pointer-events:none}',
        '.lc-hud__name{font-size:2.6em;font-weight:700;line-height:1.2;letter-spacing:-.01em}.lc-hud__who{margin-top:.25em;font-size:1.3em;font-weight:500}',
        '.lc-hud__seek{padding:1.2em 0 .6em;pointer-events:auto;cursor:pointer}.lc-hud .lc-rail{height:.35em}',
        '.lc-hud__time{font-size:1.1em;font-variant-numeric:tabular-nums}',
        '.lc-bar--full.lc-bar--hud .lc-hud{display:block}',
        '.lc-shut{display:none;position:fixed;right:1.6em;top:1.6em;width:3em;height:3em;border-radius:.6em;background:rgba(14,23,70,.85);' + MID + '-webkit-box-pack:center;-webkit-justify-content:center;justify-content:center;cursor:pointer}',
        '.lc-bar--full.lc-bar--hud .lc-shut{display:-webkit-box;display:-webkit-flex;display:flex}',

        '@media (max-width:620px){',
        '.lc-ghost{height:4.4em}.lc-playing .lc-ghost{height:9.8em}',
        '.lc-tabs{height:4.4em;padding:0 .8em}.lc-menu{display:none}.lc-tab{height:2.9em;font-size:1.25em;padding:0 .7em;margin-right:0}.lc-tab--icon{width:2.6em;margin:0;padding:0}',
        '.lc-view{position:relative;right:auto;width:100%;height:0;padding-bottom:56.25%}.lc-view:after{background:linear-gradient(to top,' + NIGHT + ',rgba(14,23,70,0) 45%)}',
        '.lc-show{position:relative;display:block;height:auto;margin-top:-2em;padding:0 1.5em 2.4em}.lc-show__name{max-width:none;font-size:3.4em}.lc-show--mid .lc-show__name{max-width:none;font-size:2.8em}.lc-show--long .lc-show__name{max-width:none;font-size:2.2em}',
        '.lc-show .lc-btn{display:-webkit-inline-box;display:-webkit-inline-flex;display:inline-flex;height:3.2em;margin-top:1.1em;font-size:1.35em}',
        '.lc-title{padding:0 .94em;font-size:1.6em}.lc-line .scroll__body,.lc-grid{padding-left:1.5em}.lc-tools{padding:1em 1.5em}.lc-note{padding-left:1.25em;padding-right:1.25em;font-size:1.3em}',
        '.lc-btn{height:3.2em;margin-bottom:.6em}',
        '.lc-grid .lc-face{width:45.5%;margin-right:4%}.lc-grid .lc-face .lc-pic{height:0;padding-bottom:100%}.lc-grid .lc-clip{width:95.5%;margin-right:0}.lc-clip__name{font-size:1.3em}.lc-clip__who{font-size:1.15em}',
        '.lc-panel{display:block;height:auto;margin:.4em 1.5em 2em}.lc-panel .lc-pic{width:100%;height:0;padding-bottom:75%}.lc-panel__body{padding:1.7em 1.5em 1.2em}',
        '.lc-bar{height:5.4em}.lc-now{left:1.2em;top:1em;right:13em;width:auto}.lc-song__name{font-size:1.2em}.lc-song__who,.lc-panel__about,.lc-show__about{font-size:1.2em}.lc-count{font-size:.9em}.lc-ctl{left:auto;right:.7em;top:.8em;width:11.6em;height:3.8em;margin:0}.lc-ctl .lc-key{width:3.8em;height:3.8em}.lc-key--extra,.lc-end{display:none}',
        '.lc-hud{padding:5em 1.5em 2.4em}',
        '}',
        '@media (prefers-reduced-motion:reduce){.lc-view,.lc-view__pic,.lc-pic img,.lc-face__card,.lc-clip .lc-pic{transition:none}.lc-face.focus .lc-face__card,.lc-clip.focus .lc-pic{-webkit-transform:none;transform:none}}',
        'body:not(.advanced--animation) .lc-root *{transition:none}'
    ].join('\n');

    /* Значки одного набору: контур 2 на полі 24 */
    var ICONS = {
        menu: '<path d="M4 7h16M4 12h16M4 17h10"/>',
        logo: '<path d="M3 10v4M7 7v10M12 3v18M17 7v10M21 10v4"/>',
        heart: '<path d="M12 20S4 15 4 9.500A4.200 4.200 0 0 1 12 7.500 4.200 4.200 0 0 1 20 9.500C20 15 12 20 12 20z"/>',
        search: '<circle cx="11" cy="11" r="7"/><path d="M16.500 16.500L21 21"/>',
        gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.700 1.700 0 0 0 .3 1.800l.1.1a2 2 0 1 1-2.800 2.800l-.1-.1a1.700 1.700 0 0 0-2.900 1.200v.2a2 2 0 1 1-4 0v-.1a1.700 1.700 0 0 0-2.900-1.200l-.1.1a2 2 0 1 1-2.800-2.800l.1-.1a1.700 1.700 0 0 0-1.200-2.900H3a2 2 0 1 1 0-4h.1a1.700 1.700 0 0 0 1.200-2.900l-.1-.1a2 2 0 1 1 2.800-2.800l.1.1a1.700 1.700 0 0 0 2.900-1.200V3a2 2 0 1 1 4 0v.1a1.700 1.700 0 0 0 2.900 1.200l.1-.1a2 2 0 1 1 2.800 2.800l-.1.1a1.700 1.700 0 0 0 1.200 2.900h.2a2 2 0 1 1 0 4h-.1a1.700 1.700 0 0 0-1.600 1z"/>',
        mix: '<path d="M3 7h3.500l9 10H21M3 17h3.500l2.500-2.800M13 9.800L15.500 7H21M18.500 4.500L21 7l-2.500 2.500M18.500 14.500L21 17l-2.500 2.500"/>',
        loop: '<path d="M17 3l3 3-3 3M20 6H8a4 4 0 0 0-4 4v1M7 21l-3-3 3-3M4 18h12a4 4 0 0 0 4-4v-1"/>',
        full: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>',
        shut: '<path d="M6 6l12 12M18 6L6 18"/>',
        play: '#<path d="M7 4.500v15a.8.8 0 0 0 1.200.7l12-7.500a.8.8 0 0 0 0-1.400l-12-7.500A.8.8 0 0 0 7 4.500z"/>',
        pause: '#<rect x="6" y="4.500" width="4.200" height="15" rx="1.200"/><rect x="13.800" y="4.500" width="4.200" height="15" rx="1.200"/>',
        next: '#<path d="M5 5v14a.7.7 0 0 0 1.100.6L16 12.600V19a1 1 0 0 0 1 1h1a1 1 0 0 0 1-1V5a1 1 0 0 0-1-1h-1a1 1 0 0 0-1 1v6.400L6.100 4.400A.7.7 0 0 0 5 5z"/>',
        prev: '#<path d="M19 5v14a.7.7 0 0 1-1.100.6L8 12.600V19a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h1a1 1 0 0 1 1 1v6.400l9.900-7A.7.7 0 0 1 19 5z"/>'
    };

    function icon(name, cls) {
        var solid = ICONS[name].charAt(0) === '#';
        return '<svg class="lc-i' + (solid ? ' lc-i--f' : '') + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24">' + ICONS[name].replace('#', '') + '</svg>';
    }

    var MENU_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round">' + ICONS.logo + '</svg>';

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

    /* «Гурт - Пісня (Official Video) | Прем'єра» → «Гурт - Пісня» */
    function cleanTitle(t) {
        var c = t.replace(/\s*[(\[][^)\]]*(official|video|audio|відео|кліп|прем|lyric|visuali|mood)[^)\]]*[)\]]/gi, '').replace(/\s*\|.*$/, '').trim();
        return c.length > 3 ? c : t;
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

    /* ------------------------------ плеєр унизу ------------------------------
     * Кліп відкривається на весь екран, «Назад» згортає його вниз, і він грає далі.
     * Плеєр один на весь плагін і живе в body, тому не переривається, коли переходиш між сторінками.
     * YouTube живе на окремій сторінці player.html: так відео грає і в застосунках, де Lampa відкрита не з сайту.
     */
    function thumb(id) { return 'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg'; }

    function canAndroid() { return Lampa.Platform.is('android') && Lampa.Android && Lampa.Android.openYoutube; }

    var Deck = (function () {
        var bar, list = [], at = 0, frame = null, win = null, mark = '', ready = false, started = false, on = false, time = 0, dur = 0, dog = 0, hud = 0, full = false, misses = 0;
        var aim = false, asked = 0, wait = 0, runs = 0; // перемотка: чекаємо, коли людина догортає, і лише тоді просимо YouTube
        var set = null; // { mix, loop }

        function now() { return list[at]; }

        function keep() { Lampa.Storage.set(PLUGIN + '_deck', { mix: set.mix, loop: set.loop }); }

        function post(type, data) {
            try { if (win) win.postMessage({ lampaClips: mark, type: type, data: data || {} }, '*'); } catch (e) { }
        }

        function key(name, label, icons, extra, act) {
            return $('<div class="lc-key selector ' + (extra || '') + '" role="button" aria-label="' + label + '" data-key="' + name + '">' + icons + '</div>').on('hover:enter', act);
        }

        function build() {
            set = readJson('_deck', {});
            bar = $('<div class="lc-bar" lang="uk"><div class="lc-seek selector" role="slider" aria-label="Перемотати"><div class="lc-rail"><i></i></div></div>' +
                '<div class="lc-now"><div class="lc-screen selector" role="button" aria-label="На весь екран"><img alt=""><div class="lc-screen__lid"></div></div><div class="lc-now__text"><div class="lc-song__name"></div><div class="lc-song__who"></div></div></div>' +
                '<div class="lc-ctl"></div><div class="lc-end"><div class="lc-end__time"></div></div>' +
                '<div class="lc-hud"><div class="lc-hud__name"></div><div class="lc-hud__who"></div><div class="lc-hud__seek"><div class="lc-rail"><i></i></div></div><div class="lc-hud__time"></div></div><div class="lc-shut" role="button" aria-label="Згорнути">' + icon('shut') + '</div></div>');
            bar.find('.lc-ctl').append(
                key('mix', 'Упереміш', icon('mix'), 'lc-key--extra', function () { set.mix = !set.mix; keep(); Lampa.Noty.show(set.mix ? 'Кліпи йтимуть упереміш' : 'Кліпи йтимуть по черзі'); paint(); }),
                key('prev', 'Попередній', icon('prev'), '', function () { step(-1); }),
                key('play', 'Грати або пауза', icon('play', 'lc-play') + icon('pause', 'lc-pause'), 'lc-key--play', toggle),
                key('next', 'Наступний', icon('next'), '', function () { step(1); }),
                key('loop', 'Повторювати', icon('loop'), 'lc-key--extra', function () { set.loop = !set.loop; keep(); Lampa.Noty.show(set.loop ? 'Цей кліп повторюватиметься' : 'Повтор вимкнено'); paint(); })
            );
            bar.find('.lc-end').append(key('full', 'На весь екран', icon('full'), '', open));
            bar.find('.lc-screen').on('hover:enter', function () { if (!full) open(); });
            bar.find('.lc-screen__lid').on('click', function () { if (full) { toggle(); peek(); } });
            bar.find('.lc-shut').on('click', shut);
            bar.find('.lc-seek,.lc-hud__seek').on('click', function (e) { if (dur) seek(part(e, $(this)) * dur); if (full) peek(); });
            bar.on('mousemove', function () { if (full) peek(); });
            $('body').append(bar);
            window.addEventListener('message', hear);
            window.addEventListener('resize', place);
            /* Кнопки «Пауза» та «Далі» на пульті */
            window.addEventListener('keydown', function (e) {
                if (!$('body').hasClass('lc-open') || $('body').hasClass('player--viewing') || !now()) return;
                if ([179, 10252, 415, 19].indexOf(e.keyCode) > -1) toggle();
                else if (e.keyCode === 176 || e.keyCode === 10233) step(1);
                else if (e.keyCode === 177 || e.keyCode === 10232) step(-1);
            });
            place();
            paint();
        }

        /* На телефоні внизу є панель Lampa: плеєр стає над нею */
        function place() {
            var nav = $('.navigation-bar'), box = nav.length && window.innerWidth <= 620 ? nav[0].getBoundingClientRect() : null;
            bar.css('bottom', box && box.height && box.top > window.innerHeight / 2 ? box.height + 'px' : 0);
        }

        function part(e, el) { var r = el[0].getBoundingClientRect(); return Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)); }

        function line() {
            var p = 'scaleX(' + (dur ? Math.min(1, time / dur) : 0) + ')';
            bar.find('.lc-rail i').css({ '-webkit-transform': p, transform: p });
            bar.find('.lc-end__time,.lc-hud__time').text(dur ? clock(Math.floor(time)) + ' / ' + clock(Math.floor(dur)) : '');
        }

        function paint() {
            var v = now(), s = v ? songOf(v) : { song: '', who: '' };
            bar.toggleClass('lc-bar--on', on).toggleClass('lc-bar--wait', !!dog);
            bar.find('.lc-now .lc-song__name,.lc-hud__name').text(s.song);
            bar.find('.lc-now .lc-song__who,.lc-hud__who').text(s.who);
            var img = bar.find('.lc-screen img'), src = v ? thumb(v.id) : '';
            if (img.attr('src') !== src) { if (src) img.attr('src', src).show(); else img.hide(); }
            bar.find('[data-key=mix]').toggleClass('lc-key--on', !!set.mix);
            bar.find('[data-key=loop]').toggleClass('lc-key--on', !!set.loop);
            light();
            line();
        }

        /* Позначити на сторінці кліп, який зараз у плеєрі */
        function light(root) {
            var id = started && now() ? now().id : '';
            (root || $('.lc-root')).find('[data-video]').each(function () { $(this).toggleClass('lc-on', this.getAttribute('data-video') === id); });
        }

        function drop() {
            clearTimeout(dog);
            dog = 0;
            $(frame).remove();
            frame = win = null;
            ready = on = false;
            settle();
            bar.removeClass('lc-bar--seen');
        }

        function load(from) {
            var v = now();
            if (!v) return paint();
            started = true;
            on = false;
            settle();
            time = from || 0;
            dur = v.sec || 0;
            bar.removeClass('lc-bar--seen');
            if (!$('body').hasClass('lc-playing')) { $('body').addClass('lc-playing'); if (Lampa.Layer && Lampa.Layer.update) Lampa.Layer.update(); }
            place();
            if (ready) post('load', { id: v.id, start: Math.floor(time) }); else create(v);
            watch(20000);
            paint();
        }

        function watch(ms) {
            clearTimeout(dog);
            dog = setTimeout(function () {
                drop();
                paint();
                Lampa.Noty.show('YouTube не відповів. Натисніть «Грати» ще раз або ввімкніть інший кліп');
            }, ms);
        }

        function create(v) {
            $(frame).remove();
            mark = 'lc' + Math.random().toString(36).slice(2);
            frame = document.createElement('iframe');
            frame.setAttribute('allow', 'autoplay; encrypted-media');
            frame.setAttribute('title', 'YouTube');
            frame.src = HOME + 'player.html?mark=' + mark + '&id=' + v.id + '&start=' + Math.floor(time) + '&top=' + (Lampa.Storage.field(PLUGIN + '_quality') === 'high' ? 1920 : 1280);
            bar.find('.lc-screen img').after(frame);
            win = frame.contentWindow;
        }

        function hear(e) {
            if (!e.data || !mark || e.data.lampaClips !== mark || !now()) return;
            var type = e.data.type, d = e.data.data || {};
            if (type === 'ready') {
                ready = true;
                if (dog) watch(45000); // плеєр живий: повільному інтернету даємо більше часу
                if (d.id !== now().id) post('load', { id: now().id, start: Math.floor(time) }); // поки плеєр вантажився, вибрали інше
            }
            if (d.id !== now().id) return; // запізніла подія попереднього кліпу
            if (type === 'time') {
                if (!on) return;
                if (aim) {
                    if (!asked || (Math.abs(d.time - time) > 3 && Date.now() - asked < 8000)) return; // ще стара позиція
                    settle();
                }
                time = d.time;
                if (d.duration) dur = d.duration;
                line();
                if (Lampa.Screensaver && Lampa.Screensaver.resetTimer) Lampa.Screensaver.resetTimer();
            } else if (type === 'state') {
                if (d.state === 1) {
                    on = true;
                    misses = 0;
                    clearTimeout(dog);
                    dog = 0;
                    bar.addClass('lc-bar--seen'); // досі у віконці був кадр кліпу
                    if (!$('body').hasClass('lc-open')) return pause();
                }
                if (d.state === 2) on = false;
                if (d.state === 0) {
                    on = false;
                    if (set.loop) return load(0);
                    if (more(1) > -1) return step(1);
                    time = 0;
                    drop();
                    shut();
                }
                paint();
            } else if (type === 'error') {
                /* Автор закрив відео для сторонніх плеєрів: беремо наступне, але не більше трьох підряд */
                if (d.code !== 'net' && ++misses < 3 && more(1) > -1) return step(1);
                drop();
                shut();
                paint();
                Lampa.Noty.show(d.code === 'net' ? 'Немає зв’язку з YouTube. Перевірте інтернет' : 'Це відео не грає поза YouTube. Увімкніть інше');
            }
        }

        /* Номер сусіднього кліпу, який можна ввімкнути, або -1 */
        function more(dir) {
            var able = list.map(function (v, i) { return i; }).filter(function (i) { return !list[i].yt && i !== at; });
            if (set.mix && dir > 0) return able.length ? able[Math.floor(Math.random() * able.length)] : -1;
            able = able.filter(function (i) { return dir > 0 ? i > at : i < at; });
            return able.length ? able[dir > 0 ? 0 : able.length - 1] : -1;
        }

        function step(dir) {
            if (dir < 0 && time > 5 && frame) return seek(0);
            var n = more(dir);
            if (n < 0) return dir < 0 ? seek(0) : Lampa.Noty.show('Це останній кліп у списку');
            at = n;
            load(0);
        }

        function start(videos, i) {
            var v = videos[i];
            if (canAndroid() && (v.yt || Lampa.Storage.field(PLUGIN + '_player') === 'android')) { pause(); return Lampa.Android.openYoutube(v.id); }
            if (v.yt) return Lampa.Noty.show('Автор дозволив дивитися це відео лише на YouTube');
            misses = 0;
            /* Цей кліп уже грає внизу: розгорнути його, а не починати спочатку */
            if (started && frame && now() && now().id === v.id) { list = videos.slice(); at = i; return open(); }
            list = videos.slice();
            at = i;
            load(0);
            open();
        }

        function toggle() {
            if (!now()) return;
            if (canAndroid() && Lampa.Storage.field(PLUGIN + '_player') === 'android') return Lampa.Android.openYoutube(now().id);
            if (!frame) return load(time);
            if (on) pause(); else post('play');
        }

        function pause() { if (frame) post('pause'); if (on) { on = false; paint(); } }

        function seek(t) {
            time = Math.max(0, Math.min(dur ? dur - 2 : t, t));
            aim = true;
            asked = 0;
            clearTimeout(wait);
            wait = setTimeout(function () { runs = 0; asked = Date.now(); post('seek', { time: time }); }, 500);
            line();
        }

        function settle() {
            clearTimeout(wait);
            aim = false;
            asked = runs = 0;
        }

        /* Крок пульта. У довгому концерті що довше гортаєш, то більший крок */
        function hop(dir) {
            runs++;
            seek(time + dir * (dur < 1200 || runs < 5 ? 10 : runs < 12 ? 30 : 60));
        }

        function peek() {
            bar.addClass('lc-bar--hud');
            clearTimeout(hud);
            hud = setTimeout(function () { bar.removeClass('lc-bar--hud'); }, 3500);
        }

        /* На весь екран: ОК — пауза, вліво та вправо — перемотка, вгору та вниз — інший кліп */
        function open() {
            if (!now()) return;
            if (!frame) load(time);
            full = true;
            bar.addClass('lc-bar--full');
            $('body').addClass('lc-full');
            peek();
            Lampa.Controller.add(PLUGIN + '_full', {
                toggle: function () { Lampa.Controller.clear(); },
                enter: function () { toggle(); peek(); },
                left: function () { hop(-1); peek(); },
                right: function () { hop(1); peek(); },
                up: function () { step(1); peek(); },
                down: function () { step(-1); peek(); },
                back: shut
            });
            Lampa.Controller.toggle(PLUGIN + '_full');
        }

        function shut() {
            if (!full) return;
            full = false;
            bar.removeClass('lc-bar--full lc-bar--hud');
            $('body').removeClass('lc-full');
            Lampa.Controller.toggle('content');
        }

        return {
            build: build, start: start, pause: pause, light: light, open: open,
            el: function () { return bar; },
            hop: hop,
            live: function () { return started; }
        };
    })();

    /* ------------------------------ картки ------------------------------ */

    function picture(src, onError) {
        var img = $('<img loading="lazy" alt="">'), tries = 0;
        img.on('error', function () {
            /* Сервер аватарок відмовляє, коли запитів багато: пробуємо ще раз із паузою */
            if (/ggpht|googleusercontent/.test(src) && tries < 3) return void setTimeout(function () { img.attr('src', src + '?' + tries); }, 900 * Math.pow(2.2, tries++) + Math.random() * 900);
            img.remove();
            if (onError) onError();
        });
        /* Показуємо, коли завантажилося повністю: інакше фото проявляється смугами */
        img.on('load', function () { img.addClass('lc-seen'); });
        return img.attr('src', src);
    }

    function pic(src, letter) {
        var box = $('<div class="lc-pic"></div>');
        function none() { box.append($('<div class="lc-none"></div>').text(letter || '')); }
        if (src) box.append(picture(src, none)); else none();
        return box;
    }

    /* Фото артиста потрібного розміру */
    function photo(a, size) { return ((logos && logos[a.channel]) || '').replace(/=s\d+/, '=s' + size); }

    function artistOf(v) { return byChannel(v.ch) || { id: '', name: '', kind: '', genre: 'estrada', channel: v.ch || '' }; }

    function genreOf(a) { return (GENRES.filter(function (g) { return g[0] === a.genre; })[0] || ['', ''])[1].toLowerCase(); }

    var MONTHS = ['січня', 'лютого', 'березня', 'квітня', 'травня', 'червня', 'липня', 'серпня', 'вересня', 'жовтня', 'листопада', 'грудня'];

    /* 22 грудня; рік лише тоді, коли він не цей */
    function dayText(ts) {
        var p = (ts || '').slice(0, 10).split('-');
        return p.length < 3 ? '' : +p[2] + ' ' + MONTHS[p[1] - 1] + (+p[0] === new Date().getFullYear() ? '' : ' ' + p[0]);
    }

    /* «Гурт - Пісня (Official Video)» → пісня окремо, гурт окремо */
    function songOf(v) {
        var a = artistOf(v), t = cleanTitle(v.title), parts = t.split(/\s+[-–—]+\s+/), who = a.name, song = t;
        if (parts.length > 1) {
            who = parts[0]; song = parts.slice(1).join(' ');
            if (a.name && who.toLowerCase().indexOf(a.name.toLowerCase()) < 0 && song.toLowerCase().indexOf(a.name.toLowerCase()) > -1) { song = parts[0]; who = parts.slice(1).join(' '); }
        }
        song = song.replace(/\s*[(\[].*$/, '').replace(/[«»"“”„]/g, '').trim() || song;
        if (v.kind === 'concert') song = song.charAt(0).toUpperCase() + song.slice(1);
        return { song: song, who: who || a.name || 'YouTube' };
    }

    function button(title, onEnter, ico) {
        return $('<div class="lc-btn selector" role="button">' + (ico ? icon(ico) : '') + '<span></span></div>').on('hover:enter', onEnter).find('span').text(title).end();
    }

    function openArtist(a) {
        Lampa.Activity.push({ url: '', title: a.name, component: PLUGIN + '_artist', channel: a.channel, name: a.name, page: 1 });
    }

    function faceCard(a) {
        var el = $('<div class="lc-face selector"><div class="lc-face__card"><div class="lc-face__foot"><div class="lc-face__name"></div></div></div></div>');
        el.find('.lc-face__card').css('background', COLORS[a.genre]).prepend(pic(photo(a, 360), a.name.charAt(0)));
        el.find('.lc-face__name').text(a.name);
        if (fresh[a.channel]) el.find('.lc-pic').append($('<div class="lc-face__new"></div>').text(plural(fresh[a.channel], 'новинка', 'новинки', 'новинок')));
        return el.on('hover:enter', function () { openArtist(a); });
    }

    function clipCard(videos, i, big) {
        var v = videos[i], a = artistOf(v), s = songOf(v), whole = v.kind === 'concert' || v.kind === 'other';
        var el = $('<div class="lc-clip selector"><div class="lc-clip__name"></div><div class="lc-clip__who"></div></div>').toggleClass('lc-clip--big', !!big).prepend(pic(thumb(v.id)));
        if (whole) el.find('.lc-pic').append($('<div class="lc-clip__time"></div>').text(clock(v.sec)));
        el.find('.lc-clip__name').text(v.kind === 'other' ? cleanTitle(v.title) : s.song);
        el.find('.lc-clip__who').text(v.yt && !canAndroid() ? 'Лише на YouTube' : whole ? a.name : s.who);
        return el.attr('data-video', v.id).data('video', v)
            .on('hover:enter', function () { Deck.start(videos, i); })
            .on('hover:long', function () { if (byChannel(v.ch)) openArtist(byChannel(v.ch)); });
    }

    /* Картка-дія в ряду: увімкнути все підряд або перейти до розділу */
    function moreCard(text, onEnter, ico, big) {
        var el = $('<div class="lc-clip selector" role="button"><div class="lc-pic"><div class="lc-more">' + (ico ? icon(ico) : '') + '<span></span></div></div></div>').toggleClass('lc-clip--big', !!big);
        el.find('span').text(text);
        return el.on('hover:enter', onEnter);
    }

    function concerts() {
        return CONCERTS.map(function (c) { return { id: c[1], title: c[2], sec: c[3] * 60, ch: byId(c[0]).channel, kind: 'concert', ts: '' }; });
    }

    /* ------------------------- базова сторінка ------------------------- */

    function markOpen() {
        setTimeout(function () {
            var a = Lampa.Activity.active(), open = !!a && (a.component + '').indexOf(PLUGIN) === 0;
            $('body').toggleClass('lc-open', open).toggleClass('lc-tv', open && window.innerWidth > 620);
            if (!open) Deck.pause(); // поза плагіном керувати плеєром нічим
        }, 0);
    }

    var TABS = [['home', 'Головна'], ['b', 'Гурти'], ['f', 'Співачки'], ['m', 'Виконавці'], ['concerts', 'Концерти'], ['mine', 'Мої артисти']];

    function openSettings() {
        if (Lampa.Settings && Lampa.Settings.create) { Lampa.Controller.toggle('settings'); Lampa.Settings.create(PLUGIN); }
    }

    /* Три зони керування зверху вниз: розділи, вміст, плеєр. Кожна тримає свій фокус */
    function basePage(self, tab) {
        var scroll = new Lampa.Scroll({ over: true, step: 300, end_ratio: 2 });
        var wide = window.innerWidth > 620;
        var ghost = $('<div class="lc-ghost"></div>');
        var html = $('<div class="lc-root" lang="uk"></div>').toggleClass('lc-wide', wide).append(ghost), page = $('<div class="lc-page"></div>'), rows = [];
        var BLOCKS = '.lc-panel,.lc-line,.lc-tools,.lc-grid', ORDER = ['tabs', 'body', 'bar'], early = false;
        self.last = null;
        self.zone = 'body';
        self.scroll = scroll;
        self.page = page;
        self.net = new Lampa.Reguest();
        self.wide = wide;

        self.tabs = $('<div class="lc-tabs"><div class="lc-menu" role="button" aria-label="Меню Lampa">' + icon('menu') + '</div><div class="lc-nav"></div></div>');
        self.tabs.find('.lc-menu').on('click', function () { Lampa.Controller.toggle('menu'); });
        self.go = self.go || function (id) { Lampa.Activity.push({ url: '', title: TITLE, component: PLUGIN + '_main', tab: id, page: 1 }); };

        function addTab(id, inner, onEnter, box) {
            var el = $('<div class="lc-tab selector" role="button" data-tab="' + id + '">' + inner + '</div>').toggleClass('lc-tab--on', id === tab);
            el.on('hover:focus', function () {
                self.zone = 'tabs';
                var row = self.tabs.find('.lc-nav')[0];
                if (row.contains(el[0])) row.scrollLeft = el[0].offsetLeft - row.offsetLeft - (row.clientWidth - el[0].offsetWidth) / 2;
            }).on('hover:enter', onEnter);
            box.append(el);
            return el;
        }
        TABS.forEach(function (t) { addTab(t[0], t[1] + (t[0] === 'mine' ? '<span class="lc-count lc-total" style="display:none"></span>' : ''), function () { self.go(t[0]); }, self.tabs.find('.lc-nav')); });
        addTab('search', icon('search'), askSearch, self.tabs).addClass('lc-tab--icon').attr('aria-label', 'Знайти артиста');
        addTab('settings', icon('gear'), openSettings, self.tabs).addClass('lc-tab--icon').attr('aria-label', 'Налаштування');

        self.mount = function () {
            self.activity.loader(true);
            html.append(self.tabs, scroll.render());
            scroll.minus(ghost);
            scroll.append(page);
            return html;
        };

        self.ready = function () {
            if (self.dead) return;
            if (early) self.zone = 'body'; // поки вантажилося, фокус чекав на розділах
            early = false;
            countNew();
            Deck.light(html);
            self.activity.loader(false);
            self.activity.toggle();
        };

        /* Перший ряд показуємо разом із тим, що над ним: кадром кліпу або панеллю артиста */
        function reveal(block, target) {
            var top = page.find('.lc-show,.lc-panel').filter(':visible').first(), first = top.length && (block.is(top) || block.is(top.nextAll('.lc-line').first()));
            html.toggleClass('lc-deep', !first);
            if (first) scroll.update(top); else scroll.update(target, true);
        }

        function focused(el, block, target) {
            self.last = el[0];
            self.zone = 'body';
            if (!wide) return; // на телефоні гортають пальцем
            reveal(block, target);
            if (self.show && el.data('video')) self.show(el.data('video'));
        }

        self.bind = function (el, target) {
            return el.on('hover:focus', function () { focused(el, target || el, target || el); });
        };

        self.line = function (parent, title) {
            var line = $('<div class="lc-line"></div>').append($('<div class="lc-title"></div>').text(title));
            var rs = new Lampa.Scroll({ horizontal: true, step: 300 });
            rows.push(rs);
            line.append(rs.render());
            parent.append(line);
            return {
                el: line,
                add: function (card) {
                    rs.append(card.on('hover:focus', function () {
                        rs.update(card, true);
                        focused(card, line, line);
                    }));
                }
            };
        };

        self.title = function (parent, text) { parent.append($('<div class="lc-title"></div>').text(text)); };
        self.note = function (parent, text) { parent.append($('<div class="lc-note"></div>').text(text)); };

        /* Кадр кліпу, на якому стоїть пульт. Поки пульт біжить по ряду, нічого не вантажимо: лише там, де він зупинився */
        self.stage = function (parent) {
            var timer = 0, shown = null, view = $('<div class="lc-view"></div>');
            var text = $('<div class="lc-show"><div class="lc-show__name"></div><div class="lc-show__who"></div><div class="lc-show__about"></div></div>');
            text.append(button('Дивитися', function () { if (self.onStage) self.onStage(); }, 'play').removeClass('selector').addClass('lc-btn--main').on('click', function () { if (self.onStage) self.onStage(); }));
            if (wide) html.prepend(view); else parent.append(view);
            parent.append(text);

            function draw(v) {
                if (self.dead || shown === v.id) return;
                shown = v.id;
                var s = songOf(v), n = s.song.length;
                text.toggleClass('lc-show--mid', n > 20 && n <= 34).toggleClass('lc-show--long', n > 34);
                text.find('.lc-show__name').text(s.song);
                text.find('.lc-show__who').text(s.who);
                text.find('.lc-show__about').text([v.kind === 'live' ? 'Живий виступ' : v.kind === 'concert' ? 'Концерт' : 'Кліп', dayText(v.ts), clock(v.sec)].filter(Boolean).join(', '));
                /* Спершу малий кадр: він уже завантажений для картки. Великий ляже поверх */
                still(v.id, thumb(v.id), function () { still(v.id, 'https://i.ytimg.com/vi/' + v.id + '/maxresdefault.jpg'); });
            }

            function still(id, src, then) {
                loadStill(src, function (url) {
                    if (self.dead || shown !== id) return;
                    var el = $('<div class="lc-view__pic"></div>');
                    view.append(el.css('background-image', 'url("' + url + '")'));
                    el[0].offsetWidth; // інакше поява не анімується
                    el.addClass('lc-view__pic--on');
                    setTimeout(function () { el.css('transition', 'none').prevAll().remove(); }, 400);
                    if (then) then();
                });
            }

            self.show = function (v, now) {
                clearTimeout(timer);
                if (now) draw(v); else timer = setTimeout(function () { if (!html.hasClass('lc-deep')) draw(v); }, 120);
            };
        };

        self.staged = function (yes) { html.toggleClass('lc-stage', yes).removeClass('lc-deep'); };

        /* Немає великого кадру: YouTube віддає сіру заглушку завширшки 120 */
        function loadStill(src, done) {
            var img = new Image();
            img.onload = function () { if (img.naturalWidth > 130) done(src); };
            img.src = src;
        }

        function boxOf(zone) { return zone === 'tabs' ? self.tabs : zone === 'bar' ? Deck.el() : page; }

        function alive(zone) { return zone === 'tabs' || (zone === 'bar' ? Deck.live() : page.find('.selector').length); }

        self.focusZone = function (zone) {
            if (!alive(zone)) { early = zone === 'body'; zone = 'tabs'; }
            self.zone = zone;
            var box = boxOf(zone), target = zone === 'tabs' ? self.tabs.find('.lc-tab--on')[0] || self.tabs.find('.lc-tab')[0] : zone === 'bar' ? box.find('.lc-key--play')[0] : self.last;
            Lampa.Controller.collectionSet(box, false, zone === 'bar');
            Lampa.Controller.collectionFocus(target || false, box, zone === 'bar');
        };

        self.nextZone = function (dir) {
            for (var i = ORDER.indexOf(self.zone) + dir; ORDER[i]; i += dir) if (alive(ORDER[i])) return self.focusZone(ORDER[i]);
        };

        /* Коли прямо над чи під елементом порожньо: перейти до сусіднього ряду */
        self.jump = function (dir) {
            var blocks = page.find(BLOCKS).filter(function () { return $(this).is(':visible') && $(this).find('.selector').length; });
            var i = blocks.index($(self.last).closest(BLOCKS)), next = i < 0 || i + dir < 0 ? null : blocks[i + dir];
            if (!next) return false;
            Lampa.Controller.collectionFocus($(next).find('.selector')[0], page);
            return true;
        };

        /* Після зміни вмісту: оновити список елементів, не гублячи фокус */
        self.refresh = function () {
            if (self.dead) return;
            Deck.light(html);
            var a = Lampa.Activity.active();
            if (a && a.activity === self.activity && Lampa.Controller.enabled().name === 'content' && self.zone === 'body') self.focusZone('body');
        };

        function onSeek() { return self.zone === 'bar' && Deck.el().find('.lc-seek').hasClass('focus'); }

        self.start = function () {
            Lampa.Controller.add('content', {
                toggle: function () { self.focusZone(self.zone); },
                left: function () {
                    if (onSeek()) return Deck.hop(-1);
                    if (Navigator.canmove('left')) Navigator.move('left');
                    else if (self.zone !== 'bar') Lampa.Controller.toggle('menu');
                },
                right: function () {
                    if (onSeek()) return Deck.hop(1);
                    if (Navigator.canmove('right')) Navigator.move('right');
                },
                up: function () {
                    if (self.zone === 'bar' && !onSeek()) return Lampa.Controller.collectionFocus(Deck.el().find('.lc-seek')[0], Deck.el());
                    if (self.zone === 'body' && Navigator.canmove('up')) return Navigator.move('up');
                    if (self.zone === 'body' && self.jump(-1)) return;
                    self.nextZone(-1);
                },
                down: function () {
                    if (onSeek()) return Lampa.Controller.collectionFocus(Deck.el().find('.lc-key--play')[0], Deck.el());
                    if (self.zone === 'body' && Navigator.canmove('down')) return Navigator.move('down');
                    if (self.zone === 'body' && self.jump(1)) return;
                    self.nextZone(1);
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

    var NEWEST = 12; // скільки кліпів у першому ряду; решта йде в ряди жанрів

    function MainPage(object) {
        var self = this, panes = {}, feed = null;
        this.go = function (id) { self.open(id); self.zone = 'tabs'; self.focusZone('tabs'); };
        basePage(self, object.tab || 'home');

        this.create = function () {
            var html = self.mount(), id = BUILD[object.tab] ? object.tab : 'home';
            loadLogos(ARTISTS.map(function (a) { return a.channel; }).concat(subs().map(function (s) { return s.channel; })), function () {
                if (self.dead) return;
                function show() { self.open(id); self.ready(); }
                if (id === 'home') withFeed(show); else show();
            });
            return html;
        };

        /* Повернулися зі сторінки артиста: підписки могли змінитися */
        this.onShow = function () {
            var old = panes.mine;
            if (!old || old.sign === JSON.stringify(subs())) return;
            old.el.remove();
            delete panes.mine;
            if (self.tab === 'mine') { self.tab = ''; self.open('mine'); self.refresh(); }
        };

        this.open = function (id) {
            var old = panes[self.tab];
            if (old) { old.last = self.last; old.el.detach(); }
            self.tab = object.tab = id; // повернення назад відкриє той самий розділ
            self.tabs.find('.lc-tab').each(function () { $(this).toggleClass('lc-tab--on', this.getAttribute('data-tab') === id); });
            var isNew = !panes[id];
            if (isNew) panes[id] = { el: $('<div></div>'), last: null, sign: JSON.stringify(subs()) };
            self.last = panes[id].last;
            self.page.append(panes[id].el);
            self.staged(id === 'home');
            if (isNew) BUILD[id](panes[id].el);
            self.scroll.reset();
            Deck.light(self.page);
        };

        function withFeed(done) {
            if (feed) return done(feed);
            loadFeed(homeChannels(), CACHE_FEED, function (v) { feed = v; if (!self.dead) done(v); });
        }

        function kind(k) {
            return function (pane) {
                var grid = $('<div class="lc-grid"></div>'), rank = function (a) { var n = TOP.indexOf(a.id); return n < 0 ? 999 : n; };
                ARTISTS.filter(function (a) { return a.kind === k; }).map(function (a, i) { return { a: a, n: rank(a) * 1000 + i }; }).sort(function (x, y) { return x.n - y.n; })
                    .forEach(function (x) { grid.append(self.bind(faceCard(x.a))); });
                pane.append(grid);
            };
        }

        var BUILD = {
            home: function (pane) {
                withFeed(function (videos) {
                    var all = ofKind(videos, ['clip', 'live']), first = all.slice(0, NEWEST), rest = all.slice(NEWEST);
                    if (first.length) {
                        self.stage(pane);
                        self.show(first[0], true);
                        self.onStage = function () { Deck.start(first, 0); };
                        var news = self.line(pane, 'Нові кліпи');
                        first.forEach(function (v, i) { news.add(clipCard(first, i)); });
                    } else self.staged(false);

                    var popular = self.line(pane, 'Популярні артисти');
                    TOP.map(byId).filter(Boolean).slice(0, 20).forEach(function (a) { popular.add(faceCard(a)); });

                    var shows = self.line(pane, 'Концерти повністю'), list = concerts();
                    list.slice(0, 10).forEach(function (v, i) { shows.add(clipCard(list, i, true)); });
                    shows.add(moreCard('Усі концерти', function () { self.go('concerts'); }, '', true));

                    GENRES.map(function (g) { return [g[1], function (v) { return v.kind === 'clip' && artistOf(v).genre === g[0]; }]; }).concat([['Живі виступи', function (v) { return v.kind === 'live'; }]]).forEach(function (p) {
                        var mine = rest.filter(p[1]), whole = all.filter(p[1]);
                        if (mine.length < 3) return;
                        var line = self.line(pane, p[0]);
                        line.add(moreCard('Увімкнути всі ' + whole.length, function () { Deck.start(whole, 0); }, 'play'));
                        mine.forEach(function (v, i) { line.add(clipCard(mine, i)); });
                    });
                    self.refresh();
                });
            },

            b: kind('b'),
            f: kind('f'),
            m: kind('m'),

            concerts: function (pane) {
                var grid = $('<div class="lc-grid"></div>');
                pane.append(grid);
                function draw(list) {
                    grid.empty();
                    list.forEach(function (v, i) { grid.append(self.bind(clipCard(list, i))); });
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
                    self.note(pane, 'Підпишіться на артиста, і його нові кліпи збиратимуться тут. Кнопка «Підписатися» є на сторінці кожного артиста.');
                    var tools = $('<div class="lc-tools"></div>');
                    pane.append(tools.append(self.bind(button('Обрати гурт', function () { self.go('b'); }).addClass('lc-btn--main'), tools), self.bind(button('Знайти артиста', askSearch, 'search'), tools)));
                    return;
                }
                var news = self.line(pane, 'Нове від ваших артистів');
                news.el.hide();
                self.title(pane, 'Ви підписані');
                var grid = $('<div class="lc-grid"></div>');
                list.forEach(function (s) { grid.append(self.bind(faceCard(subArtist(s)))); });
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
        basePage(self, artist.kind);

        this.create = function () {
            var html = self.mount(), popular = null, latest = null, left = 3, error = 0;
            function end() { if (!--left && !self.dead) self.fill(popular || [], latest || [], error); }
            loadLogos([artist.channel], end);
            loadVideos(self.net, 'UULP', artist.channel, function (v) { popular = v; end(); }, end);
            loadVideos(new Lampa.Reguest(), 'UULF', artist.channel, function (v) { latest = v; end(); }, function (code) { error = code || 1; end(); });
            return html;
        };

        this.fill = function (popular, latest, error) {
            var hits = ofKind(popular, ['clip']), able = hits.filter(function (v) { return !v.yt; }), news = ofKind(latest, ['clip']);
            var panel = $('<div class="lc-panel"><div class="lc-panel__body"><div class="lc-panel__name"></div><div class="lc-panel__about"></div><div class="lc-btns"></div></div></div>').css('background', COLORS[artist.genre]).prepend(pic(photo(artist, 360), artist.name.charAt(0)));
            if (photo(artist, 800)) panel.find('.lc-pic').append(picture(photo(artist, 800))); // мале фото вже є, велике ляже поверх
            panel.find('.lc-panel__name').text(artist.name).css('font-size', Math.max(3, Math.min(self.wide ? 6.8 : 4.4, (self.wide ? 78 : 42) / artist.name.length)).toFixed(2) + 'em');
            panel.find('.lc-panel__about').text([artist.kind ? KINDS[artist.kind] + ', ' + genreOf(artist) : 'Канал на YouTube', news.length && news[0].ts ? 'останній кліп ' + dayText(news[0].ts) : ''].filter(Boolean).join(', '));
            function add(el) { panel.find('.lc-btns').append(self.bind(el, panel)); }
            if (able.length) add(button('Увімкнути все підряд', function () { Deck.start(able, 0); }, 'play').addClass('lc-btn--main'));
            var sub = button(subOf(artist.channel) ? 'Відписатися' : 'Підписатися', function () { sub.find('span').text(toggleSub(artist) ? 'Відписатися' : 'Підписатися'); }, 'heart');
            add(sub);
            if (latest.length) add(button('Усі відео', function () {
                Lampa.Activity.push({ url: '', title: artist.name + ': усі відео', component: PLUGIN + '_videos', channel: artist.channel, name: artist.name, page: 1 });
            }));
            self.page.append(panel);

            var all = latest.concat(popular.filter(function (v) { return !latest.some(function (x) { return x.id === v.id; }); }));
            [
                ['Популярні кліпи', hits],
                ['Нові кліпи', news],
                ['Концерти', ofKind(all, ['concert'])],
                ['Живі виступи', ofKind(all, ['live'])],
                ['Інтерв’ю, зйомки та інше', ofKind(latest, ['other'])]
            ].forEach(function (r) {
                if (!r[1].length) return;
                var line = self.line(self.page, r[0]), list = r[1].slice(0, 30);
                list.forEach(function (v, i) { line.add(clipCard(list, i)); });
            });
            if (!all.length) self.note(self.page, errorText(error || 404));
            markSeen(artist.channel);
            self.ready();
        };
    }

    /* ======================= УСІ ВІДЕО КАНАЛУ ======================= */

    function VideosPage(object) {
        var self = this, grid = $('<div class="lc-grid"></div>'), all = [], token = '', loading = false, finished = false;
        basePage(self, 'artists');

        this.create = function () {
            var html = self.mount();
            self.title(self.page, object.name + ': усі відео');
            self.page.append(grid);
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
        basePage(self, 'search');

        this.create = function () {
            var html = self.mount(), q = simple(object.query);
            var found = ARTISTS.filter(function (a) { return q && matches(a, q); });
            loadLogos(ARTISTS.map(function (a) { return a.channel; }), function () {
                if (self.dead) return;
                if (found.length) {
                    self.title(self.page, 'Знайшли в каталозі');
                    var grid = $('<div class="lc-grid"></div>');
                    found.forEach(function (a) { grid.append(self.bind(faceCard(a))); });
                    self.page.append(grid);
                    var tools = $('<div class="lc-tools"></div>');
                    self.page.append(tools.append(self.bind(button('Шукати ще на YouTube', function () { tools.remove(); self.last = null; self.youtube(self.refresh); }, 'search'), tools)));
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
                        self.title(self.page, 'Канали на YouTube');
                        var grid = $('<div class="lc-grid"></div>');
                        list.forEach(function (c) { grid.append(self.bind(faceCard(byChannel(c.channel) || { id: '', name: c.name, kind: '', genre: 'estrada', channel: c.channel }))); });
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
            param: { name: PLUGIN + '_quality', type: 'select', values: { smooth: 'Плавно, до 720p', high: 'Чітко, до 1080p' }, 'default': 'smooth' },
            field: { name: 'Якість відео', description: 'Якщо відео гальмує, залиште «Плавно». Зміниться з наступного запуску плеєра' }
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
        $('head').append('<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Geologica:wght@400;500;600;700&display=swap">');
        $('head').append('<style id="' + PLUGIN + '-css">' + CSS + '</style>');
        Lampa.Component.add(PLUGIN + '_main', MainPage);
        Lampa.Component.add(PLUGIN + '_artist', ArtistPage);
        Lampa.Component.add(PLUGIN + '_videos', VideosPage);
        Lampa.Component.add(PLUGIN + '_search', SearchPage);
        Deck.build();
        addSettings();
        addMenu();
        setTimeout(checkNew, 8000);
        setInterval(function () { if (!document.hidden && !$('body').hasClass('player--viewing')) checkNew(); }, CACHE_FRESH);
    }

    if (window.appready) start();
    else Lampa.Listener.follow('app', function (e) { if (e.type === 'ready') start(); });
})();
