# Flödet – så väljer algoritmen vad du ser (åk 7–9)

En skolapp för Skolappar.org. Eleven tränar ett videoflöde i den påhittade appen **Svepa** och ser
intresseprofilen och kön smalna av medan hen sveper, tittar klart och gillar. Sedan: räkna som en
rankningsregel, jämför två personers flöden i samma lokala fråga (filterbubbla, ekokammare), se hur en
gratis app gör din tid till annonser och din data till slutsatser, och ta själv kontrollen med
”Inte intresserad”, sök, återställning och följer-flöde. Slutet är en profil: **Din flödesprofil**.
Svepa, alla konton och Ekbacka kommun är påhittade.

Ren HTML, CSS och JavaScript utan byggsteg. `core.js` är Skolappars motor från startmallen "stationer"
(oförändrad), `content.js` innehållet och modellerna (utan DOM, testas av `tests/model.test.cjs`),
`app.js` stationerna, `app.css` utseendet.

## Stationer
1. **Träna flödet** – gissa först hur snabbt ett flöde smalnar, utforska sedan en levande modell
   (intresseprofil, nästa 10 i kön, en plats som testar något nytt). Utmaning: styr ett nytt konto mot
   ett ämne på högst 14 klipp, och förutsäg vad ett svep, ett ”titta klart” eller en gillning gör.
2. **Gissa nästa** – fem rankningsregler (intresse, trend, vikt × 2, variationsregel, betald plats):
   räkna poängen och välj vilket klipp som visas först; sista uppgiften ordnar tre. Uträkning som ledtråd,
   förklaring av just det misstaget.
3. **Två flöden** – Sam och Kim i samma kommun; reglage för personalisering och sortering (nyast /
   mest engagemang). Utmaning: ställ in så att något händer, läs flödena, begrepp.
4. **Gratis-appen** – reglage: minuter, klipplängd, var n:e klipp är annons → annonser per dag och år.
   Utmaning: räkna baklänges och ställ in tiden, vad datan kan avslöja, GDPR (13 år i Sverige,
   registerutdrag, IMY) och DSA (ingen profilerad reklam till minderåriga).
5. **Ta kontrollen** – uppdrag med 1–3 drag: få bort ett ämne, bredda kön, gör ett nytt ämne störst,
   följer-flödet; sista är en kluring.
6. **Slutfrågor** – åtta ur 24, ett försök, förklaring efter varje svar; en missad fråga kommer tillbaka.

Varje station: utforska först (station 1, 3, 4), en kort utmaning med ✓/✗ och ”i rad”, förklaring
efter fel och en rad ”Det här kan du nu”. **Din flödesprofil** (flödestyp, ditt tränade flöde,
stjärnorna, tre saker att prova) räknas fram av det du gjort och sparas bara på enheten.

## Lgr22
- **SH.7-9.5.1** Hur media produceras, distribueras och konsumeras samt vilka möjligheter och svårigheter det kan innebära för mediernas roll i ett demokratiskt samhälle.
- **SH.7-9.5.2** Nyhetsvärdering och hur den kan påverka människors bilder av omvärlden. Hur individer och grupper framställs i media, till exempel utifrån kön och etnicitet, och hur detta kan påverka normbildning och värderingar.
- **TK.7-9.1.1** Internet och några andra globala tekniska system samt deras fördelar, risker och begränsningar.
- **TK.7-9.1.2** Möjligheter, risker och säkerhet vid teknikanvändning i samhället, däribland vid lagring av data.

Även `curriculum.json`.

## Modellen
Förenklad och påhittad: intresse per ämne, ”titta klart” +1, gilla +0,4, svep förbi × 0,8; andelen i kön
växer med intresset i kvadrat (därför smalnar flödet), nio platser fördelas efter andel och en plats
testar något nytt. Riktiga appar använder fler signaler och visar inte exakt hur de räknar; appen säger det.

## Speldata
`window.skolappar?.event(...)`: `round_start` och `level` (stationens nummer 1–6) när en station startar,
`round_done` med procent när den är klar, `hint` (uträkningen i station 2, ett första fel ”Kolla” i
station 3, ”Börja om uppdraget” i station 5), `sound_off`.

## Test
`node tests/model.test.cjs` – varje genererad uppgift går att lösa inom sin gräns, bankerna räcker.
