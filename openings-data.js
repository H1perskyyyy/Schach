// Opening repertoire. Moves in standard (English) SAN; {text} after a move explains it.
export const OPENINGS = [
  // ======================= WHITE =======================
  {
    id: "italian", name: "Italienische Partie", side: "w", eco: "C50",
    desc: "Klassisch und natürlich: schnelle Entwicklung, der Läufer zielt auf f7 – den schwächsten Punkt bei Schwarz.",
    lines: [
      { name: "Giuoco Piano", moves: "e4{Weiß besetzt das Zentrum und öffnet Wege für Dame und Läufer.} e5{Schwarz hält im Zentrum dagegen.} Nf3{Entwickelt den Springer und greift e5 an.} Nc6{Deckt den Bauern e5.} Bc4{Italienisch: Der Läufer zielt auf f7.} Bc5{Schwarz spiegelt – das „ruhige Spiel“ (Giuoco Piano).} c3{Bereitet d4 vor, um das Zentrum zu übernehmen.} Nf6{Greift e4 an.} d3{Ruhiger Aufbau: e4 ist gedeckt (Giuoco Pianissimo).} d6{Schwarz stützt e5 und öffnet den Läufer c8.} O-O{König in Sicherheit, Turm kommt ins Spiel.} O-O{Auch Schwarz rochiert.} Re1{Der Turm stützt e4 und bereitet d4 vor.}" },
      { name: "Zweispringerspiel (ruhig)", moves: "e4 e5 Nf3 Nc6 Bc4 Nf6{Zweispringerspiel: Schwarz greift sofort e4 an.} d3{Solide: e4 wird gedeckt, ohne Abenteuer.} Be7{Bescheidene, sichere Entwicklung.} O-O O-O Re1{Der Turm unterstützt e4.} d6 c3{Platz für den Läufer auf c2 und Vorbereitung von d4.}" },
      { name: "Zweispringerspiel mit Sg5", moves: "e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5{Aggressiv: Springer und Läufer greifen gemeinsam f7 an.} d5{Beste Antwort: Schwarz blockt die Diagonale.} exd5{Weiß nimmt.} Na5{Nicht Sxd5? wegen Sxf7! – der Springer greift den Läufer an.} Bb5+{Läufer mit Schach in Sicherheit.} c6{Schwarz opfert einen Bauern für schnelle Entwicklung.} dxc6 bxc6 Be2{Läufer zieht sich zurück.} h6{Vertreibt den Springer.} Nf3 e4{Schwarz gewinnt Raum und Tempo.} Ne5{Der Springer steht zentral.}" },
    ],
  },
  {
    id: "ruy", name: "Spanische Partie", side: "w", eco: "C60",
    desc: "Eine der ältesten und besten Eröffnungen: Der Läufer greift den Verteidiger von e5 an und übt langfristig Druck aus.",
    lines: [
      { name: "Geschlossene Variante", moves: "e4 e5 Nf3 Nc6 Bb5{Spanisch: Druck auf den Springer, der e5 deckt.} a6{Morphy-Verteidigung: Schwarz stellt den Läufer zur Rede.} Ba4{Der Läufer bleibt auf der Diagonale.} Nf6{Gegenangriff auf e4.} O-O{Weiß rochiert – e4 ist indirekt gedeckt.} Be7{Schwarz entwickelt sich ruhig.} Re1{Jetzt deckt der Turm e4.} b5{Vertreibt den Läufer endgültig.} Bb3 d6 c3{Bereitet d4 vor und schafft ein Rückzugsfeld c2.} O-O h3{Verhindert Lg4, bevor Weiß d4 spielt.}" },
      { name: "Berliner Verteidigung", moves: "e4 e5 Nf3 Nc6 Bb5 Nf6{Berliner Verteidigung: extrem solide.} O-O{Weiß ignoriert den Angriff auf e4.} Nxe4{Schwarz nimmt den Bauern.} d4{Weiß öffnet das Zentrum und holt den Bauern zurück.} Nd6{Der Springer greift den Läufer an.} Bxc6 dxc6 dxe5 Nf5{Der Springer findet ein gutes Feld.} Qxd8+ Kxd8{Berliner Endspiel: Damen weg, Schwarz hat das Läuferpaar, kann aber nicht mehr rochieren.}" },
      { name: "Abtauschvariante", moves: "e4 e5 Nf3 Nc6 Bb5 a6 Bxc6{Abtauschvariante: Weiß verdirbt die schwarze Bauernstruktur.} dxc6{Mit diesem Bauern öffnet Schwarz die Linien für Läufer und Dame.} O-O f6{Deckt e5.} d4{Weiß öffnet das Zentrum.} exd4 Nxd4 c5 Nb3 Qxd1{Damentausch – Weiß hofft auf ein gutes Endspiel mit der besseren Bauernmehrheit.} Rxd1" },
    ],
  },
  {
    id: "scotch", name: "Schottische Partie", side: "w", eco: "C45",
    desc: "Weiß öffnet sofort das Zentrum mit d4. Klare, offene Stellungen – ideal zum Lernen.",
    lines: [
      { name: "Mit Lc5", moves: "e4 e5 Nf3 Nc6 d4{Schottisch: sofortiger Kampf um das Zentrum.} exd4{Schwarz nimmt.} Nxd4{Der Springer steht nun stark in der Mitte.} Bc5{Greift den Springer an.} Be3{Deckt den Springer.} Qf6{Mehr Druck auf d4 und Drohung auf f2.} c3{Stützt d4 noch einmal.} Nge7{Schwarz entwickelt den Königsspringer nach e7, um die Dame nicht zu blockieren.} Bc4{Läufer aktiv auf die Diagonale zu f7.}" },
      { name: "Mit Sf6 (Mieses)", moves: "e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6{Gegenangriff auf e4.} Nxc6{Weiß tauscht und schwächt die schwarze Struktur.} bxc6{Zurück in Richtung Zentrum nehmen.} e5{Vertreibt den Springer.} Qe7{Fesselt den Bauern e5.} Qe2{Deckt e5.} Nd5 c4{Vertreibt den Springer erneut.}" },
    ],
  },
  {
    id: "qg", name: "Damengambit", side: "w", eco: "D06",
    desc: "Weiß bietet den c-Bauern an, um das Zentrum zu kontrollieren. Klassisch und strategisch.",
    lines: [
      { name: "Abgelehnt (Tartakower)", moves: "d4{Der Damenbauer ist durch die Dame gedeckt.} d5 c4{Damengambit: Weiß lockt den d-Bauern aus dem Zentrum.} e6{Abgelehntes Damengambit: Schwarz hält d5.} Nc3{Mehr Druck auf d5.} Nf6 Bg5{Fesselt den Springer an die Dame.} Be7{Hebt die Fesselung auf.} e3{Öffnet den Läufer f1.} O-O Nf3 h6{Stellt den Läufer zur Rede.} Bh4{Hält die Fesselung aufrecht.} b6{Tartakower-Variante: Der Läufer kommt nach b7.}" },
      { name: "Angenommen", moves: "d4 d5 c4 dxc4{Angenommenes Damengambit: Schwarz nimmt, gibt aber das Zentrum auf.} Nf3{Verhindert e5.} Nf6 e3{Öffnet den Läufer, um c4 zurückzugewinnen.} e6 Bxc4{Bauer zurück, Weiß hat ein schönes Zentrum.} c5{Schwarz greift d4 an.} O-O a6{Bereitet b5 vor.}" },
      { name: "Gegen Slawisch", moves: "d4 d5 c4 c6{Slawisch: d5 wird mit dem c-Bauern gestützt.} Nf3 Nf6 Nc3 dxc4{Schwarz nimmt doch.} a4{Verhindert b5, mit dem Schwarz den Bauern halten würde.} Bf5{Der Läufer kommt vor e6 heraus.} e3 e6 Bxc4{Bauer zurückgewonnen.} Bb4 O-O" },
    ],
  },
  {
    id: "london", name: "Londoner System", side: "w", eco: "D02",
    desc: "Ein fester Aufbau, den man gegen fast alles spielen kann: d4, Lf4, e3, Sf3, c3. Wenig Theorie, klare Pläne.",
    lines: [
      { name: "Gegen d5", moves: "d4 d5 Bf4{Londoner System: der Läufer kommt vor e3 heraus.} Nf6 e3{Stützt d4 und öffnet den anderen Läufer.} e6 Nf3 c5{Schwarz greift d4 an.} c3{Stabilisiert d4 – die typische Pyramide.} Nc6 Nbd2{Der Springer stützt e4 und c4.} Bd6{Schwarz will den starken Läufer tauschen.} Bg3{Weiß weicht aus und behält die Struktur.} O-O Bd3{Läufer zielt auf den Königsflügel.}" },
      { name: "Gegen Königsindisch", moves: "d4 Nf6 Bf4 g6{Schwarz plant ein Fianchetto.} e3 Bg7 Nf3 O-O Be2 d6 h3{Rückzugsfeld h2 für den Läufer.} c5 c3{Weiß hält d4 fest.}" },
      { name: "Mit früher Db6", moves: "d4 d5 Bf4 c5{Schwarz greift sofort an.} e3 Nc6 c3 Qb6{Die Dame greift b2 an.} Qb3{Deckt b2 und bietet Damentausch an.}" },
    ],
  },
  {
    id: "kg", name: "Königsgambit", side: "w", eco: "C30",
    desc: "Romantisch und scharf: Weiß opfert den f-Bauern, um schnell anzugreifen. Gut, um Angriffsschach zu lernen.",
    lines: [
      { name: "Kieseritzky-Gambit", moves: "e4 e5 f4{Königsgambit: Weiß opfert für die offene f-Linie.} exf4{Angenommen.} Nf3{Verhindert Dh4+.} g5{Schwarz versucht, den Mehrbauern zu halten.} h4{Greift die Bauernkette an.} g4{Der Bauer stößt vor und greift den Springer an.} Ne5{Kieseritzky: der Springer springt ins Zentrum.} Nf6 Bc4{Zielt auf f7.} d5{Schwarz gibt einen Bauern zurück, um die Diagonale zu schließen.} exd5 Bd6 d4{Weiß baut das Zentrum.}" },
      { name: "Falkbeer-Gegengambit", moves: "e4 e5 f4 d5{Falkbeer: Schwarz schlägt mit einem Gegenangriff zurück.} exd5 exf4{Jetzt nimmt Schwarz doch den Bauern f4.} Nf3 Nf6 Bc4 Nxd5{Bauer zurück.} O-O Be7" },
      { name: "Abgelehnt mit Lc5", moves: "e4 e5 f4 Bc5{Der Läufer verhindert die kurze Rochade von Weiß.} Nf3{fxe5?? verliert nach Dh4+.} d6{Stützt e5.} Nc3 Nf6 Bc4 Nc6 d3" },
    ],
  },
  {
    id: "english", name: "Englische Eröffnung", side: "w", eco: "A20",
    desc: "Weiß kontrolliert das Zentrum von der Flanke (c4). Flexibel und positionell.",
    lines: [
      { name: "Vierspringer", moves: "c4{Englisch: Kontrolle über d5.} e5{Schwarz spielt eine Art umgekehrtes Sizilianisch.} Nc3 Nf6 Nf3 Nc6 g3{Bereitet das Fianchetto vor.} d5 cxd5 Nxd5 Bg2{Der Läufer drückt auf die lange Diagonale.} Nb6 O-O Be7" },
      { name: "Symmetrisch", moves: "c4 c5{Symmetrische Variante.} Nc3 Nc6 g3 g6 Bg2 Bg7 Nf3 e6 O-O Nge7" },
      { name: "Mikenas-Angriff", moves: "c4 Nf6 Nc3 e6 e4{Mikenas: Weiß greift mit e4 an.} d5 e5{Vertreibt den Springer.} d4{Gegenangriff auf den Springer c3.} exf6 dxc3 bxc3 Qxf6 d4" },
    ],
  },
  {
    id: "fourknights", name: "Vierspringerspiel", side: "w", eco: "C47",
    desc: "Alle vier Springer entwickeln sich zuerst. Sehr solide und lehrreich.",
    lines: [
      { name: "Spanisches Vierspringer", moves: "e4 e5 Nf3 Nc6 Nc3{Vierspringerspiel: einfache, gesunde Entwicklung.} Nf6 Bb5{Spanischer Aufbau.} Bb4{Schwarz spiegelt.} O-O O-O d3 d6 Bg5{Fesselt den Springer f6.}" },
      { name: "Schottisches Vierspringer", moves: "e4 e5 Nf3 Nc6 Nc3 Nf6 d4{Öffnet sofort das Zentrum.} exd4 Nxd4 Bb4{Fesselt den Springer c3.} Nxc6 bxc6 Bd3 d5{Schwarz greift e4 an.} exd5 cxd5 O-O O-O Bg5" },
    ],
  },
  // ======================= BLACK =======================
  {
    id: "carokann", name: "Caro-Kann", side: "b", eco: "B10",
    desc: "Sehr solide gegen 1.e4: Schwarz bereitet d5 mit c6 vor, ohne den Läufer c8 einzusperren.",
    lines: [
      { name: "Klassische Variante", moves: "e4 c6{Caro-Kann: bereitet d5 vor.} d4 d5{Schwarz greift e4 an.} Nc3{Deckt e4.} dxe4{Schwarz tauscht im Zentrum.} Nxe4 Bf5{Klassisch: der Läufer kommt aktiv vor e6 heraus.} Ng3{Greift den Läufer an.} Bg6{Rückzug – der Läufer bleibt auf der Diagonale.} h4{Weiß droht h5, um den Läufer zu fangen.} h6{Gibt dem Läufer das Feld h7.} Nf3 Nd7{Verhindert Se5.} h5 Bh7 Bd3{Weiß bietet Läufertausch an.} Bxd3 Qxd3 e6{Solide Struktur – Schwarz steht sicher.}" },
      { name: "Vorstoßvariante", moves: "e4 c6 d4 d5 e5{Vorstoß: Weiß gewinnt Raum.} Bf5{Wichtig: der Läufer kommt vor e6 heraus.} Nf3 e6{Jetzt schließt e6 die Kette.} Be2 c5{Der typische Hebel gegen die weiße Bauernkette.} O-O Nc6{Mehr Druck auf d4.} c3" },
      { name: "Abtauschvariante", moves: "e4 c6 d4 d5 exd5 cxd5{Symmetrische Struktur, offene c-Linie für Schwarz.} Bd3 Nc6 c3 Nf6 Bf4 Bg4{Der Läufer wird aktiv, bevor e6 kommt.} Qb3{Greift b7 an.} Qd7{Deckt b7.} Nd2 e6" },
      { name: "Panow-Angriff", moves: "e4 c6 d4 d5 exd5 cxd5 c4{Panow: Weiß spielt mit einem isolierten Bauern.} Nf6 Nc3 e6{Solide.} Nf3 Be7 cxd5 Nxd5{Der Springer blockiert d5.} Bd3 Nc6 O-O O-O" },
      { name: "Zweispringervariante", moves: "e4 c6 Nc3{Zweispringervariante.} d5 Nf3 Bg4{Fesselt den Springer.} h3 Bxf3{Schwarz gibt das Läuferpaar für eine gesunde Struktur.} Qxf3 e6 d3 Nd7 g3 Ngf6 Bg2" },
    ],
  },
  {
    id: "sicilian", name: "Sizilianisch", side: "b", eco: "B20",
    desc: "Die beliebteste und schärfste Antwort auf 1.e4: Schwarz kämpft asymmetrisch um das Feld d4.",
    lines: [
      { name: "Najdorf – Englischer Angriff", moves: "e4 c5{Sizilianisch: Kampf um d4 vom Flügel aus.} Nf3 d6 d4 cxd4{Schwarz tauscht einen Flügelbauern gegen einen Zentrumsbauern.} Nxd4 Nf6{Greift e4 an.} Nc3 a6{Najdorf: kontrolliert b5 und bleibt flexibel.} Be3 e5{Vertreibt den Springer aus dem Zentrum.} Nb3 Be6 f3{Englischer Angriff: Weiß plant g4 und lange Rochade.} Be7 Qd2 O-O O-O-O Nbd7 g4 b5{Gegenangriff am Damenflügel – ein Wettrennen!}" },
      { name: "Najdorf mit Lg5", moves: "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bg5{Fesselt den Springer.} e6{Solide.} f4{Weiß plant e5.} Be7 Qf3 Qc7 O-O-O Nbd7" },
      { name: "Drachenvariante", moves: "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6{Drachen: der Läufer kommt auf die lange Diagonale.} Be3 Bg7 f3 O-O Qd2 Nc6 Bc4{Jugoslawischer Angriff.} Bd7 O-O-O" },
      { name: "Alapin (2.c3)", moves: "e4 c5 c3{Alapin: Weiß will mit dem Bauern auf d4 zurückschlagen.} Nf6{Greift e4 an.} e5 Nd5 d4 cxd4 Nf3 Nc6 cxd4 d6{Schwarz greift das weiße Zentrum an.} Bc4 Nb6 Bb5 dxe5" },
      { name: "Smith-Morra-Gambit", moves: "e4 c5 d4 cxd4 c3{Smith-Morra: Weiß opfert einen Bauern für Entwicklung.} dxc3{Angenommen.} Nxc3 Nc6 Nf3 d6 Bc4 e6{Schließt die Diagonale zu f7.} O-O Nf6 Qe2 Be7 Rd1 e5{Schwarz stoppt e5 von Weiß.}" },
      { name: "Rossolimo (3.Lb5)", moves: "e4 c5 Nf3 Nc6 Bb5{Rossolimo: der Läufer greift den Springer an.} g6{Fianchetto.} O-O Bg7 Re1 e5{Schwarz sichert das Zentrum.}" },
    ],
  },
  {
    id: "french", name: "Französisch", side: "b", eco: "C00",
    desc: "Schwarz baut mit e6 und d5 eine feste Bauernkette und greift das weiße Zentrum später mit c5 an.",
    lines: [
      { name: "Vorstoßvariante", moves: "e4 e6{Französisch: bereitet d5 vor.} d4 d5 e5{Vorstoß: Weiß gewinnt Raum.} c5{Sofortiger Angriff auf die Basis d4.} c3 Nc6{Noch mehr Druck auf d4.} Nf3 Qb6{Dame greift d4 und b2 an.} a3{Plant b4.} c4{Schwarz schließt den Damenflügel und gewinnt Raum.} Nbd2 Bd7" },
      { name: "Winawer", moves: "e4 e6 d4 d5 Nc3 Bb4{Winawer: Fesselung des Springers.} e5 c5 a3{Weiß zwingt die Entscheidung.} Bxc3+ bxc3{Weiß hat das Läuferpaar, aber Doppelbauern.} Ne7 Qg4{Angriff auf g7.} O-O{Schwarz bringt den König in Sicherheit.}" },
      { name: "Klassische Variante", moves: "e4 e6 d4 d5 Nc3 Nf6 Bg5{Fesselt den Springer.} Be7 e5 Nfd7 Bxe7 Qxe7 f4{Weiß stützt e5.} O-O Nf3 c5{Der typische Gegenschlag.}" },
      { name: "Tarrasch", moves: "e4 e6 d4 d5 Nd2{Tarrasch: der Springer verstellt c3 nicht.} c5{Schwarz greift sofort an.} exd5 Qxd5{Die Dame steht zentral.} Ngf3 cxd4 Bc4{Tempo auf die Dame.} Qd6 O-O Nf6 Nb3 Nc6 Nbxd4 Nxd4 Nxd4 a6" },
      { name: "Abtauschvariante", moves: "e4 e6 d4 d5 exd5 exd5{Symmetrisch und ruhig.} Nf3 Nf6 Bd3 Bd6 O-O O-O" },
    ],
  },
  {
    id: "scandi", name: "Skandinavisch", side: "b", eco: "B01",
    desc: "Schwarz greift e4 sofort mit d5 an. Einfach zu lernen, klare Strukturen.",
    lines: [
      { name: "Hauptvariante mit Da5", moves: "e4 d5{Skandinavisch: sofortiger Angriff auf e4.} exd5 Qxd5{Die Dame schlägt zurück.} Nc3{Weiß gewinnt ein Tempo durch Angriff auf die Dame.} Qa5{Auf a5 steht die Dame aktiv und sicher.} d4 Nf6 Nf3 c6{Gibt der Dame ein Rückzugsfeld auf c7.} Bc4 Bf5{Der Läufer kommt vor e6 heraus.} Bd2 e6" },
      { name: "Mit Dd6", moves: "e4 d5 exd5 Qxd5 Nc3 Qd6{Moderne Variante: Dame auf d6.} d4 Nf6 Nf3 a6{Verhindert Sb5.} g3 Bg4 Bg2" },
      { name: "Moderne Variante (2...Sf6)", moves: "e4 d5 exd5 Nf6{Schwarz holt den Bauern später mit dem Springer zurück.} d4 Nxd5 Nf3 g6{Fianchetto.} Be2 Bg7 O-O O-O" },
    ],
  },
  {
    id: "petrov", name: "Russische Verteidigung", side: "b", eco: "C42",
    desc: "Auch Petrow genannt: Schwarz kontert 2.Sf3 mit einem Gegenangriff auf e4. Sehr solide.",
    lines: [
      { name: "Hauptvariante", moves: "e4 e5 Nf3 Nf6{Russisch: Gegenangriff auf e4.} Nxe5 d6{Wichtig! Erst den Springer vertreiben – sofort Sxe4? ist gefährlich wegen De2.} Nf3 Nxe4{Jetzt ist der Bauer zurück.} d4 d5{Schwarz stützt den Springer.} Bd3 Nc6 O-O Be7" },
      { name: "Mit 3.d4", moves: "e4 e5 Nf3 Nf6 d4{Weiß öffnet das Zentrum.} Nxe4{Schwarz nimmt.} Bd3 d5 Nxe5 Nd7{Greift den starken Springer an.}" },
    ],
  },
  {
    id: "kid", name: "Königsindisch", side: "b", eco: "E60",
    desc: "Schwarz lässt Weiß das Zentrum und greift es später mit e5 oder c5 an. Dynamisch mit Königsangriff.",
    lines: [
      { name: "Klassisch (Mar del Plata)", moves: "d4 Nf6{Indische Verteidigung: flexibel.} c4 g6{Königsindisch: Läufer auf g7.} Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5{Der klassische Hebel gegen das Zentrum.} O-O Nc6 d5{Weiß schließt das Zentrum.} Ne7{Der Springer macht Platz für f5.} Ne1 Nd7{Bereitet f5 vor.} Nd3 f5{Angriff am Königsflügel!}" },
      { name: "Sämisch", moves: "d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 f3{Sämisch: Weiß sichert e4 bombenfest.} O-O Be3 e5{Gegenschlag im Zentrum.} d5 Nh5{Der Springer will nach f4.}" },
      { name: "Fianchetto-Variante", moves: "d4 Nf6 c4 g6 Nf3 Bg7 g3 O-O Bg2 d6 O-O Nc6 Nc3 a6{Panno-Variante: Schwarz plant b5.}" },
    ],
  },
  {
    id: "slav", name: "Slawisch", side: "b", eco: "D10",
    desc: "Gegen das Damengambit: Schwarz stützt d5 mit c6 und hält dem Läufer c8 die Diagonale offen.",
    lines: [
      { name: "Hauptvariante", moves: "d4 d5 c4 c6{Slawisch: d5 wird gestützt.} Nf3 Nf6 Nc3 dxc4{Schwarz nimmt den Bauern.} a4{Verhindert b5.} Bf5{Der Läufer kommt heraus, bevor e6 kommt.} e3 e6 Bxc4 Bb4 O-O O-O Qe2 Nbd7" },
      { name: "Abtauschvariante", moves: "d4 d5 c4 c6 cxd5 cxd5{Symmetrisch.} Nc3 Nf6 Bf4 Nc6 e3 Bf5{Schwarz spiegelt und steht solide.}" },
      { name: "Mit 4.e3", moves: "d4 d5 c4 c6 Nf3 Nf6 e3 Bf5{Der Läufer ist draußen.} Nc3 e6 Nh4{Weiß jagt den Läufer.} Bg6{Rückzug.}" },
    ],
  },
  {
    id: "qgd", name: "Abgelehntes Damengambit", side: "b", eco: "D30",
    desc: "Die klassische, solide Antwort auf das Damengambit: Schwarz hält d5 mit e6.",
    lines: [
      { name: "Tartakower", moves: "d4 d5 c4 e6{Abgelehnt: Schwarz hält d5.} Nc3 Nf6 Bg5 Be7{Hebt die Fesselung auf.} e3 O-O Nf3 h6 Bh4 b6{Der Läufer kommt nach b7.}" },
      { name: "Abtauschvariante", moves: "d4 d5 c4 e6 Nc3 Nf6 cxd5 exd5{Carlsbader Struktur.} Bg5 c6{Stützt d5.} Qc2 Be7 e3 Nbd7 Bd3 O-O" },
    ],
  },
  {
    id: "nimzo", name: "Nimzo-Indisch", side: "b", eco: "E20",
    desc: "Schwarz fesselt den Springer c3 und kämpft so um das Feld e4. Eine der respektiertesten Verteidigungen.",
    lines: [
      { name: "Klassisch (4.Dc2)", moves: "d4 Nf6 c4 e6 Nc3 Bb4{Nimzo-Indisch: Fesselung und Kampf um e4.} Qc2{Weiß vermeidet Doppelbauern.} O-O a3 Bxc3+ Qxc3 b6{Der Läufer kommt nach b7 und kontrolliert e4.} Bg5 Bb7" },
      { name: "Rubinstein (4.e3)", moves: "d4 Nf6 c4 e6 Nc3 Bb4 e3{Rubinstein: ruhige Entwicklung.} O-O Bd3 d5 Nf3 c5{Schwarz greift das Zentrum an.} O-O Nc6" },
    ],
  },
  {
    id: "pirc", name: "Pirc-Verteidigung", side: "b", eco: "B07",
    desc: "Schwarz lässt Weiß ein großes Zentrum bauen und greift es später an. Hypermodern.",
    lines: [
      { name: "Österreichischer Angriff", moves: "e4 d6 d4 Nf6 Nc3 g6{Pirc: Fianchetto.} f4{Österreichischer Angriff: großes Zentrum.} Bg7 Nf3 O-O Bd3 Na6{Der Springer unterstützt c5.} O-O c5" },
      { name: "Klassisch", moves: "e4 d6 d4 Nf6 Nc3 g6 Nf3 Bg7 Be2 O-O O-O c6{Bereitet b5 oder d5 vor.}" },
    ],
  },
  {
    id: "dutch", name: "Holländisch", side: "b", eco: "A80",
    desc: "Schwarz kontrolliert e4 mit dem f-Bauern. Kämpferisch, mit Angriffschancen am Königsflügel.",
    lines: [
      { name: "Leningrader System", moves: "d4 f5{Holländisch: Kontrolle über e4.} g3 Nf6 Bg2 g6{Leningrader System.} Nf3 Bg7 O-O O-O c4 d6 Nc3 Qe8{Die Dame bereitet e5 vor.}" },
      { name: "Staunton-Gambit", moves: "d4 f5 e4{Staunton-Gambit: Weiß opfert e4.} fxe4 Nc3 Nf6 Bg5 Nc6{Schwarz entwickelt sich und hält den Bauern.}" },
    ],
  },
];

/** Parse a line string into [{san, note}] */
export function parseLine(str) {
  const out = [];
  const re = /([^\s{]+)(?:\{([^}]*)\})?/g;
  let m;
  while ((m = re.exec(str))) out.push({ san: m[1], note: m[2] || "" });
  return out;
}
