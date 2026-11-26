let aktionaere = [];
let checkins = JSON.parse(localStorage.getItem("hv-checkins")) || [];

async function laedtRegister() {
    try {
        const antwort = await fetch("api/shareholders")
        if (!antwort.ok) {
            document.getElementById("fehler").textContent = `Aktienregister konnte nicht geladen werden (Status ${antwort.status})`
            return
        }
        aktionaere = await antwort.json()
        console.log(aktionaere)
        render(aktionaere);
        fuelleStadtFilter();
    }
    catch (fehler) {
        document.getElementById("fehler").textContent = "Server nicht erreichbar."
    }
}

function erstelleZelle(inhalt, klasse) {
    const td = document.createElement("td");
    td.textContent = inhalt;
    if (klasse) {
        td.classList.add(klasse)
    }
    return td;
}

function render(liste) {
    const bodyAktionaereTabelle = document.getElementById("body-aktionaere-tabelle");
    bodyAktionaereTabelle.replaceChildren();

    for (const aktionaer of liste) {
        const tr = document.createElement("tr");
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

        if (checkins.includes(aktionaer.id)) {
            tr.classList.add("anwesend")
            tr.append(erstelleZelle("✓ anwesend"))
        }
        else {
            const td = document.createElement("td");
            const button = document.createElement("button");
            button.textContent = "Einchecken";
            button.dataset.id = aktionaer.id;
            td.append(button);
            tr.append(td);
        }

        bodyAktionaereTabelle.append(tr);
    }

    const zaehler = document.getElementById("treffer-zaehler")

    if (liste.length === 0) {
        zaehler.textContent = "Kein Aktionär gefunden.";
    }
    else {
        zaehler.textContent = `${liste.length} von ${aktionaere.length} Aktionären`;
    }

    renderPraesenz();
}

function renderPraesenz() {
    const anwesende = aktionaere.filter(a => checkins.includes(a.id));
    const stimmenAnwesend = anwesende.reduce((zwischensumme, aktionaer) => zwischensumme + aktionaer.shares, 0);
    const stimmenGesamt = aktionaere.reduce((zwischensumme, aktionaer) => zwischensumme + aktionaer.shares, 0);
    const prozent = (stimmenAnwesend / (stimmenGesamt / 100));
    const praesenz = document.getElementById("praesenz");
    praesenz.textContent = `Anwesend: ${anwesende.length} von ${aktionaere.length} Aktionären · ${stimmenAnwesend.toLocaleString("de-DE")} von ${stimmenGesamt.toLocaleString("de-DE")} Stimmen (${prozent.toLocaleString("de-DE", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %)`
}

function fuelleStadtFilter() {
    const staedte = new Set();

    for (const aktionaer of aktionaere) {
        for (const anschrift of aktionaer.address) {
            staedte.add(anschrift.city);
        }
    }
    const staedteSortiert = [...staedte].sort((a, b) => a.localeCompare(b, "de"));

    const select = document.getElementById("stadt-filter");

    for (const stadt of staedteSortiert) {
        const option = document.createElement("option");
        option.textContent = stadt;
        option.value = stadt;
        select.append(option);
    }
}

const suchFeld = document.getElementById("suche")

suchFeld.addEventListener("input", () => {
    filtern();
});

const stadtFilter = document.getElementById("stadt-filter")

async function filtern() {
    const begriff = suchFeld.value.toLowerCase();
    const gewaehlteStadt = stadtFilter.value;
    document.getElementById("fehler").textContent = "";

    let stadtTreffer = aktionaere;
    if (gewaehlteStadt !== "") {
        try {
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

    const treffer = stadtTreffer.filter(a => a.name.toLowerCase().includes(begriff) || String(a.id) === begriff);
    render(treffer);
}

stadtFilter.addEventListener("change", () => {
    filtern();
})

const tbody = document.getElementById("body-aktionaere-tabelle");
tbody.addEventListener("click", (event) => {
    if (event.target.dataset.id === undefined) {
        return;
    }

    else {
        checkins.push(Number(event.target.dataset.id));
        localStorage.setItem("hv-checkins", JSON.stringify(checkins));
        filtern();
    }
})

laedtRegister();