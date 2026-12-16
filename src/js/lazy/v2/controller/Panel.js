Ext.define('Tualo.jobs.lazy.v2.controller.Panel', {
    extend: 'Ext.app.ViewController',
    alias: 'controller.tualo_jobs_panel_v2',
    mixins: [

        'Tualo.jobs.lazy.v2.mixins.Report',
        'Tualo.jobs.lazy.v2.mixins.Save',
        'Tualo.jobs.lazy.v2.mixins.StoreLoad',
        'Tualo.jobs.lazy.v2.mixins.DataChange',
        'Tualo.jobs.lazy.v2.mixins.PrepareText',
        'Tualo.jobs.lazy.v2.mixins.CreateTemplateData',
        'Tualo.jobs.lazy.v2.mixins.GruppenPreise',
        'Tualo.jobs.lazy.v2.mixins.PreviewEditor',
        'Tualo.jobs.lazy.v2.mixins.GridOperations',
        'Tualo.jobs.lazy.v2.mixins.Frame',
        'Tualo.jobs.lazy.v2.mixins.Headline',
        'Tualo.jobs.lazy.v2.mixins.TemplateMenu'

    ],

    onReload: function () {
        console.log('Panel.onReload');

        let model = this.getViewModel(),
            store = model.getStore('data'),
            modifiedRecords = this.getChangedCalculationPositions(store);

        if (modifiedRecords.length > 0) {
            Ext.Msg.confirm('Änderungen', 'Es gibt ungespeicherte Änderungen. Ohne Speichern fortfahren?', (btn) => {
                if (btn === 'yes') {
                    store.load();
                }
            });
            return;
        } else {
            store.load();
        }


    },
    canSaveReport: async function () {
        console.log('Panel.canSaveReport');
        let model = this.getViewModel();
        if (Ext.isEmpty(model)) {
            console.error('Panel.canSaveReport: ViewModel is empty');
            return false;
        }
        let response = await fetch('./jobs/cansave/' + model.get('reportType'));
        let result = await response.json();
        if (Ext.isEmpty(model)) {
            console.warn('Panel.canSaveReport: ViewModel is empty');
            return false;
        }
        if (model.isDestroyed) return false;
        model.set('canSaveReport', result.success);
        return result.success;
    },

    checkCanCreateReport: async function () {
        console.log('Panel.checkCanCreateReport');
        let me = this,
            model = me.getViewModel();
        try {
            let response = await fetch('./jobs/cancreatereport/' + model.get('reportType') + '/' + model.get('jobid'));
            let result = await response.json();

            me.canCreateReportResult = result;
            model.set('canCreateReport', result.success == true);
            me.updateCanCreateReportBanner();
            return result.success == true;
        } catch (e) {
            console.error('Panel.checkCanCreateReport', e);
            model.set('canCreateReport', true);
            me.canCreateReportResult = {
                success: true,
                warnings: ['Die Voraussetzungen für die Belegerstellung konnten nicht geprüft werden.'],
                errors: []
            };
            me.updateCanCreateReportBanner();
            return true;
        }
    },

    updateCanCreateReportBanner: function () {
        let result = this.canCreateReportResult;
        if (!result) return;

        let banner = this.getView().getComponent('previewOuterFrame').getDockedComponent('canCreateReportBanner'),
            warnings = Ext.isArray(result.warnings) ? result.warnings.slice() : [],
            errors = Ext.isArray(result.errors) ? result.errors : [],
            color = '#2e7d32',
            icon = 'fa-solid fa-circle-check',
            lines = [];

        if (this.hasPricePrecisionWarning) {
            warnings.push('Ein Einzelpreis kann mit fünf Nachkommastellen nicht exakt gespeichert werden. Beim Erstellen des Belegs geht Genauigkeit verloren.');
        }
        if (errors.length > 0) {
            color = '#c62828';
            icon = 'fa-solid fa-circle-exclamation';
        } else if (result.hasWarnings == true || warnings.length > 0) {
            color = '#ef6c00';
            icon = 'fa-solid fa-triangle-exclamation';
        }
        errors.forEach((msg) => lines.push(Ext.String.htmlEncode(msg)));
        warnings.forEach((msg) => lines.push(Ext.String.htmlEncode(msg)));
        if (lines.length === 0) {
            lines.push(Ext.String.htmlEncode(result.msg || 'Der Beleg kann erstellt werden.'));
        }
        banner.setStyle('background-color', color);
        banner.setHtml('<i class="' + icon + '"></i> ' + lines.join('<br>'));
        banner.show();
    },

    onSelectDocumentName: function (field, record) {
        const store = this.getViewModel().getStore('data');
        this.setDocumentFilter(store, record.get('key'));
        this.prepareDocumentPositions(store.getRange());
    },

    onAssignDocumentTitle: function () {
        const model = this.getViewModel(),
            store = model.getStore('data'),
            title = (model.get('document_name') || '').trim(),
            titleField = this.getDocumentTitleField(),
            grid = this.getView().getComponent('westPanel').getComponent('calculationGrid'),
            selected = new Set(grid.getSelectionModel().getSelection()),
            positions = store.getRange().filter(record =>
                record.get('use_in_offer') == 1 && (!selected.size || selected.has(record))
            );

        if (!model.get('canEditDocumentTitles') || model.get('document_name_filter') !== 'untitled') {
            Ext.Msg.alert('Dokumenttitel', 'Titel können nur in der Ansicht „Ohne Titel“ zugewiesen werden.');
        } else if (!title || title.length > 30) {
            Ext.Msg.alert('Dokumenttitel', 'Bitte geben Sie einen Titel mit 1 bis 30 Zeichen ein.');
        } else if (!positions.length) {
            Ext.Msg.alert('Dokumenttitel', 'Bitte aktivieren Sie mindestens eine Position für den Beleg.');
        } else if (positions.some(record => this.getPositionDocumentTitle(record)) ||
            this.getAllCalculationPositions(store).some(record =>
                this.getPositionDocumentTitle(record).trim().localeCompare(title, 'de', { sensitivity: 'base' }) === 0
            )) {
            Ext.Msg.alert('Dokumenttitel', 'Der Titel ist vergeben. Entfernen Sie zuerst alle bestehenden Zuordnungen oder verwenden Sie einen neuen Titel.');
        } else {
            positions.forEach(record => {
                this.clearDocumentAddressSnapshot(record);
                record.set(titleField, title);
            });
            this.refreshDocumentFilter(store, 'title:' + title);
            this.onDataDataChanged();
        }
    },

    onClearDocumentTitle: function () {
        const model = this.getViewModel(),
            grid = this.getView().getComponent('westPanel').getComponent('calculationGrid'),
            store = grid.getStore(),
            selectionModel = grid.getSelectionModel(),
            titleField = this.getDocumentTitleField(),
            title = model.get('document_name'),
            visible = new Set(store.getRange()),
            selection = selectionModel.getSelection().filter(record =>
                visible.has(record) && this.getPositionDocumentTitle(record) === title
            );

        if (!model.get('canEditDocumentTitles') || !model.get('documentFilterIsNamed') || !selection.length) {
            Ext.Msg.alert('Dokumenttitel', 'Bitte markieren Sie die Positionen, deren Titel entfernt werden soll.');
            return;
        }
        selection.forEach(record => {
            const undoAssignment = record.isModified(titleField) && !this.getPositionDocumentTitle(record, true);
            this.clearDocumentAddressSnapshot(record);
            record.set(titleField, undoAssignment ? record.modified[titleField] : '');
        });
        this.refreshDocumentFilter(store, 'untitled');
        const remainingVisible = new Set(store.getRange());
        selectionModel.select(selection.filter(record => remainingVisible.has(record)));
        this.onDataDataChanged();
    },

    getDocumentRecipient: function () {
        const model = this.getViewModel(),
            recipient = model.get('blgConfig')?.get('adress_bezug') === 'adressen'
                ? model.get('job')?.get('kundennummer')
                : model.get('empfaenger')?.get('referencenr');
        return recipient == null ? '' : String(recipient);
    },

    getDocumentAddress: function () {
        const model = this.getViewModel(),
            standard = model.get('address'),
            title = model.get('document_name');
        if (!model.get('canEditDocumentTitles') || !model.get('documentFilterIsNamed') || !title) {
            return { address: standard, valid: true };
        }

        const field = this.getDocumentAddressField(),
            positions = this.getDocumentPositions(model.getStore('data'), title),
            snapshots = new Set(positions.map(record => record.get(field) || ''));
        if (!snapshots.size || (snapshots.size === 1 && snapshots.has(''))) {
            return { address: standard, valid: true };
        }
        if (snapshots.size === 1) {
            try {
                const snapshot = JSON.parse(snapshots.values().next().value);
                if (snapshot?.recipient === this.getDocumentRecipient() &&
                    typeof snapshot.address === 'string' && snapshot.address.trim()) {
                    return { address: snapshot.address, override: snapshot.address, valid: true };
                }
            } catch (error) {
                console.error('Ungültige gespeicherte Dokumentanschrift', error.name);
            }
        }
        return { address: standard, valid: false };
    },

    clearDocumentAddressSnapshot: function (record) {
        const field = this.getDocumentAddressField();
        if (record.get(field)) {
            const undoAssignment = record.isModified(field) && !record.modified[field];
            record.set(field, undoAssignment ? record.modified[field] : '');
        }
    },

    onChooseDocumentAddress: async function () {
        const model = this.getViewModel(),
            view = this.getView(),
            type = model.get('reportType'),
            title = model.get('document_name'),
            recipient = this.getDocumentRecipient(),
            store = model.getStore('data');
        if (!model.get('canEditDocumentTitles') || !model.get('documentFilterIsNamed') ||
            !recipient || !this.getDocumentPositions(store, title).length) {
            Ext.Msg.alert('Beleganschrift', 'Wählen Sie ein Dokument mit Positionen und einem Empfänger aus.');
            return;
        }

        let addresses = [],
            errorMessage = '';
        view.setLoading('Anschriften werden geladen...');
        try {
            const response = await fetch('./jobs/additional-address/' + encodeURIComponent(type) +
                '?recipient=' + encodeURIComponent(recipient)),
                data = await response.json();
            if (!response.ok || data.success !== true || !Array.isArray(data.addresses)) {
                throw new Error(data.msg || 'Die abweichenden Anschriften konnten nicht geladen werden.');
            }
            addresses = data.addresses.filter(address => typeof address === 'string' && address.trim());
        } catch (error) {
            console.error('Abweichende Anschriften konnten nicht geladen werden', error);
            errorMessage = error.message || 'Die abweichenden Anschriften konnten nicht geladen werden.';
        } finally {
            if (!view.destroyed) view.setLoading(false);
        }
        if (view.destroyed) return;

        const current = this.getDocumentAddress(),
            options = [{ id: 0, label: 'Standardanschrift', address: '' }];
        if (current.override && !addresses.includes(current.override)) {
            addresses.push(current.override);
        }
        addresses.forEach((address, index) => {
            options.push({ id: index + 1, label: address.trim().split(/\s*\n\s*/).join(', '), address });
        });
        const selected = addresses.indexOf(current.override);
        const win = Ext.create('Ext.window.Window', {
            title: 'Beleganschrift wählen',
            modal: true,
            width: 580,
            bodyPadding: 15,
            layout: 'anchor',
            items: [{
                xtype: 'component',
                hidden: current.valid && !errorMessage && addresses.length > 0,
                html: Ext.String.htmlEncode(errorMessage || (current.valid
                    ? 'Für diesen Empfänger sind keine abweichenden Anschriften hinterlegt.'
                    : 'Die gespeicherte Beleganschrift muss neu gewählt werden.'))
            }, {
                xtype: 'combobox',
                itemId: 'documentAddress',
                anchor: '100%',
                fieldLabel: 'Anschrift',
                queryMode: 'local',
                editable: false,
                forceSelection: true,
                valueField: 'id',
                displayField: 'label',
                value: selected >= 0 ? selected + 1 : current.valid ? 0 : null,
                store: { fields: ['id', 'label', 'address'], data: options },
                listConfig: { getInnerTpl: () => '{label:htmlEncode}' }
            }],
            buttons: ['->', {
                text: 'Abbrechen',
                handler: () => win.close()
            }, {
                text: 'Übernehmen',
                handler: () => {
                    const combo = win.down('#documentAddress'),
                        selection = combo.getSelection();
                    if (!selection) {
                        combo.markInvalid('Bitte wählen Sie eine Anschrift aus.');
                        return;
                    }
                    const address = selection.get('address'),
                        field = this.getDocumentAddressField(),
                        positions = this.getDocumentPositions(store, title);
                    if (!positions.length || model.get('document_name') !== title || this.getDocumentRecipient() !== recipient) {
                        Ext.Msg.alert('Beleganschrift', 'Dokument oder Empfänger haben sich geändert. Bitte öffnen Sie die Auswahl erneut.');
                        win.close();
                        return;
                    }
                    const snapshot = address ? JSON.stringify({ recipient, address }) : '';
                    positions.forEach(record => {
                        if (snapshot) record.set(field, snapshot);
                        else this.clearDocumentAddressSnapshot(record);
                    });
                    win.close();
                    this.onDataDataChanged();
                }
            }]
        });
        win.show();
    },

    loadStore: function (store) {
        return new Promise((resolve, reject) => {
            if (!store) {
                console.error('loadStore: Store is empty');
                reject(new Error('Store is empty'));
                return;
            }
            console.log('loadStore', 'Loading store:', store);
            store.load({
                callback: (records, operation, success) => {
                    if (success) {
                        console.log('loadStore', 'success:', store.type, store);
                        resolve(records);
                    } else {
                        console.error('loadStore', 'failure:', store.type, store);

                        reject(operation.getError() || new Error('Store konnte nicht geladen werden'));
                    }
                }
            });
        });
    },

    syncStore: function (store) {
        return new Promise((resolve, reject) => {
            console.log('syncStore', 'Syncing store:', store.type, store);
            if (store.needsSync) {
                store.sync({
                    callback: function (batch, options) {
                        if (batch.hasException()) {
                            let exceptions = batch.getExceptions();
                            exceptions.forEach(exception => {
                                Ext.toast({
                                    html: 'Fehler beim Synchronisieren: ' + exception.getError(),
                                    title: 'Fehler',
                                    width: 400,
                                    align: 't'
                                });
                                console.error('syncStore', 'exception:', exception);
                            });
                            console.error('syncStore', 'callback failure:', store.type, store);
                            reject(new Error('Store konnte nicht synchronisiert werden'));
                        } else {

                            console.log('syncStore', 'callback success:', store.type, store);
                            resolve();
                        }
                    },
                    success: function () {
                        console.log('syncStore', 'success:', store.type, store);
                        resolve();
                    },
                    failure: function (batch, options) {
                        console.log('syncStore', 'failure:', store.type, store);
                        reject(new Error('Store konnte nicht synchronisiert werden'));
                    }
                });
            } else {
                resolve();
            }
        });
    },

    onBoxReady: function () {
        let me = this,
            view = me.getView(),
            model = me.getViewModel(),
            dataStore = model.getStore('data');
        console.log('Tualo.jobs.lazy.v2.controller.Panel', 'onBoxReady');
        me.showRealAmountColumns();
        me.fetchInformation();
    },

    showRealAmountColumns: function () {
        console.log('Panel.showRealAmountColumns');
        let model = this.getViewModel();
        window.c = this;
        if (model.get('reportType') === 'rechnung') {
            let grid = this.getView().getComponent('westPanel').getComponent('calculationGrid');
            try {
                grid.columns.forEach(column => {
                    console.log('Panel.showRealAmountColumns.columns.forEach');
                    if (column.dataIndex === 'use_real_amount' || column.dataIndex === 'ist_anzahl') {
                        column.setVisible(true);
                    }
                });
            } catch (e) {
                console.error(e);
            }

        } else {
            let grid = this.getView().getComponent('westPanel').getComponent('calculationGrid');
            try {
                grid.columns.forEach(column => {
                    console.log('Panel.showRealAmountColumns.columns.forEach');
                    if (column.dataIndex === 'use_real_amount' || column.dataIndex === 'ist_anzahl') {
                        column.setVisible(false);
                    }
                });
            } catch (e) {
                console.error(e);
            }
        }
    },

    onCalculationGridBeforeRender: function (grid) {
        grid.headerCt.insert(0, {
            itemId: 'groupColorColumn',
            text: 'Gr.',
            tooltip: 'Gruppierung',
            dataIndex: 'gruppierung',
            width: 52,
            sortable: false,
            filter: false,
            menuDisabled: true,
            hideable: false,
            resizable: false,
            draggable: false,
            renderer: (value, metaData) => this.renderGroupColor(value, metaData)
        });

        let model = this.getViewModel(),
            filterPlugin = grid.getPlugin('gridfilters'),
            titleDataIndex = model.get('reportType') + '_title',
            filters = [
                { dataIndex: 'reporting_type', type: 'list' },
                { dataIndex: 'calculation_name', type: 'list' },
                { dataIndex: 'kurztext', type: 'list' },
                { dataIndex: 'rechnung_title', type: 'list' },
                { dataIndex: 'angebot_title', type: 'list' }
            ];
        /*typenStore = model.getStore('typen');

    if (!filterPlugin) {
        Ext.raise('Grid filter plugin is not available on calculationGrid');
    }
    if (!typenStore) {
        Ext.raise('The typen store is not available in the Panel view model');
    }
    */
        if (!Ext.Array.findBy(filters, (f) => f.dataIndex === titleDataIndex)) {
            filters.push({ dataIndex: titleDataIndex, type: 'list' });
        }

        filters.forEach((filter) => filterPlugin.addFilter(filter));
    },

    groupColors: ['#005A9C', '#9C3212', '#14634C', '#752B80', '#795000', '#444B58', '#8A2347', '#00646E'],

    renderGroupColor: function (value, metaData) {
        if (Ext.isEmpty(value) || value === 0 || value === '0') {
            return '';
        }

        const group = String(value);
        if (!this.groupNumbers) {
            this.groupNumbers = new Map();
        }
        if (!this.groupNumbers.has(group)) {
            this.groupNumbers.set(group, this.groupNumbers.size + 1);
        }

        const number = this.groupNumbers.get(group),
            color = this.groupColors[(number - 1) % this.groupColors.length];
        metaData.tdAttr = 'data-qtip="' + Ext.String.htmlEncode('Gruppe ' + number + ': ' + group) + '"';

        return '<div style="width:fit-content;min-width:24px;padding:0 4px;box-sizing:border-box;' +
            'line-height:18px;margin:auto;border-radius:3px;text-align:center;font-weight:bold;' +
            'background-color:' + color + ';color:#fff">' + number + '</div>';
    },
    renderDelay: 200,
    renderTimeout: null,
    renderPreview: function () {
        let me = this,
            view = me.getView(),
            model = me.getViewModel(),
            previewFrame = view.getComponent('previewOuterFrame').getComponent('previewFrame');

        if (me.renderTimeout) {
            clearTimeout(me.renderTimeout);
        }
        me.renderTimeout = setTimeout(() => {
            let report = me.getReport();
            console.log('Rendering report:', report);
            if (report) {
                me.hasPricePrecisionWarning = report.positions.some((position) =>
                    me.hasSinglePricePrecisionLoss(position.singleprice)
                );
                me.updateCanCreateReportBanner();
                //let oldScroll = me.getScrollPosition();
                previewFrame.setData({ report: report });
                //me.scrollPosition(oldScroll);
            } else {
                console.error('No report template available for rendering');
            }
        }, me.renderDelay);


    },
    getScrollPosition: function () {
        let me = this,
            view = me.getView(),
            previewFrame = view.getComponent('previewOuterFrame').getComponent('previewFrame');

        return {
            x: previewFrame.getEl().dom.querySelector('iframe').contentWindow.scrollX,
            y: previewFrame.getEl().dom.querySelector('iframe').contentWindow.scrollY
        };
    },
    scrollPosition: function (old) {
        let me = this,
            view = me.getView(),
            previewFrame = view.getComponent('previewOuterFrame').getComponent('previewFrame');

        previewFrame.getEl().dom.querySelector('iframe').contentWindow.scrollBy(old.x, old.y);
    },
    fetchInformation: async function () {
        let me = this,
            view = me.getView(),
            model = me.getViewModel();

        console.log('fetchInformation', 'Fetching information');
        await me.canSaveReport();

        await me.loadStore(model.getStore('blg_config'));

        if (!model.get('blgConfig')) {
            Ext.Msg.alert('Error', 'Die Belegart konnte nicht geladen werden');
            view.setDisabled(true);
            return;
        }
        if (model.get('blgConfig').get('adress_bezug') != 'adressen') {
            // Empfänger über den Beleg-Bezug erfragen, z. B. view_editor_relation_rechnung
            let empfaenger = await me.promptEmpfaenger(model.get('blgConfig').get('tabellenzusatz'));
            if (!empfaenger) {
                view.setDisabled(true);
                return;
            }
            console.log('Selected empfaenger:', empfaenger);
            console.log('Empfaenger address:', empfaenger.get('address'));
            model.set('empfaenger', empfaenger);
            model.set('address', empfaenger.get('address'));
        }

        await me.loadStore(model.getStore('tualo_job'));

        if (model.get('blgConfig').get('adress_bezug') == 'adressen') {
            await me.queryAddress();
        }
        await me.queryReportTemplate();
        await Promise.all([
            /*
            me.queryAddress(),
            me.canSaveReport(),
            */
            me.checkCanCreateReport(),
            me.loadStore(model.getStore('adressen')),
            me.loadStore(model.getStore('tualo_allowed_document_colors_rgb')),
            me.loadStore(model.getStore('briefanreden')),
            me.loadStore(model.getStore('tualo_job_offer_text')),
            me.loadStore(model.getStore('tualo_job_invoice_text')),
            me.loadStore(model.getStore('tualo_job_report_text')),
            me.loadStore(model.getStore('tualo_job_text_templates')),
            Promise.all([
                me.loadStore(model.getStore('templates')),
                me.loadStore(model.getStore('mengeneinheiten'))
            ]).then(() => me.loadStore(model.getStore('data'))),

        ]);
        me.onTextTemplatesLoad(model.getStore('tualo_job_text_templates').getRange());
        await me.loadStore(model.getStore('adressen'));
        await me.prepareTexts();

        me.renderPreview();
        console.log('fetchInformation', 'Fetching done', model.get('reportTemplate'));
    },
    onTextTemplatesLoad: function (records) {
        let me = this,
            previewOuterFrame = me.getView().getComponent('previewOuterFrame'),
            menu = previewOuterFrame.down('#templateButton')
                .getMenu();

        menu.removeAll();
        records.forEach((record) => {
            menu.add({
                text: record.get('name'),
                listeners: {
                    scope: me,
                    click: function () {
                        me.onTemplateMenuClick(record);
                    }
                }
            });
        });
    },

    queryReportTemplate: async function () {
        let me = this,
            view = me.getView(),
            model = me.getViewModel(),
            data = await fetch('./jobs/template-report/' + model.get('reportType') + '/' + model.get('jobid'))
                .then(res => res.json())
                .then(res => res);
        if (data.success) {
            model.set('reportTemplate', data.report);
            return true;
        } else {
            console.error('Failed to fetch report template', data);
            Ext.toast({
                html: data.msg,
                title: 'Fehler',
                align: 't',
                iconCls: 'fa fa-warning'
            });
            return false;
        }
    },
    promptEmpfaenger: function (tabellenzusatz) {
        return new Promise((resolve) => {
            let resolved = false,
                finish = (value) => {
                    if (!resolved) {
                        resolved = true;
                        resolve(value);
                    }
                },
                win = Ext.create('Ext.window.Window', {
                    title: 'Empfänger wählen',
                    modal: true,
                    width: 480,
                    layout: 'fit',
                    items: [{
                        xtype: 'panel',
                        bodyPadding: 15,
                        layout: 'anchor',
                        items: [{
                            xtype: 'component',
                            anchor: '100%',
                            style: 'margin-bottom: 10px;',
                            html: 'Die Belegart hat keinen Adressbezug zu &quot;adressen&quot;. '
                                + 'Bitte wählen Sie den Empfänger über den Beleg-Bezug aus.'
                        }, {
                            xtype: 'combobox_view_editor_relation_' + tabellenzusatz + '_id',
                            itemId: 'empfaengerCombo',
                            fieldLabel: 'Empfänger',
                            anchor: '100%'
                        }]
                    }],
                    buttons: ['->', {
                        text: 'Abbrechen',
                        handler: function () {
                            win.close();
                        }
                    }, {
                            text: 'Übernehmen',
                            iconCls: 'fa fa-check',
                            handler: function () {
                                let combo = win.down('#empfaengerCombo'),
                                    record = combo.getSelection();
                                if (!record) {
                                    combo.markInvalid('Bitte wählen Sie einen Empfänger aus.');
                                    return;
                                }
                                console.log('Selected empfaenger:', record);
                                console.log('Selected empfaenger address:', record.get('__address'));
                                finish(record);
                                win.close();
                            }
                        }],
                    listeners: {
                        close: function () {
                            finish(null);
                        }
                    }
                });
            win.show();
        });
    },
    queryAddress: async function () {
        let me = this,
            view = me.getView(),
            model = me.getViewModel(),
            formData = new FormData(),
            filter = [{ "property": "id", "value": model.get('jobid'), "operator": "eq" }],
            _ = formData.append("filter", JSON.stringify(filter)),
            data = await fetch('./ds/view_tualo_job_address/read', {
                method: "POST",
                body: formData,
            })
                .then(res => res.json())
                .then(res => res);
        if (data.success) {
            model.set('address', data.data[0].address);

            return true;
        } else {
            console.error('Failed to fetch address', data);
            Ext.toast({
                html: data.msg,
                title: 'Fehler',
                align: 't',
                iconCls: 'fa fa-warning'
            });
            return false;
        }
    }




});
