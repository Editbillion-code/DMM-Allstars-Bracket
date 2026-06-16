let teams;
let tournament;

const picks = {};

async function loadData() {
    teams = await fetch("teams.json").then(r => r.json());
    tournament = await fetch("tournament.json").then(r => r.json());

    render();
}

function getSaved() {
    const saved = localStorage.getItem("dmm_predictions");

    if (saved) {
        Object.assign(picks, JSON.parse(saved));
    }
}

function save() {
    localStorage.setItem(
        "dmm_predictions",
        JSON.stringify(picks)
    );
}

function findMatch(id) {
    const allMatches = [
        ...tournament.group_a.matches,
        ...tournament.group_b.matches,
        tournament.final
    ];

    return allMatches.find(m => m.id === id);
}

function getGauntletWinner(matchId, leftTeam, rightTeam) {

    const matchPicks = picks[matchId];

    if (!matchPicks) return null;

    let leftIndex = 0;
    let rightIndex = 0;

    for (let fight = 0; fight < 50; fight++) {

        if (leftIndex >= leftTeam.players.length) {
            return "right";
        }

        if (rightIndex >= rightTeam.players.length) {
            return "left";
        }

        const result = matchPicks[fight];

        if (!result) {
            return null;
        }

        if (result === "left") {
            rightIndex++;
        } else {
            leftIndex++;
        }
    }

    return null;
}

function resolveTeam(teamKey) {

    if (!teamKey.startsWith("winner_")) {
        return teamKey;
    }

    const matchId = teamKey.replace("winner_", "");
    const match = findMatch(matchId);

    if (!match) {
        return null;
    }

    const leftKey = resolveTeam(match.team1);
    const rightKey = resolveTeam(match.team2);

    if (!leftKey || !rightKey) {
        return null;
    }

    const leftTeam = teams[leftKey];
    const rightTeam = teams[rightKey];

    const winnerSide = getGauntletWinner(
        matchId,
        leftTeam,
        rightTeam
    );

    if (!winnerSide) {
        return null;
    }

    return winnerSide === "left"
        ? leftKey
        : rightKey;
}

function createMatch(match) {

    const leftKey = resolveTeam(match.team1);
    const rightKey = resolveTeam(match.team2);

    const div = document.createElement("div");
    div.className = "match";

    if (!leftKey || !rightKey) {

        div.innerHTML = `
            <div class="match-title">
                Waiting for previous result...
            </div>
        `;

        return div;
    }

    const leftTeam = teams[leftKey];
    const rightTeam = teams[rightKey];

    div.innerHTML = `
        <div class="match-title">
            ${leftTeam.name}
            vs
            ${rightTeam.name}
        </div>
    `;

    if (!picks[match.id]) {
        picks[match.id] = {};
    }

    const matchPicks = picks[match.id];

    let leftIndex = 0;
    let rightIndex = 0;

    for (let fight = 0; fight < 50; fight++) {

        if (
            leftIndex >= leftTeam.players.length ||
            rightIndex >= rightTeam.players.length
        ) {
            break;
        }

        const leftPlayer =
            leftTeam.players[leftIndex];

        const rightPlayer =
            rightTeam.players[rightIndex];

        const row = document.createElement("div");
        row.className = "player-row";

        const left = document.createElement("div");
        left.className = "player";

        const right = document.createElement("div");
        right.className = "player";

        left.textContent = leftPlayer;
        right.textContent = rightPlayer;

        if (matchPicks[fight] === "left") {
            left.classList.add("winner");
        }

        if (matchPicks[fight] === "right") {
            right.classList.add("winner");
        }

        left.onclick = () => {

            picks[match.id][fight] = "left";

            save();
            render();
        };

        right.onclick = () => {

            picks[match.id][fight] = "right";

            save();
            render();
        };

        row.appendChild(left);
        row.appendChild(right);

        div.appendChild(row);

        const result = matchPicks[fight];

        if (!result) {
            break;
        }

        if (result === "left") {
            rightIndex++;
        } else {
            leftIndex++;
        }
    }

    const winnerSide = getGauntletWinner(
        match.id,
        leftTeam,
        rightTeam
    );

    if (winnerSide) {

        const winnerDiv = document.createElement("div");

        winnerDiv.className = "team-winner";

        winnerDiv.textContent =
            "Winner: " +
            (
                winnerSide === "left"
                    ? leftTeam.name
                    : rightTeam.name
            );

        div.appendChild(winnerDiv);
    }

    return div;
}

function render() {

    const root = document.getElementById("bracket");

    root.innerHTML = "";

    const groupA = document.createElement("div");
    groupA.className = "stage";

    groupA.innerHTML = "<h2>Group A</h2>";

    tournament.group_a.matches.forEach(match => {
        groupA.appendChild(
            createMatch(match)
        );
    });

    root.appendChild(groupA);

    const groupB = document.createElement("div");
    groupB.className = "stage";

    groupB.innerHTML = "<h2>Group B</h2>";

    tournament.group_b.matches.forEach(match => {
        groupB.appendChild(
            createMatch(match)
        );
    });

    root.appendChild(groupB);

    const finalStage = document.createElement("div");
    finalStage.className = "stage";

    finalStage.innerHTML =
        "<h2>Grand Final</h2>";

    finalStage.appendChild(
        createMatch(tournament.final)
    );

    root.appendChild(finalStage);
}

document.addEventListener("DOMContentLoaded", () => {

    const resetBtn =
        document.getElementById("reset-btn");

    if (resetBtn) {

        resetBtn.addEventListener("click", () => {

            const confirmed = confirm(
                "Reset all predictions?"
            );

            if (!confirmed) {
                return;
            }

            localStorage.removeItem(
                "dmm_predictions"
            );

            Object.keys(picks).forEach(key => {
                delete picks[key];
            });

            render();
        });

    }

    getSaved();
    loadData();

});