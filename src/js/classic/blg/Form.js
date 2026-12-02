Ext.define('Tualo.job.blg.Form', {
    extend: "Ext.form.Panel",
    alias: [
        'widget.job_report_panel'
    ],
    controller: 'job_report_panel',
    viewModel: {
        type: 'job_report_panel'
    },
    bind: {
        disabled: "{disabled}"
    },
    config: {
        record: null,
    },
    bodyPadding: 10,
    layout: 'fit',
    items: [

    ],
    constructor: function (config) {
        this.callParent(arguments);
        this.fireEvent('register', this);
    },
    setDsPanel: function (panel, toolbar) {
        this.dsPanel = panel;
        this.dsPanel.on('recordselect', function (record) {
            this.getController().loadRecord(record);
            console.log('Record selected in dsPanel', record);
        }, this);

        this.dsPanel.on('beforesave', function (record) {
            console.log('Record before save in dsPanel', record);
            return false;
        }, this);

        this.dsPanel.on('beforereject', function (record, store) {
            console.log('Record before reject in dsPanel', record, store);
            store.rejectChanges();
            return false;
        }, this);

        this.dsPanel.on('beforedelete', function (selection, store) {
            this.getController().delete(selection, store);
            return false;
        }, this);

        console.log('DsPanel set', panel);
    },
    loadRecord: function (record) {
        this.getController().loadRecord(record);
    }
});


