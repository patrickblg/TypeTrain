--Strg + Alt + l reformate
--TODO: add Keytable etc.
DROP TABLE IF EXISTS key_mappings;
DROP TABLE IF EXISTS attempts;
DROP TABLE IF EXISTS level_types;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS levels;
DROP TABLE IF EXISTS key_errors;

CREATE TABLE IF NOT EXISTS levels
(
    levelID     INTEGER PRIMARY KEY,
    title       TEXT NOT NULL,
    levelString TEXT NOT NULL DEFAULT '',
    isDynamic   INTEGER NOT NULL DEFAULT 0,
    mode        TEXT NOT NULL DEFAULT 'snake',

    CHECK (isDynamic IN (0,1)),
    CHECK (mode IN ('snake', 'text'))
);

CREATE TABLE IF NOT EXISTS level_types
(
    levelID INTEGER NOT NULL,
    type    TEXT    NOT NULL,

    PRIMARY KEY (levelID, type),

    FOREIGN KEY (levelID)
        REFERENCES levels (levelID)
        ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS users
(
    userID      INTEGER PRIMARY KEY AUTOINCREMENT,
    name        TEXT    NOT NULL UNIQUE,

    textSize    INTEGER NOT NULL DEFAULT 100,
    isOnAudio   INTEGER NOT NULL DEFAULT 1,
    isTimer   INTEGER NOT NULL DEFAULT 0,

    usedFingers TEXT NOT NULL DEFAULT '[
        "LThumb",
        "LIndex",
        "LMiddle",
        "LRing",
        "LLittle",
        "RThumb",
        "RIndex",
        "RMiddle",
        "RRing",
        "RLittle"
    ]',

    CHECK (isOnAudio IN (0, 1))
);

CREATE TABLE IF NOT EXISTS attempts
(
    attemptID      INTEGER PRIMARY KEY AUTOINCREMENT,

    levelID        INTEGER NOT NULL,
    userID         INTEGER NOT NULL,

    levelString    TEXT NOT NULL DEFAULT '',

    isCompleted    INTEGER NOT NULL DEFAULT 0,
    stars          INTEGER NOT NULL DEFAULT 0,

    time           INTEGER NOT NULL DEFAULT 0,
    nMistakes      INTEGER NOT NULL DEFAULT 0,
    percentCorrect REAL NOT NULL DEFAULT 0,

    startTimeDateStamp  INTEGER NOT NULL,

    FOREIGN KEY (levelID)
        REFERENCES levels (levelID),

    FOREIGN KEY (userID)
        REFERENCES users (userID),

    CHECK (isCompleted IN (0, 1)),
    CHECK (stars BETWEEN 0 AND 3)
);

CREATE TABLE IF NOT EXISTS key_errors
(
    userID     INTEGER NOT NULL,
    errorKey   TEXT    NOT NULL,
    errorCount INTEGER NOT NULL DEFAULT 0,

    PRIMARY KEY (userID, errorKey),
    --this makes the combination of userId and errorKey unique.

    FOREIGN KEY (userID)
        REFERENCES users (userID)
        ON DELETE CASCADE,

    CHECK (errorCount >= 0)
);

CREATE TABLE IF NOT EXISTS key_mappings
(
    userID   INTEGER NOT NULL,
    keyID    TEXT    NOT NULL,
    fingerID TEXT    NOT NULL,
    source   TEXT    NOT NULL DEFAULT 'suggested',

    PRIMARY KEY (userID, keyID),

    FOREIGN KEY (userID)
        REFERENCES users (userID)
        ON DELETE CASCADE,

    CHECK (source IN ('suggested', 'manual'))
);


