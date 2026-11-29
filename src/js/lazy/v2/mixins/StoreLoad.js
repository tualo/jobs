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

    onDocumentNamesStoreBeforeLoad: function (store, operation) {
        console.log('Panel.onDocumentNamesStoreBeforeLoad');
        let model = this.getViewModel(),
            view = model.getView(),
            filters = [],
            extraParams = store.getProxy().getExtraParams();


        filters.push({
            property: 'jobid',
            value: model.get('jobid'),
            operator: 'eq'
        });


        extraParams.filter = Ext.JSON.encode(filters);
        store.getProxy().setExtraParams(extraParams);
    },

    // shared
    onDataStoreBeforeLoad: function (store, operation) {
        console.log('Panel.onDataStoreBeforeLoad', store);
        let model = this.getViewModel(),
            view = this.getView(),
            listfilter = store.getFilters(),
            listsorters = store.getSorters(),
            filters = [],
            sorters = [],
            extraParams = store.getProxy().getExtraParams();



        listsorters.each(function (item) {
            console.log('Panel.onDataStoreBeforeLoad.sorters.each');
            sorters.push(item.getConfig());
        });
        listfilter.each(function (item) {
            console.log('Panel.onDataStoreBeforeLoad.filters.each');
            filters.push(item.getConfig());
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

        console.log('useTitle:', model.get('useTitle'));
        if (!Ext.isEmpty(model.get('useTitle'))) {
            filters.push({
                property: 'document_name',
                value: model.get('useTitle'),
                operator: 'eq'
            });
        }

        if (!Ext.isEmpty(model.get('document_name_filter'))) {
            filters.push({
                property: 'document_name',
                value: model.get('document_name_filter'),
                operator: 'eq'
            });
        }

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
        console.log('Panel.onDataStoreLoad');
        let me = this,
            model = me.getViewModel(),
            reporttype = model.get('reportType'),
            positionTemplate,
            //typenStore = model.getStore('typen'),
            //namenStore = model.getStore('namen'),
            typen = {},
            names = {};


        records.forEach((record) => {
            typen[record.get('reporting_type')] = record.get('reporting_type');
            names[record.get('document_name')] = record.get('document_name');
            console.log('Panel.onDataStoreLoad.records.forEach');
            if (record.get('use_in_offer') == 1) {
                // model.set('document_name', record.get(reporttype + '_title'))
                if (Ext.isEmpty(record.get('leistungsbeschreibung'))) {
                    if (positionTemplate === undefined) {
                        positionTemplate = me.getPositionTemplate();
                    }
                    if (me.setDefaultPositionDescription(record, positionTemplate)) {
                        record.commit();
                    }
                }

                if (Ext.isEmpty(record.get('gruppierung'))) {
                    record.set('gruppierung', (new Date()).getTime() + Math.floor(Math.random() * 1000));
                }
                if (Ext.isEmpty(model.get('document_name'))) {
                    model.set('document_name', record.get(reporttype + '_title'))
                }
            }

        });

        //typenStore.loadData(Object.values(typen).map((name) => ({ name: name })));
        //namenStore.loadData(Object.values(names).map((name) => ({ name: name })));
        //model.getStore('document_names').loadData(Object.values(names).map((name) => ({ name })));

        // Vorfilterung auf den per Route übergebenen Titel (einmalig, nach dem ersten Load)
        // me.applyUseTitlePrefilter();

        // this.documentNames(records);
        // this.gruppenPreise();
        // this.updateSelectionData();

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