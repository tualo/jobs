Ext.define('Tualo.job.blg.controller.Form', {
    extend: 'Ext.app.ViewController',
    alias: 'controller.job_report_panel',


    delete: function (selection, store) {
        let me = this,
            record = me.getViewModel().get('record');
        if (selection.length > 1) {
            Ext.Msg.alert('Hinweis', 'Bitte wählen Sie nur einen Datensatz zum Stornieren aus.');
            return;
        }
        Ext.Msg.show({
            title: 'Stornieren?',
            message: 'Möchten Sie diesen Beleg wirklich stornieren?',
            buttons: Ext.Msg.YESNOCANCEL,
            icon: Ext.Msg.QUESTION,
            fn: async function (btn) {
                if (btn === 'yes') {
                    let report = await fetch(
                        './rejectreport/' + record.get('tabellenzusatz') + '/' + record.get('id') + '',
                        {
                            method: 'GET'
                        }
                    ).then((response) => { return response.json() });
                    if (report.success) {
                        store.load();
                        // me.getViewModel().get('record').set('id', report.data.id);
                        // me.reportData(me.getViewModel().get('record').get('tabellenzusatz'), me.getViewModel().get('record').get('id'));
                    }
                } else if (btn === 'no') {
                    console.log('No pressed');
                } else {
                    console.log('Cancel pressed');
                }
            }
        });


    },
    loadRecord: function (record) {

        this.getViewModel().set('record', record);
        if (!Ext.isEmpty(record)) {
            this.getView().setDisabled(false)
            this.getView().up().getViewModel().set('isModified', false)
            this.getView().up().getViewModel().set('isNew', false)

            this.getView().removeAll();

            //if (typeof this.myPanel == 'undefined') {
            let ct = Ext.create;
            if (record.get('id') == -1) {
                this.myPanel = ct('Tualo.jobs.lazy.v2.Panel', {

                    jobid: record.get('jobid'),
                    template: 'receipt',
                    reportType: record.get('tabellenzusatz'),
                    useTitle: record.get(record.get('tabellenzusatz') + '_title')
                    /* optionalFilter: optionalFilter */
                });
            } else {
                // pug_htmlviewer
                this.myPanel = ct('Tualo.pug.HTMLViewer', {
                    template: 'receipt_entry',
                    record: record
                });
            }
            this.getView().add(this.myPanel);
            //}
            console.log('Panel created >>>>>>>>>>>', record.get('id'), this.getView().dsPanel);
            // this.myPanel.loadRecord(record);
        } else {
            this.getView().setDisabled(true)
        }
    }
});