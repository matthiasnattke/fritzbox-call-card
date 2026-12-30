<p align="center">
  <img src="https://raw.githubusercontent.com/matthiasnattke/fritzbox-call-card/main/images/icon.png" alt="" width="96" height="96">
</p>

# FRITZ!Box Call Card

<p align="center">
  <a href="https://my.home-assistant.io/redirect/marketplace_repository/?owner=matthiasnattke&repository=fritzbox-call-card&category=plugin"><img src="https://img.shields.io/badge/Home%20Assistant-Marketplace-41BDF5?style=for-the-badge&logo=homeassistant&logoColor=white" alt="Home Assistant Marketplace"></a>
  <a href="https://github.com/matthiasnattke/fritzbox-call-card/releases/latest"><img src="https://img.shields.io/github/v/release/matthiasnattke/fritzbox-call-card?style=for-the-badge&label=Release" alt="Release"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/matthiasnattke/fritzbox-call-card?style=for-the-badge" alt="License"></a>
  <a href="https://buymeacoffee.com/couch"><img src="https://img.shields.io/badge/Buy%20me%20a-coffee-FFDD00?style=for-the-badge&logo=buymeacoffee&logoColor=black" alt="Buy me a coffee"></a>
</p>

The current call and a call list for the **AVM FRITZ!Box call monitor** integration.

![Preview](images/preview.png)

- **Live:** ringing (pulsing red), on a call (green), dialling (blue), with a running timer.
- **Call list** from the recorder history: answered, dialled, not reached and missed – with name from the phone book, number, time and duration.
- **Missed calls** are counted until you tap the badge (stored per browser).
- Optional **do-not-disturb** hint, e.g. when the FRITZ!Box blocks ringing at night.
- Texts in **all languages of Home Assistant**, following the user's language.

## Installation

### 1. Home Assistant Marketplace (recommended)

1. Click the button below, or open **Settings > Marketplace** and search for **FRITZ!Box Call Card**.
2. Click **Download** and confirm.
3. Reload the browser (in the app: pull down to refresh).
4. Edit a dashboard → **Add card** → search for **FRITZ!Box Call Card**. It starts with an example config.

<a href="https://my.home-assistant.io/redirect/marketplace_repository/?owner=matthiasnattke&repository=fritzbox-call-card&category=plugin"><img src="https://my.home-assistant.io/badges/marketplace_repository.svg" alt="Open your Home Assistant instance and open this repository in the Marketplace."></a>

> [!TIP]
> Updates then appear under **Settings > Updates**, next to the Home Assistant updates.

### 2. Manual installation

1. Download [`fritzbox-call-card.js`](https://github.com/matthiasnattke/fritzbox-call-card/raw/main/fritzbox-call-card.js) and, for languages other than English and German, [`fritzbox-call-card-lang.js`](https://github.com/matthiasnattke/fritzbox-call-card/raw/main/fritzbox-call-card-lang.js).
2. Copy both to the same folder, `<config>/www/`. Only the first one is added as a resource.
3. **Settings > Dashboards** → ⋮ → **Resources** → add `/local/fritzbox-call-card.js` as *JavaScript module*.
4. Reload the browser.

Requires the [FRITZ!Box call monitor integration](https://www.home-assistant.io/integrations/fritzbox_callmonitor/). The call list comes from the recorder history, so it starts with the first call after setup and reaches back as far as the recorder keeps history.

## Options

All common options can be set in the **visual editor**. From Home Assistant 2026.6 on, the card is also **suggested** when you add a card *by entity* and pick the sensor of the FRITZ!Box call monitor.

| Option | Description |
|---|---|
| `entity` | Call monitor sensor (required) |
| `title` | Card title |
| `max` | Number of calls in the list (default 15, compact 4) |
| `compact` | Smaller layout |
| `days` | How many days of history to read (default 10) |
| `quiet` | Do-not-disturb hours, e.g. `{from: 23, to: 7}` |
| `history` | More call monitor sensors whose calls are shown in the same list, e.g. a second phone book. A call reported by two monitors appears once |
| `phonebook` | Sensor with an attribute `book` that assigns names to numbers (see below) |
| `missed_flag` | `input_boolean` for missed calls (see below) |

```yaml
type: custom:fritzbox-call-card
entity: sensor.fritz_box_call_monitor_phone_book
max: 6
quiet: {from: 23, to: 7}
```

**No names shown?** The call monitor looks numbers up exactly as they are stored in the phone book. If your contacts are stored as `+49 …` but calls arrive as `0…`, add the prefixes in the integration options (*Settings → Devices & services → FRITZ!Box call monitor → Configure*), e.g. `+49, 0049`.

### Missed calls on all devices

Without `missed_flag`, every browser remembers on its own which missed calls you have seen. With a helper of the type *Toggle*, the note disappears on **all** devices as soon as somebody taps it. The card only switches the helper off; this automation switches it on:

```yaml
alias: Missed call
triggers:
  - trigger: state
    entity_id: sensor.fritz_box_call_monitor_phone_book
    from: ringing
    to: idle
actions:
  - action: input_boolean.turn_on
    target:
      entity_id: input_boolean.missed_call
```

You can use the same helper in the visibility settings of a card, so that it only appears after a missed call.

### Own phone book

If the call monitor does not know a name, the card can look it up in any sensor that has an attribute `book` with numbers and names, for example a template sensor:

```yaml
template:
  - sensor:
      - name: Phone names
        state: "ok"
        attributes:
          book: >
            {{ {'+49 30 123456': 'Anna Example', '030 654321': 'Dentist'} }}
```

The spelling of the numbers does not matter: `+49 30 …`, `0049 30 …` and `030 …` are the same number (according to the country set in Home Assistant). Anyone who can open the dashboard can also read this attribute.

## Deutsch

Laufender Anruf und Anrufliste aus dem FRITZ!Box-Anrufmonitor: klingelt, im Gespräch, wählt; Liste mit angenommen, angerufen, nicht erreicht und verpasst, Name aus dem Telefonbuch, Dauer und Zeit. Optional mit Hinweis auf die Klingelsperre, eigenem Telefonbuch (`phonebook`), weiteren Anrufmonitoren (`history`) und einem Schalter für verpasste Anrufe, der auf allen Geräten gilt (`missed_flag`).

## Accessibility and languages

- Everything that can be tapped also works with the keyboard (Tab, Enter, Space) and shows a visible focus.
- Drawings and fields have names for screen readers.
- Animations stop when the system asks for reduced motion.
- Text contrast is checked in the light and dark default theme (WCAG AA).
- Times follow your Home Assistant profile (12 or 24 hours).
- Texts are available in all 65 languages and variants Home Assistant offers. English and German are maintained by the author; the others were translated by an AI (Claude) and still need a native speaker's eye. **Something sounds odd? [Improving a translation](TRANSLATING.md) takes two minutes and no programming.**

## ☕ Support this project

I build these cards in my free time. If one of them makes your dashboard nicer, you are welcome to buy me a coffee – completely voluntary, and thank you!

<a href="https://buymeacoffee.com/couch"><img src="https://img.shields.io/badge/Buy%20me%20a%20coffee-FFDD00?style=for-the-badge&logo=buymeacoffee&logoColor=black" alt="Buy me a coffee"></a>

## License

MIT – see [LICENSE](LICENSE).
