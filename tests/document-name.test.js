const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

function loadDefinition(file, options = {}) {
    let definition;
    const Ext = {
        define: (name, value) => { definition = value; },
        isEmpty: value => value == null || value === '' || (Array.isArray(value) && value.length === 0),
        app: { ViewController: class { } },
        util: { Format: { date: () => '2026-12-14' } },
        create: options.create,
        String: { htmlEncode: value => String(value).replace(/</g, '&lt;') },
        Msg: { alert: (title, message) => options.alerts.push(message) }
    };
    vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'), {
        Ext,
        console: { log() { }, error() { }, warn() { } },
        document: { activeElement: null },
        Tualo: { tualojs: { Format: { Renderer: { euroRenderer: String } } } },
        setTimeout,
        fetch: options.fetch
    });
    return definition;
}

function record(data) {
    return {
        data: { ...data },
        modified: {},
        get(name) { return this.data[name]; },
        set(name, value) {
            if (!this.isModified(name)) this.modified[name] = this.data[name];
            if (this.modified[name] === value) delete this.modified[name];
            this.data[name] = value;
            this.dirty = Object.keys(this.modified).length > 0;
        },
        isModified(name) { return Object.hasOwn(this.modified, name); },
        getData() { return { ...this.data }; },
        commit() { this.modified = {}; this.dirty = false; }
    };
}

function setup(rows, initial = {}, addresses = []) {
    const records = rows.map(record);
    const alerts = [];
    const requests = [];
    const addressRequests = [];
    const picker = {};
    const values = { reportType: 'angebot', canEditDocumentTitles: true, document_name_filter: null, ...initial };
    const source = { getRange: () => records };
    let predicate = () => true;
    let choices;
    const store = {
        addFilter(filter) { predicate = filter.filterFn; },
        getRange: () => records.filter(predicate),
        getModifiedRecords: () => records.filter(row => row.dirty),
        getData: () => ({ getSource: () => source, items: records.filter(predicate) })
    };
    const model = {
        get: name => values[name],
        set: (name, value) => { values[name] = value; },
        getStore(name) {
            if (name === 'data') return store;
            if (name === 'document_names') return { loadData(data) { choices = Array.from(data); } };
            return { getModifiedRecords: () => [], getRange: () => [] };
        }
    };
    const grid = {
        selection: [],
        getStore: () => store,
        getSelectionModel: () => ({
            getSelection: () => grid.selection,
            select: records => { grid.selection = Array.from(records); }
        })
    };
    const scope = {
        ...loadDefinition('src/js/lazy/v2/controller/Panel.js', {
            alerts,
            fetch: async url => {
                addressRequests.push(url);
                return { ok: true, json: async () => ({ success: true, addresses }) };
            },
            create: (type, config) => {
                picker.config = config;
                return {
                    show() {},
                    close() {},
                    down: () => ({ getSelection: () => record(config.items[1].store.data[picker.selection]) })
                };
            }
        }),
        ...loadDefinition('src/js/lazy/v2/mixins/StoreLoad.js'),
        ...loadDefinition('src/js/lazy/v2/mixins/DataChange.js'),
        ...loadDefinition('src/js/lazy/v2/mixins/Save.js', {
            alerts,
            fetch: async (url, request) => {
                requests.push(JSON.parse(request.body));
                return { ok: true, json: async () => ({ success: true }) };
            }
        }),
        getViewModel: () => model,
        getView: () => ({
            setLoading() {},
            getViewModel: () => model,
            getComponent: name => ({
                getComponent: () => name === 'westPanel' ? grid : { getStageElement: () => ({ contains: () => false }) }
            })
        }),
        prepareDocumentPositions() {},
        renderPreview() {},
        syncStore: async () => {}
    };
    scope.onDataStoreLoad(store, records, true);
    return { scope, records, values, store, choices, alerts, grid, requests, addressRequests, picker };
}