INSERT INTO levels (levelID, title, levelString, isDynamic, mode)
VALUES
 (1,  'Deine Grundstellung',        '', 1, 'snake'),
 (2,  'Grundstellung + Leertaste',  '', 1, 'snake'),
 (3,  'Nachbartasten',              '', 1, 'snake'),
 (4,  'Alle Buchstaben je Finger',  '', 1, 'snake'),

 (5,  'Die Grundreihe',
  'das glas ja dass half falls als sag lag sah all äh ja ah das als lass half sag dass falls häh ja lag sah all das öd als ja lass half falls sag dass äh ja lag sah', 0, 'snake' ),
 (6,  'Grund- und Oberreihe',
  'wer ist es wer war es sie sah es er trug es sie hatte es ihr wolltet es sie rief oft quer auf die zwei wo ist er wer hört es sie hat es toll gehört so weit wie es tief war', 0, 'snake'),
 (7,  'Die untere Reihe', 
  'dann kam man nach lang ab dass kann mal halb lahm dank mag mach nahm bald nah manch ach da dann nach kann bald halb mal man kam dank ab nah lang mach nahm dass lahm', 0, 'snake'),
 (8,  'Alle Buchstaben', 
  'extra typisch quer bequem vielleicht jetzt schnell gründlich fröhlich wählen ändern übrig größer heiß süß maximal komplex dynamisch vorsichtig zynisch exakt quasi plötzlich zwar bevor kaum wozu', 0, 'snake'),
 (9,  'Lange Wörter', 
  'unglaublich vielleicht wahrscheinlich gleichzeitig selbstverständlich unterschiedlich außergewöhnlich zwischendurch möglicherweise nachträglich vorübergehend gewissenhaft unvergesslich rücksichtsvoll zuverlässig pünktlich überraschend regelmäßig ausführlich zufriedenstellend', 0, 'snake'),
 (10, 'Großbuchstaben', 
  'Anna Paul Linz Wels Berta Max Salzburg Graz Wien Tirol Hallstatt Steyr Enns Bregenz Innsbruck Zeno Quirin Fritz Vera', 0, 'snake'),
 (11, 'Hauptwörter', 
  'Haus Garten Fenster Tisch Stuhl Straße Brücke Fluss Wiese Schule Lehrerin Bäcker Kuchen Apfel Löffel Gabel Messer Teller Zimmer Küche Treppe Spiegel Lampe Computer Tastatur Maus Bildschirm Buch Heft Stift', 0, 'snake'),
 (12, 'Satzzeichen', 
  'Es ist spät, aber ich bin noch wach. Kommst du mit? Ja, gleich: erst essen, dann gehen; später schlafen. Gut, dann los!', 0, 'snake'),
 (13,  'Wörtliche Rede', 
  'Sie fragte: "Kommst du morgen mit?" Er antwortete: "Ja, gern!" "Wann treffen wir uns?", wollte sie wissen. "Um acht Uhr am Bahnhof", sagte er, "und vergiss deine Jacke nicht!" Sie lachte: "Keine Sorge, ich denke daran."', 0, 'snake'),
 (14, 'Umlaute und ß', 
  'Die Straße führt über die Brücke zu einem Bäcker, der süße Brötchen und große Äpfel verkauft. Öfter gönnt er sich eine Pause.', 0, 'snake'),
 (15, 'Umlaute und ß: Fortgeschritten', 
  'Der Bürgermeister grüßt die Gäste. Schöne Grüße aus Österreich! Die Fußgänger müssen auf der Straße vorsichtig sein, weil die Äste der Bäume über den Weg hängen. Für größere Pläne braucht man Mut, Fleiß und Geduld. Außerdem sind süße Äpfel gesünder als Süßigkeiten.', 0, 'snake'),
 (16, 'Zahlen', 
  'Am 24. Dezember 2026 um 18:30 Uhr gibt es 12 Kekse, 5 Äpfel und 30 Nüsse. Das Ganze kostet 16,80 Euro für 4 Personen.', 0, 'snake'),
 (17, 'Zahlen: Einkauf', 
  'Einkaufsliste: 3 kg Kartoffeln, 500 g Butter, 9 Eier, 2 l Milch, 6 Flaschen Wasser, 1 Packung Mehl und 250 g Käse. Gesamtpreis: 27,45 Euro. Bezahlt mit 30 Euro, Rückgeld: 2,55 Euro.', 0, 'snake'),
 (18, 'Sonderzeichen', 
  'Rechnung: (12 + 8) * 3 = 60; 100 / 4 = 25 & ''Hallo'' "Welt" #1 - Ergebnis: (7 * 8) + 4 = 60 / 1', 0, 'snake'),
 (19, 'Prozente und Paragraphen', 
  'Laut § 12 Abs. 3 gilt ein Rabatt* von 20 % auf alle Artikel, die mehr als 50 Euro kosten. Bei Zahlung bis zum 15.01. gibt es zusätzlich 3 % Skonto (= 1,50 Euro). Die Aktion gilt für Neukunden & Stammkunden bis zum 31.03. Beeilen Sie sich! Fragen? Rufen Sie uns an: 0800 123 456. *Nur solange der Vorrat reicht.', 0, 'snake'),
 (20, 'Pangramme', 'Zwölf Boxkämpfer jagen Viktor quer über den großen Sylter Deich. Falsches Üben von Xylophonmusik quält jeden größeren Zwerg.', 0, 'snake'),
 (21, 'Guten Morgen', 
  'Guten Morgen! Ich hoffe, du hast gut geschlafen. Heute möchte ich mit dir einkaufen gehen, denn der Kühlschrank ist fast leer.', 0, 'snake'),
 (22, 'Der kleine Fuchs', 
  'Es war einmal ein kleiner Fuchs, der im dunklen Wald lebte. Jeden Abend schlich er zum Dorf, um nach Essen zu suchen.', 0, 'snake'),
 (23, 'Herbst', 
  'Im Herbst färben sich die Blätter gelb und rot. Der Wind weht kalt über die Felder, und die Vögel ziehen nach Süden.', 0, 'snake'),
 (24, 'Technik', 
  'Ein Computer verarbeitet Daten in Sekundenbruchteilen. Wer schnell tippen kann, spart jeden Tag viel Zeit bei der Arbeit.', 0, 'snake'),
 (25, 'Übung macht den Meister', 
  'Übung macht den Meister: Wer täglich zehn Minuten übt, wird nach wenigen Wochen deutlich schneller und macht weniger Fehler.', 0, 'snake'),
 (26, 'Fahrplan', 
  'Der Regionalzug nach Wien fährt um 06:42 Uhr in Graz ab, hält in Bruck an der Mur, Mürzzuschlag und Wiener Neustadt und erreicht Wien Hauptbahnhof um 09:58 Uhr. Der Schnellzug um 07:10 Uhr ist schneller: Er braucht nur 2 Stunden und 40 Minuten und kostet 29,90 Euro. Reservierungen sind für beide Züge möglich, aber nicht verpflichtend.', 0, 'snake'),
 (27, 'Zusammengesetzte Wörter',
  'Geschwindigkeitsbegrenzung Straßenbahnhaltestelle Rechtschreibprüfung Zahnarzttermin Kaffeemaschinenbedienungsanleitung Sonnenuntergang Donaudampfschifffahrtsgesellschaft Kinderwagen Wochenendausflug Weihnachtsgeschenk Bundesverfassungsgericht Haushaltsplanung Staubsaugerbeutel Fahrradwerkstatt Geburtstagskuchen', 0, 'snake'),
 (28, 'Sprichwörter',
  'Aller Anfang ist schwer. Ohne Fleiß kein Preis. Wer rastet, der rostet. Morgenstund hat Gold im Mund. Eile mit Weile. In der Kürze liegt die Würze. Der Apfel fällt nicht weit vom Stamm. Kleinvieh macht auch Mist. Was Hänschen nicht lernt, lernt Hans nimmermehr. Ein gutes Gewissen ist ein sanftes Ruhekissen.', 0, 'snake'),
 (29, 'Rezept: Palatschinken',
  'Für Palatschinken verrührt man 250 g Mehl, 1/2 l Milch, 3 Eier und 1 Prise Salz zu einem glatten Teig. Der Teig muss 20 Minuten ruhen. Danach erhitzt man etwas Butter in einer Pfanne, gibt eine kleine Kelle Teig hinein und bäckt ihn von beiden Seiten goldbraun. Mit Marillenmarmelade bestreichen, einrollen und mit Staubzucker bestreuen.', 0, 'snake'),
 (30, 'Wetterbericht',
  'Wetterbericht für Dienstag, den 5. Januar: Im Norden und Osten ist es meist bewölkt, im Süden scheint zeitweise die Sonne. Die Temperaturen liegen zwischen -3 und 4 Grad, in den Alpen sinken sie nachts auf bis zu -15 Grad. Der Wind weht schwach bis mäßig aus Nordwest, in Gipfellagen sind Sturmböen mit 80 km/h möglich. Am Mittwoch ziehen mehr Wolken auf, die Niederschlagswahrscheinlichkeit liegt bei 40 %, und gegen Abend beginnt es zu schneien.', 0, 'snake'),
 (31, 'Eine kurze Geschichte',
  'Als Mia am Samstagmorgen das Fenster öffnete, lag draußen zum ersten Mal in diesem Winter Schnee. Sie zog schnell ihre dicken Stiefel an und lief in den Garten. Dort wartete schon ihr Bruder Jonas, der gerade einen riesigen Schneemann baute. "Wir brauchen noch eine Karotte!", rief er. Gemeinsam rannten sie in die Küche, und kurze Zeit später hatte der Schneemann eine Nase, zwei Knopfaugen und einen schiefen Hut.', 0, 'snake'),
 (32, 'Wissenschaft',
  'Bei der Fotosynthese wandeln Pflanzen Sonnenlicht, Wasser und Kohlendioxid in Zucker und Sauerstoff um. Dieser Vorgang findet in den Chloroplasten statt, die das grüne Blattgrün (Chlorophyll) enthalten. Etwa 21 % der Luft bestehen aus Sauerstoff, aber nur 0,04 % aus Kohlendioxid. Ohne Pflanzen gäbe es kein Leben auf der Erde, denn sie versorgen alle Lebewesen mit Nahrung und Atemluft.', 0, 'snake'),
 (33, 'Formeln und Gleichungen',
  'Löse die Gleichung: 3 * (x + 4) = 27, also x = 5. Für Rechtecke gilt: A = a * b und U = 2 * (a + b). Wenn a = 8 und b = 5 ist, dann ist A = 40 und U = 26. Prüfe: 40 / 8 = 5 & 26 / 2 = 13; 13 - 8 = 5 (stimmt)! Beachte: 5 > 3, aber 3 < 5 und 2 + 2 = 4.', 0, 'snake'),
 (34, 'Geschäftsbrief',
  'Sehr geehrte Frau Berger, vielen Dank für Ihr Angebot vom 12.05. Wir haben es sorgfältig geprüft und möchten 25 Stück des Modells TX-200 bestellen. Bitte senden Sie uns die Rechnung (Nr. 4711) bis spätestens 30.06. zu. Für Rückfragen stehen wir Ihnen gerne unter der Nummer 0123 456789 zur Verfügung. Mit freundlichen Grüßen Lukas Hofer', 0, 'snake'),
 (35, 'Textblock: E-Mail',
  'Hallo Lisa, ich wollte dir kurz sagen, dass das Treffen am Freitag leider später beginnt. Wir sehen uns um 15:30 Uhr im Kaffeehaus am Hauptplatz. Bring bitte die Unterlagen mit, falls du sie schon hast. Bis dann und liebe Grüße, Tom', 0, 'text'),
 (36, 'Textblock: Österreich',
  'Österreich liegt im Herzen Europas und ist bekannt für seine Berge, Seen und Städte. Im Westen locken die Alpen mit Skigebieten, im Osten liegt die Hauptstadt Wien mit ihren Museen, Kaffeehäusern und Konzertsälen. Auch Oberösterreich hat viel zu bieten: das Salzkammergut, die Donau und die Stadt Linz.', 0, 'text'),
 (37, 'Textblock: Lernen',
  'Wer das Zehnfingersystem lernen will, braucht vor allem Geduld. Am Anfang fühlt sich alles langsam an, und die Finger finden die Tasten nicht von allein. Mit etwas Übung wird es jedoch jeden Tag besser: Der Blick bleibt auf dem Bildschirm, die Hände bewegen sich ruhig, und die Fehler werden weniger.', 0, 'text'),
 (38, 'Textblock: Bewerbung',
  'Sehr geehrte Damen und Herren, mit großem Interesse habe ich Ihre Stellenanzeige für die Position als Softwareentwickler (m/w/d) gelesen und bewerbe mich hiermit um diese Stelle. Nach meinem Studium der Informatik in Linz habe ich drei Jahre lang in einem Team von acht Personen gearbeitet, Anwendungen für Kunden aus Industrie und Handel entwickelt und Projekte mit einem Budget von bis zu 250.000 Euro betreut. Ich arbeite gewissenhaft, lerne schnell und freue mich darauf, Ihr Team zu unterstützen. Über eine Einladung zu einem persönlichen Gespräch freue ich mich sehr. Mit freundlichen Grüßen Anna Wagner', 0, 'text'),
 (39, 'Textblock: Der alte Fischkutter',
  'Im Hafen von Triest lag ein alter Fischkutter, den niemand mehr haben wollte. Der Rumpf war grau vom Salz, die Farbe blätterte ab, und im Maschinenraum roch es nach Öl und feuchtem Holz. Eines Morgens kam ein junges Mädchen namens Clara die Mole entlang und blieb vor dem Boot stehen. "Das sieht schlimmer aus, als es ist", murmelte sie. Sie krempelte die Ärmel hoch, holte Eimer, Bürsten und einen Topf blaue Farbe und begann zu arbeiten. Wochenlang schrubbte sie das Deck, strich die Wände und reparierte die Netze. Als die Sonne am letzten Tag unterging, glänzte das Boot im Licht wie neu, und die Fischer, die vorher nur gelacht hatten, standen schweigend am Ufer und klatschten.', 0, 'text'),
 (40, 'Textblock: Abschlusstest',
  'Das Zehnfingersystem wurde bereits Ende des 19. Jahrhunderts entwickelt und gilt bis heute als effizienteste Methode zum Maschinenschreiben. Geübte Schreiberinnen und Schreiber erreichen 300 bis 400 Anschläge pro Minute (ca. 60 bis 80 Wörter) und machen dabei weniger als 2 % Fehler. Entscheidend sind drei Dinge: eine aufrechte Haltung, der Blick auf den Bildschirm und regelmäßiges Üben, am besten täglich 10 bis 15 Minuten. Wer nach 30 Tagen noch nicht zufrieden ist, sollte nicht aufgeben: Die Geschwindigkeit steigt oft sprunghaft, sobald sich die Bewegungen eingeschliffen haben und das Gehirn die Tastatur "auswendig" kennt.', 0, 'text');

