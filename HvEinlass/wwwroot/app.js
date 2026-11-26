/**
 * HV-Einlass – AMAG Soft AG
 *
 * Lädt das Aktienregister von der Web-API, zeigt es als Tabelle an,
 * filtert nach Name/Nummer und Stadt, checkt Aktionäre ein
 * (Speicherung im localStorage) und berechnet die Präsenz.
 */

/**
 * Gesamtliste aller Aktionäre, einmal beim Start geladen.
 * Grundlage für Suche, Trefferzähler und Präsenz.
 * @type {Array<{id: number, name: string, type: string, shares: number,
 *   address: Array<{kind: string, street: string, pc: string, city: string}>}>}
 */
let aktionaere = [];

/**
 * Nummern der eingecheckten Aktionäre.
 * Wird aus dem localStorage gelesen; ist noch nichts gespeichert (null),
 * beginnt die Liste leer.
 * @type {number[]}
 */
let checkins = JSON.parse(localStorage.getItem("hv-checkins")) || [];

/**
 * Lädt alle Aktionäre von der Web-API, zeichnet die Tabelle
 * und füllt die Auswahlliste der Städte.
 * Bei einer Fehlerantwort erscheint eine Meldung mit Statuscode,
 * ist der Server nicht erreichbar, „Server nicht erreichbar.“
 * @returns {Promise<void>}
 */
async function laedtRegister() {
    try {
        const antwort = await fetch("api/shareholders")
        // Server hat geantwortet, aber mit Fehlerstatus (z. B. 404)
        if (!antwort.ok) {
            document.getElementById("fehler").textContent = `Aktienregister konnte nicht geladen werden (Status ${antwort.status})`
            return
        }
        aktionaere = await antwort.json()
        console.log(aktionaere)
        render(aktionaere);
        fuelleStadtFilter();
    }
    // Keine Antwort (Server aus, Netzwerkfehler): fetch wirft einen Fehler
    catch (fehler) {
        document.getElementById("fehler").textContent = "Server nicht erreichbar."
    }
}

/**
 * Erzeugt eine Tabellenzelle mit Text und optionaler CSS-Klasse.
 * @param {string|number} inhalt - Text der Zelle
 * @param {string} [klasse] - optionale CSS-Klasse, z. B. "zahl" für rechtsbündig
 * @returns {HTMLTableCellElement} die fertige Zelle
 */
function erstelleZelle(inhalt, klasse) {
    const td = document.createElement("td");
    td.textContent = inhalt;
    if (klasse) {
        td.classList.add(klasse)
    }
    return td;
}

/**
 * Zeichnet die Tabelle für die übergebene Liste neu,
 * aktualisiert den Trefferzähler und die Präsenz.
 * @param {typeof aktionaere} liste - anzuzeigende (ggf. gefilterte) Aktionäre
 */
function render(liste) {
    const bodyAktionaereTabelle = document.getElementById("body-aktionaere-tabelle");
    // alte Zeilen entfernen, sonst hängen die neuen darunter
    bodyAktionaereTabelle.replaceChildren();

    for (const aktionaer of liste) {
        const tr = document.createElement("tr");

        // Wohnort = Stadt der Hauptanschrift, weitere Anschriften als „(+n)“
        const hauptanschrift = aktionaer.address.find(a => a.kind === "Hauptanschrift")
        let wohnort = hauptanschrift.city;
        if (aktionaer.address.length > 1) {
            wohnort = `${hauptanschrift.city} (+${aktionaer.address.length - 1})`;
        }

        tr.append(erstelleZelle(aktionaer.id, "zahl"));
        tr.append(erstelleZelle(aktionaer.name));
        tr.append(erstelleZelle(aktionaer.type));
        tr.append(erstelleZelle(wohnort));
        tr.append(erstelleZelle(aktionaer.shares.toLocaleString("de-DE"), "zahl"));

        // Status-Spalte: anwesend markieren oder Button „Einchecken“ anzeigen
        if (checkins.includes(aktionaer.id)) {
            tr.classList.add("anwesend")
            tr.append(erstelleZelle("✓ anwesend"))
        }
        else {
            const td = document.createElement("td");
            const button = document.createElement("button");
            button.textContent = "Einchecken";
            // Nummer am Button, damit der Klick-Listener am tbody weiß, wer gemeint ist
            button.dataset.id = aktionaer.id;
            td.append(button);
            tr.append(td);
        }

        bodyAktionaereTabelle.append(tr);
    }

    // Trefferzähler
    const zaehler = document.getElementById("treffer-zaehler")

    if (liste.length === 0) {
        zaehler.textContent = "Kein Aktionär gefunden.";
    }
    else {
        zaehler.textContent = `${liste.length} von ${aktionaere.length} Aktionären`;
    }

    renderPraesenz();
}

