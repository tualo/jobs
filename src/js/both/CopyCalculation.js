Ext.define('Tualo.routes.jobs.CopyCalculation', {
    statics: {
        load: async function () {
            return [
                {
                    name: 'Jobs Copy Calculation   ',
                    path: '#jobs-copy-calculation'
                }
            ]
        }
    },
    url: 'jobs-copy-calculation(/:{id})',
    handler: {
        action: function (values) {
            const app = Ext.getApplication();
            const stage = app.getCurrentView();
            const callerView = Ext.isModern ? stage.getActiveItem() : stage.getLayout().getActiveItem();
            app.addView('Tualo.jobs.lazy.CopyCalculation', {
                calculationId: values.id,
                callerView: callerView
            });

        },
        before: function (values, action) {
            action.resume();
        }

    }
});