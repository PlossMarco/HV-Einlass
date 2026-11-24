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
}

laedtRegister();