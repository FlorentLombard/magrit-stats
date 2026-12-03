import csv
import json
import os

from playwright.sync_api import expect, sync_playwright


URL = os.environ["MAGRIT_TEST_URL"]
SOURCE = "France métropolitaine · régions NUTS 2"
PREDICTORS = ["POP_65P_RT_2023", "HIGH_EDU_2023", "UNEMP_25P_2023", "INC_PPS_2021"]


def open_analysis(page, label):
    layer = page.locator(".layer-manager-item").filter(has=page.get_by_text(SOURCE, exact=True))
    choice = layer.get_by_role("button", name="Choix d'une fonctionnalité de représentation ou d'analyse")
    if not choice.is_visible():
        page.get_by_text("Gestion des couches", exact=True).click()
    choice.click()
    page.get_by_text("Exploration", exact=True).click()
    page.get_by_role("button", name=label, exact=True).click()
    expect(page.locator(".mv-panel")).to_be_visible()


def run_analysis(page, name, predictors=PREDICTORS):
    for predictor in predictors:
        page.locator(".mv-form").get_by_role("checkbox", name=predictor, exact=True).check()
    field = page.get_by_placeholder("Nom facultatif")
    field.press("Control+a")
    field.press_sequentially(name)
    page.get_by_role("button", name="Calculer et conserver l’analyse").click()
    expect(page.locator(".mv-results").get_by_role("heading", name=name, exact=True)).to_be_visible(timeout=20000)


def download_from(page, name):
    with page.expect_download() as downloaded:
        page.get_by_role("button", name=name, exact=True).first.click()
    result = downloaded.value
    assert result.path().stat().st_size > 0
    return result