test('opens the routed title for the current report type and lets the user switch filters', () => {
    const { scope, values, store, choices } = setup([
        { id: 1, angebot_title: 'Andere', rechnung_title: 'Rechnung A' },
        { id: 2, angebot_title: 'Rechnung A', rechnung_title: 'Rechnung B' },
        { id: 3, angebot_title: 'Andere', rechnung_title: null }
    ], { reportType: 'rechnung', useTitle: 'Rechnung A' });
    assert.equal(values.document_name_filter, 'title:Rechnung A');
    assert.deepEqual(store.getRange().map(row => row.get('id')), [1]);
    scope.onSelectDocumentName(null, record(choices.find(choice => choice.name === 'Rechnung B')));
    assert.equal(values.document_name, 'Rechnung B');
    assert.deepEqual(store.getRange().map(row => row.get('id')), [2]);
});

test('defaults to null and empty titles, but waits for a choice if all positions have titles', () => {
    const titled = { id: 1, angebot_title: 'A' };
    const result = setup([titled, { id: 2, angebot_title: null }, { id: 3, angebot_title: '' }]);
    assert.equal(result.values.document_name_filter, 'untitled');
    assert.deepEqual(result.store.getRange().map(row => row.get('id')), [2, 3]);
    const namedOnly = setup([titled]);
    assert.equal(namedOnly.values.document_name_filter, null);
    assert.deepEqual(namedOnly.store.getRange(), []);
    assert.deepEqual(namedOnly.choices.map(choice => choice.name), ['Ohne Titel', 'A']);
});

test('assignment blocks existing names and leaves excluded and already titled positions untouched', async () => {
    const { scope, values, records, store, alerts, requests } = setup([
        { id: 1, use_in_offer: 1, angebot_title: null, rechnung_title: 'Rechnung' },
        { id: 2, use_in_offer: 0, angebot_title: '' },
        { id: 3, use_in_offer: 1, angebot_title: 'Alt' }
    ]);
    values.document_name = ' alt ';
    scope.onAssignDocumentTitle();
    assert.equal(records[0].get('angebot_title'), null);
    assert.match(alerts[0], /vergeben/);

    values.document_name = ' Neu ';
    scope.onAssignDocumentTitle();
    assert.deepEqual(records.map(row => row.get('angebot_title')), ['Neu', '', 'Alt']);
    assert.equal(values.document_name_filter, 'title:Neu');
    assert.deepEqual(store.getRange().map(row => row.get('id')), [1]);
    assert.equal(values.modifiedRows, 1);
    await scope.onSave();
    assert.deepEqual(requests, [[{ id: 1, use_in_offer: 1, angebot_title: 'Neu' }]]);
    assert.equal(values.document_name_filter, 'title:Neu');
    assert.deepEqual(store.getRange().map(row => row.get('id')), [1]);
});

test('clearing saves only the current title of selected rows, even after changing filters', async () => {
    const { scope, values, records, grid, store, requests } = setup([
        { id: 1, use_in_offer: 1, angebot_title: 'Alt', rechnung_title: 'Unverändert' },
        { id: 2, angebot_title: 'Alt' },
        { id: 3, angebot_title: 'Anders' }
    ], { useTitle: 'Alt' });
    grid.selection = [records[0], records[2]];
    scope.onClearDocumentTitle();
    assert.equal(values.document_name_filter, 'untitled');
    assert.deepEqual(store.getRange().map(row => row.get('id')), [1]);
    assert.deepEqual(records.map(row => row.get('angebot_title')), ['', 'Alt', 'Anders']);

    scope.setDocumentFilter(store, 'title:Anders');
    records[2].set('anzahl', 5);
    await scope.onSave();
    assert.deepEqual(requests, [[{ id: 3, anzahl: 5 }], [{ id: 1, use_in_offer: 1, angebot_title: '' }]]);
    scope.setDocumentFilter(store, 'untitled');
    assert.deepEqual(store.getRange().map(row => row.get('id')), [1]);
});