/**
 * Berechnet die Präsenz über ALLE Aktionäre (unabhängig vom Filter)
 * und schreibt sie in den Präsenzbereich, z. B.
 * „Anwesend: 4 von 20 Aktionären · 43.000 von 100.000 Stimmen (43,0 %)“.
 */
function renderPraesenz() {
    const anwesende = aktionaere.filter(a => checkins.includes(a.id));
    // Aktien aufsummieren, Startwert 0
    const stimmenAnwesend = anwesende.reduce((zwischensumme, aktionaer) => zwischensumme + aktionaer.shares, 0);
    const stimmenGesamt = aktionaere.reduce((zwischensumme, aktionaer) => zwischensumme + aktionaer.shares, 0);
    const prozent = (stimmenAnwesend / (stimmenGesamt / 100));
    const praesenz = document.getElementById("praesenz");
    praesenz.textContent = `Anwesend: ${anwesende.length} von ${aktionaere.length} Aktionären · ${stimmenAnwesend.toLocaleString("de-DE")} von ${stimmenGesamt.toLocaleString("de-DE")} Stimmen (${prozent.toLocaleString("de-DE", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %)`
}

/**
 * Füllt die Auswahlliste „Stadt“ mit allen Städten aus allen Anschriften,
 * jede Stadt genau einmal (Set) und alphabetisch sortiert.
 * Die erste Option „Alle Städte“ aus dem HTML bleibt erhalten.
 */
function fuelleStadtFilter() {
    const staedte = new Set();

    for (const aktionaer of aktionaere) {
        for (const anschrift of aktionaer.address) {
            staedte.add(anschrift.city);
        }
    }
    // Set → Array, nach deutschen Regeln sortieren (Umlaute richtig einordnen)
    const staedteSortiert = [...staedte].sort((a, b) => a.localeCompare(b, "de"));

    const select = document.getElementById("stadt-filter");

    for (const stadt of staedteSortiert) {
        const option = document.createElement("option");
        option.textContent = stadt;
        option.value = stadt;
        select.append(option);
    }
}

/** Suchfeld für Name oder Aktionärsnummer. */
const suchFeld = document.getElementById("suche")

// Bei jeder Eingabe sofort neu filtern
suchFeld.addEventListener("input", () => {
    filtern();
});

/** Auswahlliste für den Stadtfilter. */
const stadtFilter = document.getElementById("stadt-filter")

/**
 * Wendet Suche und Stadtfilter gemeinsam an und zeichnet die Tabelle neu.
 * Die Stadt filtert der Server (GET /api/shareholders?city=…),
 * die Suche anschließend der Browser.
 * Bei „Alle Städte“ (leerer Wert) wird die Gesamtliste verwendet.
 * @returns {Promise<void>}
 */
async function filtern() {
    const begriff = suchFeld.value.toLowerCase();
    const gewaehlteStadt = stadtFilter.value;
    // alte Fehlermeldung entfernen
    document.getElementById("fehler").textContent = "";

    let stadtTreffer = aktionaere;
    if (gewaehlteStadt !== "") {
        try {
            // URLSearchParams kodiert Umlaute: Köln → K%C3%B6ln
            const params = new URLSearchParams({ city: gewaehlteStadt });
            const antwort = await fetch(`api/shareholders?${params}`);
            if (!antwort.ok) {
                document.getElementById("fehler").textContent = `Filtern fehlgeschlagen (Status ${antwort.status})`;
                return;
            }
            stadtTreffer = await antwort.json();
        } catch (fehler) {
            document.getElementById("fehler").textContent = "Server nicht erreichbar.";
            return;
        }
    }

    // Name enthält den Begriff ODER Nummer stimmt genau überein
    const treffer = stadtTreffer.filter(a => a.name.toLowerCase().includes(begriff) || String(a.id) === begriff);
    render(treffer);
}

// Bei Auswahl einer Stadt sofort neu filtern
stadtFilter.addEventListener("change", () => {
    filtern();
})

/**
 * Event Delegation: ein einziger Klick-Listener am tbody für alle Buttons.
 * Die Zeilen werden bei jedem render neu erzeugt, der tbody bleibt bestehen.
 */
const tbody = document.getElementById("body-aktionaere-tabelle");
tbody.addEventListener("click", (event) => {
    // Klick ohne data-id (z. B. auf einen Namen) ignorieren
    if (event.target.dataset.id === undefined) {
        return;
    }

    else {
        // dataset liefert Text, includes in render braucht eine Zahl
        checkins.push(Number(event.target.dataset.id));
        localStorage.setItem("hv-checkins", JSON.stringify(checkins));
        // neu zeichnen, aktuelle Filter bleiben erhalten
        filtern();
    }
})

// Start: Register laden
laedtRegister();
