import json
import os
import re
from playwright.sync_api import sync_playwright, expect
url=os.environ['MAGRIT_TEST_URL']
with sync_playwright() as pw:
    channel = os.environ.get('MAGRIT_BROWSER', 'chromium')
    if channel == 'firefox':
        browser = pw.firefox.launch()
    elif channel == 'chromium':
        binary = os.environ.get('MAGRIT_CHROMIUM_BINARY')
        browser = pw.chromium.launch(executable_path=binary)
    else:
        browser = pw.chromium.launch(channel=channel)
    p=browser.new_page(locale='fr-FR',accept_downloads=True)
    p.set_default_timeout(12000)
    errors, failed, external=[],[],[]
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.on('response', lambda r: failed.append((r.status,r.url)) if r.status>=400 else None)
    p.on('request', lambda r: external.append((r.method,r.url)) if not r.url.startswith((url,'blob:','data:')) else None)
    p.goto(url, wait_until='domcontentloaded',timeout=90000)
    p.get_by_text('Analyse statistique multivariée',exact=True).first.click()
    if not p.get_by_role('button',name='Charger les données pédagogiques').is_visible():
        p.get_by_role('button',name=re.compile('Ouvrir.*analyse|Ouvrir.*multivari',re.I)).click()
    p.get_by_role('button',name='Charger les données pédagogiques').click()
    expect(p.get_by_role('status').filter(has_text='Eurostat')).to_be_visible(timeout=20000)
    for method in ['cluster','pca','cluster-pca','regression']:
        p.get_by_label('Méthode').select_option(method)
        name = p.get_by_placeholder('Nom facultatif')
        name.press('Control+a')
        name.press_sequentially('Test ' + method)
        expect(name).to_have_value('Test ' + method)
        if method=='cluster-pca':
            p.locator('.mv-form select').filter(has=p.locator('option',has_text='Test pca')).select_option(label='Test pca')
        p.get_by_role('button',name='Calculer et conserver l’analyse').click()
        expect(p.get_by_text('Test '+method,exact=True).first).to_be_visible(timeout=20000)
        expect(p.locator('.mv-chart svg').first).to_be_visible()
        print(method, 'OK', flush=True)
    for method, result in [('pca', 'CP1'), ('regression', 'residual')]:
        p.get_by_role('button', name=re.compile(f'^Test {method} ·')).click()
        p.get_by_label('Résultat à cartographier').select_option(result)
        p.get_by_role('button', name='Créer la carte native').click()
        expect(p.get_by_role('status').filter(has_text='Carte créée')).to_be_visible()
        p.get_by_role('button', name='Agrandir').click()
    for name, suffix in [
        ('CSV (individus)', '.csv'),
        ('HTML (rapport)', '.html'),
        ('SVG', '.svg'),
        ('PNG ×3', '.png'),
        ('Enregistrer le projet complet', '.mjson'),
    ]:
        with p.expect_download() as downloaded:
            p.get_by_role('button', name=name, exact=True).first.click()
        file = downloaded.value
        assert file.suggested_filename.endswith(suffix)
        assert file.path().stat().st_size > 0
        if suffix == '.mjson':
            project = json.loads(file.path().read_text())
            names = {layer['name'] for layer in project['layers']}
            assert any('CP1' in name for name in names), names
            assert any('residual' in name for name in names), names
        print('Export', file.suggested_filename, flush=True)
    local_project = browser.new_page(locale='fr-FR')
    local_project.on('pageerror', lambda e: errors.append(str(e)))
    local_project.on('request', lambda r: external.append((r.method, r.url))
                     if not r.url.startswith((url, 'blob:', 'data:')) else None)
    local_project.goto(url, wait_until='domcontentloaded')
    with local_project.expect_file_chooser() as chooser:
        local_project.get_by_role('button', name='Importer un projet Magrit').click()
    chooser.value.set_files(file.path())
    local_project.get_by_text('Analyse statistique multivariée', exact=True).first.click()
    local_project.get_by_role('button', name='Ouvrir les analyses statistiques').click()
    expect(local_project.get_by_role('button', name='Test regression · 22')).to_be_visible()
    print('Local MJSON import OK', flush=True)
    response = p.goto(url + '?reload=./stats-demo.mjson', wait_until='domcontentloaded')
    assert response and response.ok
    p.get_by_text('Analyse statistique multivariée', exact=True).first.click()
    p.get_by_role('button', name='Ouvrir les analyses statistiques').click()
    p.get_by_role('button', name='France · Régression multiple · 22').click()
    expect(p.get_by_role('button', name='CSV (individus)')).to_be_visible()
    english = browser.new_page(locale='en-US')
    english.on('pageerror', lambda e: errors.append(str(e)))
    english.goto(url, wait_until='domcontentloaded')
    expect(english.get_by_text('Multivariate statistical analysis', exact=True).first).to_be_visible()
    print('Page errors', errors, 'HTTP errors', failed, 'External requests', external)
    assert not errors and not failed and not external