test('a released name can be reassigned before saving only when no other position still holds it', async () => {
    const { scope, values, records, grid, store, alerts, requests } = setup([
        { id: 1, use_in_offer: 1, angebot_title: 'Alt' },
        { id: 2, use_in_offer: 1, angebot_title: 'Alt' },
        { id: 3, use_in_offer: 1, angebot_title: '' }
    ], { useTitle: 'Alt' });
    grid.selection = [records[0]];
    scope.onClearDocumentTitle();
    assert.deepEqual(grid.selection, [records[0]]);
    values.document_name = 'Alt';
    scope.onAssignDocumentTitle();
    assert.match(alerts[0], /vergeben/);

    scope.setDocumentFilter(store, 'title:Alt');
    grid.selection = [records[1]];
    scope.onClearDocumentTitle();
    values.document_name = 'Alt';
    scope.onAssignDocumentTitle();
    assert.deepEqual(store.getRange().map(row => row.get('id')), [2]);
    assert.deepEqual(requests, []);

    await scope.onSave();
    assert.deepEqual(requests, [[{ id: 1, use_in_offer: 1, angebot_title: '' }]]);
    assert.deepEqual(records.map(row => row.get('angebot_title')), ['', 'Alt', '']);
});

test('a renamed selection saves directly without writing other untitled positions', async () => {
    const { scope, values, records, grid, requests } = setup([
        { id: 1, use_in_offer: 1, angebot_title: 'Alt' },
        { id: 2, use_in_offer: 1, angebot_title: null }
    ], { useTitle: 'Alt' });
    grid.selection = [records[0]];
    scope.onClearDocumentTitle();
    values.document_name = 'Neu';
    scope.onAssignDocumentTitle();
    assert.equal(values.document_name_filter, 'title:Neu');

    await scope.onSave();
    assert.deepEqual(requests, [[{ id: 1, use_in_offer: 1, angebot_title: 'Neu' }]]);
    assert.equal(records[1].get('angebot_title'), null);
});

test('clearing an unsaved assignment restores the original unset title', () => {
    const { scope, values, records, grid } = setup([{ id: 1, use_in_offer: 1, angebot_title: null }]);
    values.document_name = 'Neu';
    scope.onAssignDocumentTitle();
    grid.selection = records;
    scope.onClearDocumentTitle();
    assert.equal(records[0].get('angebot_title'), null);
    assert.equal(values.modifiedRows, 0);
});

test('saving active offer positions requires an assigned title even after switching filters', async () => {
    const { scope, values, records, alerts, requests } = setup([
        { id: 1, use_in_offer: 1, angebot_title: '' },
        { id: 2, use_in_offer: 1, angebot_title: 'Bestand' }
    ]);
    records[0].set('anzahl', 5);
    await scope.onSave();
    assert.match(alerts[0], /Dokumentnamen/);
    assert.deepEqual(requests, []);

    values.document_name = 'Neu';
    await scope.onSave();
    assert.match(alerts[1], /weisen Sie ihn/);
    assert.deepEqual(requests, []);

    scope.setDocumentFilter(scope.getViewModel().getStore('data'), 'title:Bestand');
    await scope.onSave();
    assert.match(alerts[2], /Dokumentnamen/);
    assert.deepEqual(requests, []);
    assert.equal(records[0].dirty, true);
});

