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
  'das glas als half ja alaska lass das fass fall hals ah sag dass ja als das fass alaska half ja sag das glas fall lass hall dass ja ja', 0, 'snake'),
 (6,  'Grund- und Oberreihe',
  'der polizist trat auf die alte wiese als es die tür ist so alt wie ihr haus der polizist trat auf die alte wiese als es', 0, 'snake'),
 (7,  'Alle Buchstaben',
  'wir fahren morgen mit dem zug nach wien und besuchen dort viele freunde am abend kochen wir zusammen und essen gemeinsam auf dem balkon danach machen wir noch yoga und trinken tee', 0, 'snake'),
 (8,  'Großbuchstaben',
  'Anna Paul Linz Wels Berta Max Salzburg Graz Wien Tirol Hallstatt Steyr Enns Bregenz Innsbruck Zeno Quirin Fritz Vera', 0, 'snake'),
 (9,  'Satzzeichen',
  'Es ist spät, aber ich bin noch wach. Kommst du mit? Ja, gleich: erst essen, dann gehen; später schlafen. Gut, dann los!', 0, 'snake'),
 (10, 'Umlaute und ß',
  'Die Straße führt über die Brücke zu einem Bäcker, der süße Brötchen und große Äpfel verkauft. Öfter gönnt er sich eine Pause.', 0, 'snake'),
 (11, 'Zahlen',
  'Am 24. Dezember 2026 um 18:30 Uhr gibt es 12 Kekse, 5 Äpfel und 30 Nüsse. Das Ganze kostet 16,80 Euro für 4 Personen.', 0, 'snake'),
 (12, 'Sonderzeichen',
  'Rechnung: (12 + 8) * 3 = 60; 100 / 4 = 25 & ''Hallo'' "Welt" #1 - Ergebnis: (7 * 8) + 4 = 60 / 1', 0, 'snake'),

 (13, 'Pangramme',
  'Zwölf Boxkämpfer jagen Viktor quer über den großen Sylter Deich. Falsches Üben von Xylophonmusik quält jeden größeren Zwerg.', 0, 'snake'),
 (14, 'Guten Morgen',
  'Guten Morgen! Ich hoffe, du hast gut geschlafen. Heute möchte ich mit dir einkaufen gehen, denn der Kühlschrank ist fast leer.', 0, 'snake'),
 (15, 'Der kleine Fuchs',
  'Es war einmal ein kleiner Fuchs, der im dunklen Wald lebte. Jeden Abend schlich er zum Dorf, um nach Essen zu suchen.', 0, 'snake'),
 (16, 'Herbst',
  'Im Herbst färben sich die Blätter gelb und rot. Der Wind weht kalt über die Felder, und die Vögel ziehen nach Süden.', 0, 'snake'),
 (17, 'Technik',
  'Ein Computer verarbeitet Daten in Sekundenbruchteilen. Wer schnell tippen kann, spart jeden Tag viel Zeit bei der Arbeit.', 0, 'snake'),
 (18, 'Übung macht den Meister',
  'Übung macht den Meister: Wer täglich zehn Minuten übt, wird nach wenigen Wochen deutlich schneller und macht weniger Fehler.', 0, 'snake'),

 (19, 'Textblock: E-Mail',
  'Hallo Lisa, ich wollte dir kurz sagen, dass das Treffen am Freitag leider später beginnt. Wir sehen uns um 15:30 Uhr im Café am Hauptplatz. Bring bitte die Unterlagen mit, falls du sie schon hast. Bis dann und liebe Grüße, Tom', 0, 'text'),
 (20, 'Textblock: Österreich',
  'Österreich liegt im Herzen Europas und ist bekannt für seine Berge, Seen und Städte. Im Westen locken die Alpen mit Skigebieten, im Osten liegt die Hauptstadt Wien mit ihren Museen, Kaffeehäusern und Konzertsälen. Auch Oberösterreich hat viel zu bieten: das Salzkammergut, die Donau und die Stadt Linz.', 0, 'text'),
 (21, 'Textblock: Lernen',
  'Wer das Zehnfingersystem lernen will, braucht vor allem Geduld. Am Anfang fühlt sich alles langsam an, und die Finger finden die Tasten nicht von allein. Mit etwas Übung wird es jedoch jeden Tag besser: Der Blick bleibt auf dem Bildschirm, die Hände bewegen sich ruhig, und die Fehler werden weniger.', 0, 'text');

INSERT INTO level_types (levelID, type)
VALUES (1,'Homekeys'), (2,'Homekeys'), (3,'Nachbartasten'), (4,'Buchstaben'),
       (5,'asdfghjklöä'), (6,'qwertz'), (7,'Wörter'), (8,'Shift'),
       (9,'.,;:'), (10,'äöüß'), (11,'12345'), (12,'Sonderzeichen'),
       (13,'Pangramme'), (14,'Sätze'), (15,'Sätze'), (16,'Sätze'),
       (17,'Sätze'), (18,'Sätze'),
       (19,'Textblock'), (20,'Textblock'), (21,'Textblock');


INSERT INTO users (userID, name)
VALUES (1, 'miri'),
       (2, 'hermine'),
       (3, 'patrick'),
       (4, 'robert');

INSERT INTO attempts (levelID, userID, startTimeDateStamp)
VALUES (1,1, CAST(unixepoch('subsec') * 1000 AS INTEGER));