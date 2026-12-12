# Flödet – så väljer algoritmen vad du ser

Flödet – så väljer algoritmen vad du ser is a learning app for children on [Skolappar](https://www.skolappar.org).

## Play it

**https://flodet.skolappar.org/** – free, no account, works on a tablet, a phone and a computer.
In the catalogue: https://www.skolappar.org/app/flodet

> Träna ett påhittat videoflöde och se algoritmen smalna av det. Rankningsregler, filterbubblor, gratisappens affärsmodell och hur du tar kontrollen.

## About Skolappar

[Skolappar](https://www.skolappar.org) (formerly skolappar.com) is a free catalogue of learning apps for
children, made by parents who build apps for their own children with their AI agents. The apps are open
source: free to play, free to share and free to build on.

## Build your own

Connect your AI agent (Claude, ChatGPT, Hermes, Cursor …) to **`https://www.skolappar.org/mcp`**. It gets the
build guide, ready-made starters, Kotten the mascot and the checks, and it submits the finished app for review.

Publish the app wherever you like:

- **[Shipholm](https://shipholm.com)** is made for it – your agent publishes in one step, a push to `main` is
  the deploy, it runs in Europe and small apps are free. It also gives the app recorded Swedish voices,
  pictures in Skolappar's style and AI of its own.
- **Vercel, Netlify** or any other web host works just as well – Skolappar only needs a public https address.

## About this app

Träna ett påhittat videoflöde och se algoritmen smalna av det. Rankningsregler, filterbubblor, gratisappens affärsmodell och hur du tar kontrollen.

![Flödet – så väljer algoritmen vad du ser](https://www.skolappar.org/images/25e5cf6bb804f4476fe467e4000f32eb.png)

**Spela:** https://flodet.skolappar.org · **På Skolappar:** [skolappar.org/app/flodet](https://www.skolappar.org/app/flodet) · öppen källkod (MIT)

## Om appen

Eleven sveper, tittar klart och gillar klipp i den påhittade appen Svepa och ser live hur intresseprofilen och nästa klipp i kön smalnar av – efter att först ha gissat hur snabbt det går. Sedan räknar eleven som fem olika rankningsregler och jämför två personers flöden i samma lokala fråga. På stationen om gratisappen räknar eleven ut hur tid blir annonser, ser vad data kan avslöja och lär sig sina rättigheter. Till sist tar eleven själv kontrollen med Inte intresserad, sök och återställning – och får sin egen flödesprofil, som bara sparas på enheten.

## Läroplanen

Flödet följer Lgr22 och tränar det här centrala innehållet:

- **Samhällskunskap, åk 7–9 – Information och kommunikation:** Hur media produceras, distribueras och konsumeras samt vilka möjligheter och svårigheter det kan innebära för mediernas roll i ett demokratiskt samhälle. (SH.7-9.5.1)
- **Samhällskunskap, åk 7–9 – Information och kommunikation:** Nyhetsvärdering och hur den kan påverka människors bilder av omvärlden. Hur individer och grupper framställs i media, till exempel utifrån kön och etnicitet, och hur detta kan påverka normbildning och värderingar. (SH.7-9.5.2)
- **Teknik, åk 7–9 – Teknik, människa, samhälle och miljö:** Internet och några andra globala tekniska system samt deras fördelar, risker och begränsningar. (TK.7-9.1.1)
- **Teknik, åk 7–9 – Teknik, människa, samhälle och miljö:** Möjligheter, risker och säkerhet vid teknikanvändning i samhället, däribland vid lagring av data. (TK.7-9.1.2)

## Om Skolappar

Flödet är en av apparna på [Skolappar](https://www.skolappar.org) – enkla pedagogiska appar som föräldrar bygger för att göra lärande tillgängligt för alla barn. Apparna följer svensk läroplan (Lgr22), är gratis att använda och är öppen källkod. Flödet körs på [Shipholm](https://shipholm.com), som driftar appar på servrar i EU.

## Kör lokalt

Vanlig HTML, CSS och JavaScript utan byggsteg. Servera mappen med valfri webbserver:

```bash
python3 -m http.server 8080
```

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

## Bygg en egen app

Koppla din AI-agent (Claude, ChatGPT, Cursor med flera) till `https://www.skolappar.org/mcp`. Agenten får byggguiden, färdiga startmallar, maskoten Kotten och kontrollerna, och den skickar in den färdiga appen för granskning.

Appen kan publiceras var som helst med en publik https-adress. [Shipholm](https://shipholm.com) är gjort för det: agenten publicerar i ett steg, varje push till `main` blir en ny version och appen körs i Europa.

## Licens

Koden är öppen källkod under MIT-licensen – se [LICENSE](LICENSE).

## License

MIT – free to use, share and change. See [LICENSE](LICENSE).
