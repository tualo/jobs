

Ext.define('Tualo.jobs.lazy.v2.mixins.GridOperations', {
    onGrouping: function () {
        console.log('Panel.onGrouping');
        let me = this,
            model = me.getViewModel(),
            view = me.getView(),
            grid = view.getComponent('westPanel').getComponent('calculationGrid'),
            selection = grid.getSelectionModel().getSelection(),
            grouingId = (new Date()).getTime();

        if (!model.get('mixedGrouping') && selection.length > 1) {
            selection.forEach((record) => {
                record.set('gruppierung', (new Date()).getTime());
                record.set('gruppenmenge', null);
                record.set('gruppeneinheit', null);
                record.set('gruppenfunktion', null);
            });
        } else {

            selection.forEach((record) => {
                console.log('Panel.onUseRow.selection.forEach');
                record.set('gruppierung', grouingId);
                record.set('use_in_offer', 1);
                if (model.get('renderedTemplate') != '') {
                    let text = model.get('renderedTemplate');
                    record.set('leistungsbeschreibung', text);
                }
                console.log('onUseRow record', record);
                record.set('gruppenmenge', model.get('selectedMenge'));
                record.set('gruppeneinheit', model.get('selectedAggregation') === 'one' ? 7 : null);
                record.set('gruppenfunktion', model.get('selectedAggregation'));
            });
        }

        // me.gruppenPreise();

    },
    getSelectedGroupSettings: function (records) {
        if (records.length === 0) return null;

        let first = records[0],
            group = first.get('gruppierung'),
            amount = first.get('gruppenmenge'),
            getAggregation = (record) => {
                let aggregation = record.get('gruppenfunktion');
                if (Ext.isEmpty(aggregation) && record.get('gruppeneinheit') == 7 &&
                    record.get('gruppenmenge') == 1) {
                    return 'one';
                }
                return aggregation;
            },
            aggregation = getAggregation(first);

        if (Ext.isEmpty(group) || group == 0 || Ext.isEmpty(amount) ||
            !['sum', 'min', 'max', 'tmax', 'one', 'first'].includes(aggregation)) {
            return null;
        }
        if (!records.every((record) =>
            record.get('gruppierung') == group &&
            record.get('gruppenmenge') == amount &&
            getAggregation(record) === aggregation
        )) {
            return null;
        }
        return { aggregation: aggregation, amount: amount };
    },
    getFirstPositionRecord: function (records) {
        if (records.length === 0) return null;

        let store = this.getViewModel().getStore('data'),
            firstRecord = records[0],
            firstIndex = store.indexOf(firstRecord);

        records.slice(1).forEach((record) => {
            let index = store.indexOf(record);
            if (index !== -1 && (firstIndex === -1 || index < firstIndex)) {
                firstRecord = record;
                firstIndex = index;
            }
        });

        return firstRecord;
    },

    onSelectionchange: function (view, records) {
        console.log('Panel.onSelectionchange');
        let model = this.getViewModel(),
            initialValue = 0,
            aggregation = model.get('selectedAggregation');
        model.set('selectedRows', records.length);
        if (records.length > 0) {
            model.set('selectedRecord', records[0]);
            let kurztext = records[0].get('kurztext');
            if (!Ext.isEmpty(kurztext)) {
                let template = model.getStore('templates').findRecord('name', kurztext, 0, false, true, true);
                if (template) {
                    model.set('selectedTemplate', template.get('id'));
                } else {
                    template = model.getStore('templates').findRecord('name', 'default', 0, false, true, true);
                    if (template) {
                        model.set('selectedTemplate', template.get('id'));
                    }
                }
            }
        }
        let groupSettings = this.getSelectedGroupSettings(records);
        if (groupSettings) {
            model.set('selectedAggregation', groupSettings.aggregation);
        }
        let groups = {},
            headlines = {};
        records.forEach((record) => {
            let groupId = record.get('gruppierung');
            let headlineId = record.get('teilueberschrift');
            if (!groups[groupId]) {
                groups[groupId] = [];
            }
            groups[groupId].push(record);


            if (!headlines[headlineId]) {
                headlines[headlineId] = [];
            }
            headlines[headlineId].push(record);


        });
        if (Object.keys(groups).length > 1) {
            console.log('Panel.onSelectionchange', 'Mixed grouping detected', Object.keys(groups).length);
            model.set('mixedGrouping', true);
        } else {
            console.log('Panel.onSelectionchange', 'No mixed grouping detected', Object.keys(groups).length);
            model.set('mixedGrouping', false);
        }

        if (Object.keys(headlines).length > 1) {
            console.log('Panel.onSelectionchange', 'Mixed headlines detected', Object.keys(headlines), Object.keys(headlines).length);
            model.set('mixedHeadline', true);
        } else {
            console.log('Panel.onSelectionchange', 'No mixed headlines detected', Object.keys(headlines).length);
            model.set('mixedHeadline', false);
        }

        //mixedGrouping
        this.updateSelectionData();
    },

    onDropGrid: function () {
        console.log('Panel.onDropGrid');
        this.numberRows();
    },

    onBeforeGridCellEditCommit: function (editor, context) {
        if (context.field === this.getDocumentTitleField() || ['angebot_title', 'rechnung_title'].includes(context.field)) {
            Ext.Msg.alert('Dokumenttitel', 'Bitte verwenden Sie die Titelaktionen oberhalb der Kalkulation.');
            return false;
        }
        if (context.field !== 'teilueberschrift') return;

        const store = context.grid.getStore(),
            startIndex = store.indexOf(context.record),
            oldHeading = context.record.get(context.field) ?? '',
            records = [];
        context.headlineBlock = { oldHeading, records };
        if (startIndex === -1) return;

        for (let index = startIndex + 1; index < store.getCount(); index++) {
            const record = store.getAt(index);
            if ((record.get(context.field) ?? '') !== oldHeading) break;
            records.push(record);
        }
    },

    onGridCellEdit: function (editor, context) {
        if (context.field !== 'teilueberschrift' || !context.headlineBlock) return;

        const { oldHeading, records } = context.headlineBlock,
            heading = context.record.get(context.field);
        if ((heading ?? '') === oldHeading) return;

        records.forEach(record => record.set(context.field, heading));
    },

    numberRows: function () {
        console.log('Panel.numberRows');
        var i,
            view = this.getView(),
            model = this.getViewModel(),
            grid = view.getComponent('westPanel').getComponent('calculationGrid'),
            store = grid.getStore(),
            records = store.getRange(),
            min = Number.POSITIVE_INFINITY,
            fld_name = 'sort_order';
        if (!Ext.isEmpty(fld_name)) {
            //vc.getView().getComponent('list').getStore().getRange();


            for (i = 0; i < records.length; i++) {
                min = Math.min(min, records[i].get(fld_name));
            }
            min = 100000;

            for (i = 0; i < records.length; i++) {
                console.log('onDropGrid', records[i], fld_name, min + i);
                records[i].set(fld_name, min + i);
            }
        }
    },

    updateSelectionData: function () {
        console.log('Panel.updateSelectionData');
        let fn = () => {
            console.log('Panel.updateSelectionData.timeout');
            let model = this.getViewModel(),
                view = this.getView(),
                store = model.getStore('data'),
                initialValue = 0,
                reporttype = model.get('reportType'),
                aggregation = model.get('selectedAggregation'),
                grid = view.getComponent('westPanel').getComponent('calculationGrid'),
                records = grid.getSelectionModel().getSelection(),
                firstPositionRecord = this.getFirstPositionRecord(records),
                total_amount = 0,
                epreis = 0,
                selectedSum = 0,
                sumUse = 0;

            store.each((record) => {
                console.log('Panel.updateSelectionData.store.each');
                if (record.get('use_in_offer') == 1) {
                    if ((record.get('use_real_amount') == 1) && (reporttype == 'rechnung')) {
                        sumUse += record.get('ist_netto');
                        total_amount += record.get('ist_anzahl');
                    } else {
                        console.log('Panel.updateSelectionData.else', record.get('netto'));
                        sumUse += record.get('netto');
                        total_amount += record.get('anzahl');
                    }
                    epreis = record.get('epreis');



                }
            });
            records.forEach((record) => {
                console.log('Panel.updateSelectionData.records.forEach');
                if ((record.get('use_real_amount') == 1) && (reporttype == 'rechnung')) {
                    selectedSum += record.get('ist_netto');
                } else {
                    selectedSum += record.get('netto');
                }
            });

            model.set('total_net', sumUse);
            model.set('epreis', epreis);
            model.set('total_amount', total_amount);
            model.set('selectedSum', selectedSum);

            switch (aggregation) {
                case "zero":
                    initialValue = 0;
                    break;
                case "one":
                    initialValue = 1;
                    break;
                case "min":
                    initialValue = Number.MAX_SAFE_INTEGER;
                    break;
                case "max":
                    initialValue = Number.MIN_SAFE_INTEGER;
                    break;
                case "tmax":
                    initialValue = Number.MIN_SAFE_INTEGER;
                    break;
                default:
                    initialValue = 0;
            }

            let groupSettings = this.getSelectedGroupSettings(records);
            model.set('selectedMenge',
                groupSettings && groupSettings.aggregation === aggregation ? groupSettings.amount :
                    records.reduce((acc, current) => {
                        console.log('Panel.updateSelectionData.records.reduce');
                        console.log('aggregation', aggregation, acc, current);
                        switch (aggregation) {
                            case "zero":
                                return 0;
                            case "one":
                                return 1;
                            case "first":
                                return current === firstPositionRecord ? current.get('anzahl') : acc;
                            case "min":
                                return Math.min(acc, current.get('anzahl'));
                            case "max":
                                return Math.max(acc, current.get('anzahl'));
                            case "tmax":
                                return Math.round(Math.max(acc, current.get('anzahl')) / 1000) * 1000;
                            default:
                                return acc + current.get('anzahl');
                        }

                    }, initialValue)
            );

            this.calculateTemplate();
        }
        setTimeout(fn, 100);

    },

});
