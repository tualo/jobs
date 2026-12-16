Ext.define('Tualo.jobs.lazy.v2.mixins.StoreLoad', {

    onBlgConfigStoreBeforeLoad: function (store, operation) {
        console.log('Panel.onBlgConfigStoreBeforeLoad');
        let model = this.getViewModel(),
            view = model.getView(),
            extraParams = store.getProxy().getExtraParams();

        if (Ext.isEmpty(extraParams)) { extraParams = {}; };

        extraParams.filter = Ext.JSON.encode([{
            property: 'tabellenzusatz',
            value: model.get('reportType'),
            operator: 'eq'
        }]);
        store.getProxy().setExtraParams(extraParams);
    },

    onBlgConfigStoreLoad: function (store, records, successful, operation) {
        let model = this.getViewModel();
        console.log('Panel.onBlgConfigStoreLoad', store, records, successful, operation);
        if (!successful) {
            console.error('Failed to load BlgConfig store', operation);
            Ext.Msg.alert('Error', 'Die Belegart konnte nicht geladen werden');
            return;
        }
        if (records.length === 0) {
            console.warn('BlgConfig store loaded but no records found');
            Ext.Msg.alert('Warning', 'Die Belegart wurde geladen, aber es wurden keine Einträge gefunden');
        }
        model.set('blgConfig', records.length > 0 ? records[0] : null);



    },

    getDocumentTitleField: function () {
        return this.getViewModel().get('reportType') + '_title';
    },

    getDocumentAddressField: function () {
        return this.getViewModel().get('reportType') + '_address_snapshot';
    },

    getPositionDocumentTitle: function (record, original) {
        const field = this.getDocumentTitleField(),
            value = original && record.isModified(field) ? record.modified[field] : record.get(field);
        return value && value.trim() ? value : '';
    },

    getAllCalculationPositions: function (store) {
        const data = store.getData();
        return (data.getSource() || data).getRange();
    },

    getChangedCalculationPositions: function (store) {
        return this.getAllCalculationPositions(store).filter(record => record.dirty || record.phantom);
    },

    getDocumentPositions: function (store, title) {
        return this.getAllCalculationPositions(store).filter(record => this.getPositionDocumentTitle(record) === title);
    },

    setDocumentFilter: function (store, key) {
        const model = this.getViewModel(),
            title = key && key.startsWith('title:') ? key.slice(6) : '';
        model.set('document_name_filter', key);
        model.set('documentFilterIsNamed', !!title);
        model.set('document_name', title);
        store.addFilter({
            id: 'jobDocumentTitle',
            filterFn: record => key !== null && this.getPositionDocumentTitle(record) === title
        });
    },

    refreshDocumentFilter: function (store, preferredKey) {
        const model = this.getViewModel(),
            titles = new Set(this.getAllCalculationPositions(store).map(record => this.getPositionDocumentTitle(record))),
            useTitle = !model.get('documentFilterReady') && model.get('useTitle'),
            options = [{ key: 'untitled', name: 'Ohne Titel' }];

        if (useTitle) {
            titles.add(useTitle);
            preferredKey = 'title:' + useTitle;
        }
        Array.from(titles).filter(Boolean).sort((a, b) => a.localeCompare(b, 'de')).forEach(title => {
            options.push({ key: 'title:' + title, name: title });
        });
        model.getStore('document_names').loadData(options);
        const key = options.some(option => option.key === preferredKey)
            ? preferredKey
            : titles.has('') ? 'untitled' : null;
        this.setDocumentFilter(store, key);
        model.set('documentFilterReady', true);
    },

    // shared
    onDataStoreBeforeLoad: function (store, operation) {
        console.log('Panel.onDataStoreBeforeLoad', store);
        let model = this.getViewModel(),
            listsorters = store.getSorters(),
            filters = [],
            sorters = [],
            extraParams = store.getProxy().getExtraParams();



        listsorters.each(function (item) {
            console.log('Panel.onDataStoreBeforeLoad.sorters.each');
            sorters.push(item.getConfig());
        });
        if (Ext.isEmpty(extraParams)) { extraParams = {}; };



        filters.push({
            property: 'jobid',
            value: model.get('jobid'),
            operator: 'eq'
        });


        filters.push({
            property: 'reporttype',
            value: model.get('reportType'),
            operator: 'eq'
        });

        extraParams.filter = Ext.JSON.encode(filters);
        extraParams.sort = Ext.JSON.encode(sorters);
        store.getProxy().setExtraParams(extraParams);

        //this.refreshBlgPosCalculation();
        // this.loadAddress();

        return true;

    },

    getPositionTemplate: function () {
        let model = this.getViewModel(),
            template = model.getStore('templates').findRecord('id', model.get('selectedTemplate'), 0, false, true, true);

        return template && !Ext.isEmpty(template.get('template'))
            ? new Ext.XTemplate(template.get('template'))
            : null;
    },

    getPositionTemplateByRecord: function (record) {
        let model = this.getViewModel(),
            templateStore = model.getStore('templates'),
            template = templateStore.findRecord('name', record.get('kurztext'), 0, false, true, true);
        console.log('Panel.getPositionTemplateByRecord', template, record);
        return template && !Ext.isEmpty(template.get('template'))
            ? new Ext.XTemplate(template.get('template'))
            : null;
    },

    setDefaultPositionDescription: function (record, template) {
        if (!Ext.isEmpty(record.get('leistungsbeschreibung'))) return false;

        let description = template ? template.apply(record.getData()) : '';
        if (Ext.isEmpty(description)) {
            description = record.get('langtext');
        }
        if (!Ext.isEmpty(description)) {
            record.set('leistungsbeschreibung', description);
            return false;
        }

        let artikelgruppen = this.getViewModel().getStore('artikelgruppen'),
            artikel = artikelgruppen && artikelgruppen.findRecord('gruppen_id', record.get('artikel'), 0, false, true, true);
        description = Ext.isEmpty(artikel) ? record.get('artikel') : artikel.get('langtext');
        if (!Ext.isEmpty(record.get('bemerkung'))) {
            description += "\n" + record.get('bemerkung');
        }
        record.set('leistungsbeschreibung', description);
        return true;
    },

    onDataStoreLoad: function (store, records, successful, operation, eOpts) {
        if (!successful) {
            console.error('Failed to load calculation positions', operation);
            Ext.Msg.alert('Fehler', 'Die Kalkulationspositionen konnten nicht geladen werden.');
            return;
        }
        this.refreshDocumentFilter(store, this.getViewModel().get('document_name_filter'));
        this.prepareDocumentPositions(store.getRange());
    },

    prepareDocumentPositions: function (records) {
        let positionTemplate;
        records.forEach((record) => {
            if (record.get('use_in_offer') == 1) {
                if (Ext.isEmpty(record.get('leistungsbeschreibung'))) {
                    if (positionTemplate === undefined) {
                        positionTemplate = this.getPositionTemplate();
                    }
                    const wasDirty = record.dirty;
                    if (this.setDefaultPositionDescription(record, positionTemplate) && !wasDirty) {
                        record.commit();
                    }
                }

                if (Ext.isEmpty(record.get('gruppierung'))) {
                    record.set('gruppierung', (new Date()).getTime() + Math.floor(Math.random() * 1000));
                }
            }
        });
    },

    onTextStoreBeforeLoad: function (store, operation, eOpts) {
        console.log('Panel.onTextStoreBeforeLoad');
        let extraParams = store.getProxy().getExtraParams(),
            filters = [];

        filters.push({
            property: 'tualo_job_id',
            value: this.getViewModel().get('jobid'),
            operator: 'eq'
        });
        extraParams.filter = Ext.JSON.encode(filters);
        store.getProxy().setExtraParams(extraParams);
    },
    onTextStoreLoad: function (store, records) {
        console.log('Panel.onTextStoreLoad');
        let me = this;

    },



    onJobStoreBeforeLoad: function (store) {
        console.log('Panel.onJobStoreBeforeLoad');
        let model = this.getViewModel(),
            view = this.getView(),
            listfilter = store.getFilters(),
            listsorters = store.getSorters(),
            filters = [],
            sorters = [],
            extraParams = store.getProxy().getExtraParams();



        listsorters.each(function (item) {
            console.log('Panel.onJobStoreBeforeLoad.sorters.each');
            sorters.push(item.getConfig());
        });
        listfilter.each(function (item) {
            console.log('Panel.onJobStoreBeforeLoad.filters.each');
            filters.push(item.getConfig());
        });
        if (Ext.isEmpty(extraParams)) { extraParams = {}; };



        filters.push({
            property: 'id',
            value: model.get('jobid'),
            operator: 'eq'
        });


        console.log('Filters applied:', filters);

        extraParams.filter = Ext.JSON.encode(filters);
        extraParams.sort = Ext.JSON.encode(sorters);
        store.getProxy().setExtraParams(extraParams);
    },
    onJobStoreLoad: function (store, records) {
        let me = this,
            view = me.getView(),
            model = view.getViewModel();
        console.log('Panel.onJobStoreLoad');


        if (records.length == 0) {
            console.log('No job records found');
            return;
        }
        model.set('job', records[0]);
        console.log('######### Job record set in model:', records[0]);

    },


    onAdressenStoreBeforeLoad: function (store, operation) {
        console.log('Panel.onAdressenStoreBeforeLoad');
        let model = this.getViewModel(),
            extraParams = store.getProxy().getExtraParams(),
            filters = [];

        filters.push({
            property: 'kundennummer',
            value: model.get('job').get('kundennummer'),
            operator: 'eq'
        });
        filters.push({
            property: 'kostenstelle',
            value: model.get('job').get('kostenstelle'),
            operator: 'eq'
        });

        extraParams.filter = Ext.JSON.encode(filters);
        store.getProxy().setExtraParams(extraParams);
    },
    onAdressenStoreLoad: function (store, records, successful, operation, eOpts) {
        console.log('Panel.onAdressenStoreLoad');
        let model = this.getViewModel(),
            storex = model.getStore('adressen'),
            data = store.getRange();

        if (records.length > 0) {
            model.set('customer', records[0]);
            model.set('kunde', records[0]);
        }
    },


    onTextTemplateStoreBeforeLoad: function (store, operation) {
        console.log('Panel.onTextTemplateStoreBeforeLoad');
        let model = this.getViewModel(),
            extraParams = store.getProxy().getExtraParams(),
            filters = [];

        if (Ext.isEmpty(extraParams)) { extraParams = {}; };

        extraParams.filter = Ext.JSON.encode(filters);
        store.getProxy().setExtraParams(extraParams);
    },
    onTextTemplateDataChanged: function (store, records) {
        console.log('Panel.onTextTemplateDataChanged');
    },
    onTextTemplateStoreLoad: function (store, records) {
        console.log('Panel.onTextTemplateStoreLoad');
    }
});