Ext.define('Tualo.jobs.lazy.controller.CopyCalculation', {
    extend: 'Ext.app.ViewController',
    alias: 'controller.tualo_jobs_copy_calculation',
    mixins: [
    ],
    onBoxReady: function () {
        console.log('onBoxReady');
        let store = this.getView().getComponent('copy-source').getComponent('combobox_view_copy_calculation_dd').getStore();
        let view = this.getView();

        if (!Ext.isEmpty(view.getViewModel().get('calculationId'))) {
            this.getView().getComponent('copy-source').getComponent('combobox_view_copy_calculation_dd').doQuery('#' + view.getViewModel().get('calculationId'));
        }
    },
    setCalculationId: function (val) {
        console.log('setCalculationId called with:', val);
        let view = this.getView();

        view.getViewModel().set('calculationId', val);
        return val;
    },
    showNext: function () {
        this.doCardNavigation(1);
    },

    showPrevious: function (btn) {
        this.doCardNavigation(-1);
    },

    getCardIndex: function () {
        var me = this,
            view = me.getView(),
            l = view.getLayout(),
            id = l.activeItem.itemId || l.activeItem.getId();
        return view.items.indexMap[id];
    },
    doCardNavigation: async function (incr) {
        const view = this.getView(),
            currentId = view.getLayout().activeItem.itemId,
            next = Number(this.getCardIndex()) + incr;

        if (incr > 0 && currentId === 'copy-options') {
            return this.create(next);
        }
        if (incr > 0 && currentId === 'copy-source') {
            const button = view.down('#card-next');
            button.setDisabled(true);
            try {
                const source = await this.query();
                if (!source || view.destroyed) return;
                this.next(next);
                this.getTargetJobField().doQuery('#' + source.jobid);
            } catch (error) {
                console.error('Kalkulation konnte nicht geladen werden:', error);
                if (!view.destroyed) Ext.Msg.alert('Fehler', 'Die Kalkulation konnte nicht geladen werden.');
            } finally {
                if (!button.destroyed) button.setDisabled(false);
            }
            return;
        }
        this.next(next);
    },
    getTargetJobField: function () {
        return this.getView().down('#combobox_view_copy_job_dd_id');
    },
    next: function (next) {
        var me = this,
            l = me.getView().getLayout();
        l.setActiveItem(next);
        me.getView().down('#card-prev').setDisabled(next === 0);
        me.getView().down('#card-next').setDisabled(next === me.getView().items.length - 1);

    },


    query: async function () {
        var me = this,
            view = me.getView(),
            calculationId = view.getViewModel().get('calculationId'),
            fetchUrl = './report/calculation/' + calculationId;

        let response = await fetch(fetchUrl);
        let data = await response.json();

        if (!data?.success || !Array.isArray(data.data?.positions)) {
            console.error('Failed to fetch calculation data:', data);
            Ext.Toast.show({
                title: 'Fehler',
                html: 'Fehler beim Laden der Kalkulations-Daten.',
                align: 't'
            });
            return;
        }
        console.log('Fetched calculation data:', data);

        const newData = data.data;
        /*
        delete newData.id; // Reset the ID for the new job copy
        delete newData.__id; // Reset the creation date for the new job copy
        delete newJobData.job_number; // Reset the creation date for the new job copy
        delete newJobData.create_date; // Reset the creation date for the new job copy
        newJobData.order_date = Ext.util.Format.date(new Date(), 'Y-m-d'); // Reset the creation date for the new job copy
        newJobData.status = 1; // Set the status for the new job copy
        newJobData.kundennummer = view.getViewModel().get('kundennummer');
        */
        fetchUrl = './ds/tualo_job/read/' + newData.jobid + '';

        response = await fetch(fetchUrl);
        data = await response.json();

        if (!data || !data.success) {
            console.error('Failed to fetch job data:', data);
            Ext.Toast.show({
                title: 'Fehler',
                html: 'Fehler beim Laden der Job-Daten.',
                align: 't'
            });
            return;
        }
        console.log('Fetched job data:', data.data[0]);


        if (view.destroyed || view.getViewModel().get('calculationId') !== calculationId) return;
        view.getViewModel().set('sourcejob', data.data[0]);
        view.getViewModel().set('data', newData);
        return newData;
    },
    create: async function (next) {
        const view = this.getView(),
            target = this.getTargetJobField(),

            value = target.getSelection()?.get('__id');
        if (Ext.isEmpty(value)) {
            target.markInvalid('Bitte wählen Sie einen Ziel-Job aus der Liste aus.');
            target.focus();
            return;
        }

        const caller = view.getCallerView(),
            callerStage = view.getCallerStageView(),
            source = view.getViewModel().get('data'),
            data = { ...source, positions: source.positions.map(position => ({ ...position })) },
            fetchUrl = './report/calculation/-1';

        this.next(next);
        view.down('#card-prev').setDisabled(true);

        delete data.id
        data.jobid = value;
        data.referencenr = value;
        data.document_name = 'Kopie von ' + data.document_name + '  (' + Ext.util.Format.date(new Date(), 'd.m H:i') + ')';
        data.positions.forEach(position => {
            delete position.reportnr; // Reset the ID for the new job copy
            delete position.id; // Reset the ID for the new job copy
            delete position.oid;
            delete position.ozusatz;
            delete position.xid;
            delete position.xzusatz;
            delete position.vid;
            delete position.vzusatz;
            delete position.zid;
            delete position.zzusatz;

            // Reset the creation date for the new job copy
        });

        console.log('Creating new job with data:', data);

        let result;
        try {
            const response = await fetch(fetchUrl, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(data)
            });
            result = await response.json();
        } catch (error) {
            console.error('Kalkulation konnte nicht kopiert werden:', error);
            Ext.Msg.alert('Fehler', 'Das Ergebnis der Kalkulationskopie konnte nicht ermittelt werden.');
            if (!view.destroyed) this.next(next - 1);
            return;
        }
        if (result?.success !== true) {
            Ext.Msg.alert('Fehler', Ext.String.htmlEncode(result?.msg || 'Die Kalkulation konnte nicht kopiert werden.'));
            if (!view.destroyed) this.next(next - 1);
            return;
        }

        const app = Ext.getApplication();
        const returnToCaller = !view.destroyed && !view.destroying && view.isVisible(true);
        if (returnToCaller) Ext.History.back();
        if (!view.destroyed && !view.destroying) app.removeView(view);
        if (returnToCaller && callerStage && !callerStage.destroyed && !callerStage.destroying) {
            app.showStage(callerStage.getItemId());
        }
        caller = Ext.getApplication().currentView;
        if (caller && !caller.destroyed && !caller.destroying) {
            Ext.defer(() => {
                if (caller.destroyed || caller.destroying) return;
                const store = caller.getStore?.();
                window.store = store;
                if (store && !store.destroyed) store.reload();
            }, 300);
        }
    }
});