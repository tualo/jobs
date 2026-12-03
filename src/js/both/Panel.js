Ext.define('Tualo.routes.jobs.Panel', {
    statics: {
        load: async function () {
            return [
                {
                    name: 'job2offer/panel',
                    path: '#job2offer/panel'
                }
            ]
        }
    },
    url: 'job2offer/panel(/:{jobid})',
    handler: {
        action: function (values) {
            Ext.getApplication().addView('Tualo.jobs.lazy.Panel', {
                jobid: values.jobid,
                reportType: 'angebot'
            });
        },
        before: function (values, action) {
            action.resume();
        }
    }
});




Ext.define('Tualo.routes.jobs.PanelInvoice', {
    statics: {
        load: async function () {
            return [
                {
                    name: 'job2invoice/panel',
                    path: '#job2invoice/panel'
                }
            ]
        }
    },
    url: 'job2invoice/panel(/:{jobid})',
    handler: {
        action: function (values) {
            Ext.getApplication().addView('Tualo.jobs.lazy.Panel', {
                jobid: values.jobid,
                reportType: 'rechnung'
            });
        },
        before: function (values, action) {
            action.resume();
        }
    }
});


Ext.define('Tualo.routes.jobs.PanelReport', {
    statics: {
        load: async function () {
            return [
                {
                    name: 'job2report/panel',
                    path: '#job2report/panel'
                }
            ]
        }
    },
    url: 'job2report/:{template}/:{reportType}/:{jobid}(/:{title})',
    handler: {
        action: function (values) {
            console.log('PanelReport action values', values);
            Ext.getApplication().addView('Tualo.jobs.lazy.v2.Panel', {
                jobid: values.jobid,
                template: values.template,
                reportType: values.reportType,
                useTitle: Ext.isEmpty(values.title) ? null : decodeURIComponent(values.title)
            });
        },
        before: function (values, action) {
            action.resume();
        }
    }
});

Ext.define('Tualo.routes.jobs.CopyPanel', {
    statics: {
        load: async function () {
            return [
                {
                    name: 'jobs-copy',
                    path: '#jobs-copy'
                }
            ]
        }
    },
    url: 'jobs-copy(/:{jobnumber})',
    handler: {
        action: function (values) {
            Ext.getApplication().addView('Tualo.jobs.lazy.Copy', {
                jobnumber: values.jobnumber,
            });
        },
        before: function (values, action) {
            action.resume();
        }
    }
});





Ext.define('Tualo.routes.jobs.SetPrice', {

    url: 'pos_calculation_set/:{id}',
    handler: {
        action: function (values) {
            console.log('SetPrice action values', values);

            Ext.Msg.prompt('Zielpreis', 'Bitte geben Sie den Preis ein:', function (btn, text) {
                if (btn == 'ok') {
                    console.log('Price entered:', text);
                    Ext.History.back();
                } else {
                    Ext.History.back();
                }
            });
        },
        before: function (values, action) {
            action.resume();
        }
    }
});