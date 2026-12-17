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
            const callerStageView = Ext.isModern ? stage.getActiveItem() : stage.getLayout().getActiveItem();
            let callerView = callerStageView;
            while (callerView) {
                const form = callerView.getComponent?.('form');
                if (!form?.isVisible(true) || (form.getCollapsed?.() ?? form.collapsed)) break;
                const tabs = form.child('tabpanel');
                const activeTab = tabs?.getActiveTab?.() ?? tabs?.getActiveItem?.();
                if (activeTab?.referencedList !== true) break;
                callerView = activeTab;
            }
            app.addView('Tualo.jobs.lazy.CopyCalculation', {
                calculationId: values.id,
                callerView: callerView,
                callerStageView: callerStageView
            });

        },
        before: function (values, action) {
            action.resume();
        }

    }
});