with sync_playwright() as pw:
    channel = os.environ.get("MAGRIT_BROWSER", "chromium")
    if channel == "firefox":
        browser = pw.firefox.launch()
    elif channel == "chromium":
        browser = pw.chromium.launch(executable_path=os.environ.get("MAGRIT_CHROMIUM_BINARY"))
    else:
        browser = pw.chromium.launch(channel=channel)
    page = browser.new_page(locale="fr-FR", accept_downloads=True)
    page.set_default_timeout(12000)
    errors, failures, external = [], [], []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("response", lambda response: failures.append(response.url) if response.status >= 400 else None)
    page.on("request", lambda request: external.append(request.url) if not request.url.startswith((URL, "blob:", "data:")) else None)
    response = page.goto(URL, wait_until="domcontentloaded", timeout=90000)
    assert response and response.ok

    project = page.request.get(URL + "stats-demo.mjson").json()
    source = next(layer for layer in project["layers"] if layer["name"] == SOURCE)
    future = {key: next(feature["properties"][key] for feature in source["data"]["features"]) for key in PREDICTORS}
    project["tables"].append({
        "id": "Table-prediction-fixture",
        "name": "Données futures",
        "fields": [field for field in source["fields"] if field["name"] in PREDICTORS],
        "data": [future, {**future, PREDICTORS[0]: None}],
    })
    project["layers"].append({
        **source,
        "id": "Layer-prediction-fixture",
        "name": "Couche future",
        "visible": False,
        "fields": [field for field in source["fields"] if field["name"] in PREDICTORS],
        "multivariate": [],
        "data": {"type": "FeatureCollection", "features": [
            {**source["data"]["features"][0], "properties": future},
        ]},
    })
    with page.expect_file_chooser() as chooser:
        page.get_by_role("button", name="Importer un projet Magrit").click()
    chooser.value.set_files({
        "name": "stats-demo.mjson",
        "mimeType": "application/json",
        "buffer": json.dumps(project).encode("utf-8"),
    })

    expect(page.get_by_text("Analyse statistique multivariée", exact=True)).to_have_count(0)
    open_analysis(page, "Analyse en composantes principales (ACP)")
    run_analysis(page, "Recette ACP")
    expect(page.get_by_role("heading", name="Cercle des corrélations")).to_be_visible()
    expect(page.get_by_role("heading", name="Variance expliquée et cumulée")).to_be_visible()
    page.get_by_label("Résultat à cartographier").select_option("CP1")
    page.get_by_role("button", name="Créer la carte").click()
    expect(page.get_by_role("status").filter(has_text="Carte créée")).to_be_visible()
    page.get_by_role("button", name="Fermer", exact=True).click()
    print("PCA and score map OK", flush=True)

    cluster = "Classification ascendante hiérarchique (CAH)"
    open_analysis(page, cluster)
    run_analysis(page, "Recette CAH")
    results = page.locator(".mv-results")
    results.get_by_role("spinbutton", name="Nombre de classes").fill("3")
    results.get_by_role("spinbutton", name="Nombre de classes").press("Tab")
    expect(results.locator("tbody tr")).to_have_count(3)
    expect(results.locator(".mv-dendrogram svg")).to_be_visible()
    profile = results.locator("tbody tr").first.locator("td").nth(2)
    normalized = profile.inner_text()
    results.get_by_role("checkbox", name="Normaliser les profils (écarts-types)").uncheck()
    expect(profile).not_to_have_text(normalized)
    expect(results.get_by_role("heading", name="Graphique des profils de classes")).to_be_visible()
    results.get_by_label("Variable du graphique").select_option(label="HIGH_EDU_2023")
    page.get_by_role("button", name="Créer la carte des classes").click()
    expect(page.get_by_role("button", name="Agrandir")).to_be_visible()
    page.get_by_role("button", name="Agrandir").click()
    page.get_by_label("Source de la CAH").select_option("cluster-pca")
    page.locator(".mv-form select").filter(has=page.locator("option", has_text="Recette ACP")).select_option(label="Recette ACP")
    run_analysis(page, "Recette CAH sur ACP", predictors=[])
    page.get_by_role("button", name="Fermer", exact=True).click()
    print("Direct HAC, interactive cut, profiles and PCA-based HAC OK", flush=True)

    open_analysis(page, "Régression linéaire multiple")
    page.get_by_label("Variable à expliquer (Y)").select_option("LIFE_EXP_2022")
    run_analysis(page, "Recette régression")
    expect(page.get_by_role("heading", name="Observé et prédit · validation")).to_be_visible()
    for metric in ("R²", "MAE", "RMSE", "Biais"):
        expect(page.get_by_role("columnheader", name=metric, exact=True).first).to_be_visible()
    validated = download_from(page, "Exporter la validation (CSV)")
    with validated.path().open(encoding="utf-8-sig", newline="") as file:
        rows = list(csv.DictReader(file))
    assert len(rows) == 6
    assert all(abs(float(row["observed"]) - float(row["predicted"]) - float(row["residual"])) < 1e-10 for row in rows)
    page.get_by_role("button", name="Cartographier les résidus de validation").click()
    expect(page.get_by_role("button", name="Agrandir")).to_be_visible()
    page.get_by_role("button", name="Agrandir").click()

    page.get_by_label("Représentation des résidus").select_option("proportionalSymbols")
    page.get_by_role("button", name="Cartographier les résidus de validation").click()
    expect(page.get_by_role("button", name="Agrandir")).to_be_visible()
    page.get_by_role("button", name="Agrandir").click()

    page.get_by_label("Données à prédire").select_option(label="Données futures")
    predictions = download_from(page, "Exporter les prédictions (CSV)")
    with predictions.path().open(encoding="utf-8-sig", newline="") as file:
        rows = list(csv.DictReader(file))
    assert len(rows) == 2 and rows[0]["prediction"] and not rows[1]["prediction"]
    page.get_by_label("Données à prédire").select_option(label="Couche future")
    page.get_by_role("button", name="Cartographier les prédictions").click()
    expect(page.get_by_role("button", name="Agrandir")).to_be_visible()
    page.get_by_role("button", name="Agrandir").click()
    for name, suffix in [("HTML (rapport)", ".html"), ("CSV (individus)", ".csv"), ("SVG", ".svg"), ("PNG ×3", ".png")]:
        assert download_from(page, name).suggested_filename.endswith(suffix)
    saved = download_from(page, "Enregistrer le projet complet")
    result = json.loads(saved.path().read_text(encoding="utf-8"))
    assert {layer["representationType"] for layer in result["layers"] if "Résidus de validation" in layer["name"]} == {
        "choropleth", "proportionalSymbols",
    }
    assert any(layer["name"] == "Recette CAH · Classes" and layer["representationType"] == "categoricalChoropleth"
               for layer in result["layers"])
    assert any("Couche future · Prédiction" in layer["name"] for layer in result["layers"])
    print("Held-out regression, residual map, prediction and exports OK", flush=True)
    print("Page errors", errors, "HTTP errors", failures, "External requests", external)
    assert not errors and not failures and not external