INSERT INTO level_types (levelID, type)
VALUES (1,'Homekeys'), (2,'Homekeys'), (3,'Nachbartasten'), (4,'Buchstaben'),
       (5,'asdfghjklöä'), (6,'qwertz'), (7,'yxcvbnm'), (8,'Wörter'),
       (9,'Wörter'), (10,'Shift'), (11,'Shift'), (11,'Wörter'),
       (12,'.,;:'), (13,'.,;:'), (13,'Anführungszeichen'), (14,'äöüß'),
       (15,'äöüß'), (16,'12345'), (17,'12345'), (18, 'Sonderzeichen'),
       (19,'Sonderzeichen'), (19,'12345'), (20, 'Pangramme'), (21,'Sätze'),
       (22,'Sätze'), (23,'Sätze'), (24,'Sätze'), (25,'Sätze'),
       (26,'Sätze'), (26,'12345'), (27,'Wörter'), (28,'Sätze'),
       (29,'Sätze'), (29,'12345'), (30,'Sätze'), (30,'12345'),
       (31,'Sätze'), (31,'Anführungszeichen'), (32,'Sätze'), (32,'Sonderzeichen'),
       (33,'Sonderzeichen'), (33,'12345'), (34,'Sätze'), (34,'Sonderzeichen'),
       (35,'Textblock'), (36,'Textblock'), (37,'Textblock'), (38,'Textblock'),
       (39,'Textblock'), (39,'Anführungszeichen'), (40,'Textblock'), (40,'Sonderzeichen');

INSERT INTO users (userID, name)
VALUES (1, 'miri'),
       (2, 'hermine'),
       (3, 'patrick'),
       (4, 'robert');

INSERT INTO attempts (levelID, userID, startTimeDateStamp)
VALUES (1,1, CAST(unixepoch('subsec') * 1000 AS INTEGER));