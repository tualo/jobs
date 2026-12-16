Ext.define('Tualo.jobs.lazy.v2.mixins.Save', {

    getTextStore: function () {
        let model = this.getViewModel();
        if (model.get('reportType') == 'angebot') {
            return model.getStore('tualo_job_offer_text');
        } else if (model.get('reportType') == 'rechnung') {
            return model.getStore('tualo_job_invoice_text');
        } else {
            return model.getStore('tualo_job_report_text');
        }
    },

    saveReport: async function () {
        console.log('Panel.saveReport');
        let model = this.getViewModel(),
            view = this.getView(),
            reporttype = model.get('reportType');

        if (model.get('canEditDocumentTitles')) {
            const store = model.getStore('data'),
                title = model.get('document_name'),
                positions = store.getRange().filter(record => record.get('use_in_offer') == 1);
            if (!model.get('documentFilterIsNamed') || this.getChangedCalculationPositions(store).length ||
                !positions.length || positions.some(record => this.getPositionDocumentTitle(record) !== title)) {
                Ext.Msg.alert('Dokumenttitel', 'Speichern Sie zuerst die Kalkulation und wählen Sie ein Dokument mit passenden Positionen aus.');
                return;
            }
            if (!this.getDocumentAddress().valid) {
                Ext.Msg.alert('Beleganschrift', 'Die gespeicherte Anschrift ist uneinheitlich oder gehört zu einem anderen Empfänger. Wählen und speichern Sie die Beleganschrift erneut.');
                return;
            }
        }

        let res = await fetch('./report/' + reporttype + '/-1', {
            method: 'PUT',
            body: JSON.stringify(this.getReport(true))
        });

        res = await res.json();


        if (res.success !== true) {
            Ext.toast({
                html: res.msg,
                title: 'Fehler',
                align: 't',
                iconCls: 'fa fa-warning'
            });
        } else {
            Ext.getApplication().redirectTo('ds/tualo_job/id/' + model.get('jobid'));
            Ext.getApplication().removeView(view);

        }
    },
    onSave: async function () {
        const model = this.getViewModel(),
            view = this.getView(),
            calcStore = model.getStore('data'),
            titleField = this.getDocumentTitleField(),
            addressField = this.getDocumentAddressField(),
            positions = this.getChangedCalculationPositions(calcStore);

        if (model.get('reportType') === 'angebot' && positions.some(record =>
            record.get('use_in_offer') == 1 &&
            !this.getPositionDocumentTitle(record) &&
            !this.getPositionDocumentTitle(record, true)
        )) {
            Ext.Msg.alert('Dokumenttitel', 'Bitte geben Sie einen Dokumentnamen ein und weisen Sie ihn den aktiven Angebotspositionen unter „Ohne Titel“ zu.');
            return;
        }

        view.setLoading('Wird gespeichert...');
        try {
            // DSX leitet die Spalten aus der ersten Zeile ab. Geänderte Zusatzfelder getrennt senden.
            const batches = [[], [], [], []];
            positions.forEach(record => {
                const index = Number(record.isModified(titleField)) + 2 * Number(record.isModified(addressField));
                batches[index].push(record);
            });
            for (const [index, batch] of batches.entries()) {
                if (!batch.length) continue;
                await this.saveCalculationPositions(batch, index % 2 ? titleField : null, index >= 2 ? addressField : null);
                batch.forEach(record => record.commit());
            }
            view.setLoading('Texte werden gespeichert...');
            await this.syncStore(this.getTextStore());
        } catch (error) {
            console.error('Fehler beim Speichern', error);
            Ext.toast({
                html: Ext.String.htmlEncode(error.message || 'Fehler beim Speichern'),
                title: 'Fehler',
                width: 400,
                align: 't'
            });
        } finally {
            if (!view.destroyed) {
                view.setLoading(false);
                this.onDataDataChanged();
            }
        }
    },
    saveCalculationPositions: async function (positions, titleField, addressField) {
        const data = positions.map(record => {
            const row = record.getData({ persist: true, serialize: true });
            delete row.angebot_title;
            delete row.rechnung_title;
            delete row.angebot_address_snapshot;
            delete row.rechnung_address_snapshot;
            if (titleField) row[titleField] = record.get(titleField);
            if (addressField) row[addressField] = record.get(addressField);
            return row;
        });
        const response = await fetch('./ds/blg_pos_calculation/update', {
            method: 'POST',
            headers: {
                'Accept': 'application/json',
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(data)
        });
        const result = await response.json();
        if (!response.ok || result.success !== true) {
            throw new Error(result.msg || 'Die Kalkulationspositionen konnten nicht gespeichert werden.');
        }
    }
});