test('chooses, saves and reloads an address snapshot only for the current titled document and report type', async () => {
    const standard = 'Standard\nHauptstraße 1',
        address = 'Filiale\nNebenstraße 2\n12345 Stadt',
        invoiceSnapshot = JSON.stringify({ recipient: 'K/42', address: 'Rechnungsanschrift' }),
        otherSnapshot = JSON.stringify({ recipient: 'K/42', address: 'Andere Anschrift' }),
        { scope, values, records, store, requests, addressRequests, picker } = setup([
            { id: 1, angebot_title: 'A', rechnung_address_snapshot: invoiceSnapshot },
            { id: 2, angebot_title: 'A' },
            { id: 3, angebot_title: 'B', angebot_address_snapshot: otherSnapshot }
        ], {
            useTitle: 'A',
            blgConfig: record({ adress_bezug: 'adressen' }),
            job: record({ kundennummer: 'K/42' }),
            address: standard
        }, [address]);
    assert.equal(scope.getDocumentAddress().address, standard);
    await scope.onChooseDocumentAddress();
    assert.deepEqual(addressRequests, ['./jobs/additional-address/angebot?recipient=K%2F42']);
    picker.selection = 1;
    picker.config.buttons.at(-1).handler();
    assert.equal(scope.getDocumentAddress().address, address);
    await scope.onSave();
    const snapshot = JSON.stringify({ recipient: 'K/42', address });
    assert.deepEqual(requests, [[
        { id: 1, angebot_address_snapshot: snapshot },
        { id: 2, angebot_address_snapshot: snapshot }
    ]]);
    assert.equal(records[0].get('rechnung_address_snapshot'), invoiceSnapshot);

    scope.setDocumentFilter(store, 'title:B');
    assert.equal(scope.getDocumentAddress().address, 'Andere Anschrift');
    scope.setDocumentFilter(store, 'title:A');
    const reopened = setup(records.map(row => row.getData()), { ...values, documentFilterReady: false }, []);
    assert.equal(reopened.scope.getDocumentAddress().address, address);
    await reopened.scope.onChooseDocumentAddress();
    assert.equal(reopened.picker.config.items[1].value, 1, 'keeps the saved choice after a change in the address book');
    reopened.picker.selection = 0;
    reopened.picker.config.buttons.at(-1).handler();
    await reopened.scope.onSave();
    assert.equal(reopened.scope.getDocumentAddress().address, standard);
    assert.deepEqual(reopened.requests, [[{ id: 1, angebot_address_snapshot: '' }, { id: 2, angebot_address_snapshot: '' }]]);
});

test('rejects a stored address for another recipient and discards it when removing the title', async () => {
    const { scope, values, records, grid, requests, alerts } = setup([
        { id: 1, use_in_offer: 1, rechnung_title: 'A', rechnung_address_snapshot: JSON.stringify({ recipient: 'old', address: 'Alte Anschrift' }) }
    ], {
        reportType: 'rechnung',
        useTitle: 'A',
        blgConfig: record({ adress_bezug: 'projekte' }),
        empfaenger: record({ referencenr: 'new' }),
        address: 'Standard'
    });

    assert.equal(scope.getDocumentAddress().address, 'Standard');
    await scope.saveReport();
    assert.match(alerts[0], /anderen Empfänger/);
    assert.deepEqual(requests, []);
    grid.selection = records;
    scope.onClearDocumentTitle();
    await scope.onSave();
    assert.equal(values.document_name_filter, 'untitled');
    assert.deepEqual(requests, [[{ id: 1, use_in_offer: 1, rechnung_title: '', rechnung_address_snapshot: '' }]]);
});

test('the generated report uses the chosen address without changing its recipient reference', () => {
    const address = 'Filiale\nNebenstraße 2',
        { scope } = setup([{
            id: 1,
            use_in_offer: 0,
            rechnung_title: 'A',
            rechnung_address_snapshot: JSON.stringify({ recipient: 'K/42', address })
        }], {
            reportType: 'rechnung',
            useTitle: 'A',
            blgConfig: record({ adress_bezug: 'projekte' }),
            empfaenger: record({ referencenr: 'K/42' }),
            customer: record({ zahlungsziel: 14 }),
            address: 'Standard',
            reportTemplate: {}
        }),
        reportMixin = loadDefinition('src/js/lazy/v2/mixins/Report.js'),
        report = reportMixin.getReport.call({ ...scope, gruppenPreise() {} }, true);
    assert.equal(report.address, address);
    assert.equal(report.referencenr, 'K/42');
    assert.equal(report.kundennummer, 'K/42');
});
