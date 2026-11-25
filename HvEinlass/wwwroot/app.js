let aktionaere = [];

async function laedtRegister() {
    const antwort = await fetch("data/shareholders.json")
    if (!antwort.ok) {
        document.getElementById("fehler").textContent = `Aktienregister konnte nicht geladen werden (Status ${antwort.status})`
        return
    }
    aktionaere = await antwort.json()
    console.log(aktionaere)
    render(aktionaere);
    fuelleStadtFilter();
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
        bodyAktionaereTabelle.append(tr);
    }

    const zaehler = document.getElementById("treffer-zaehler")

    if (liste.length === 0) {
        zaehler.textContent = "Kein Aktionär gefunden.";
    }
    else {
        zaehler.textContent = `${liste.length} von ${aktionaere.length} Aktionären`;
    }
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

function filtern() {
    const begriff = suchFeld.value.toLowerCase();
    const gewaehlteStadt = stadtFilter.value;

    const treffer = aktionaere.filter(a =>
        (a.name.toLowerCase().includes(begriff) || String(a.id) === begriff) && (gewaehlteStadt === "" || a.address.some(an => an.city === gewaehlteStadt))
    );
    render(treffer);
}

stadtFilter.addEventListener("change", () => {
    filtern();
})

laedtRegister();